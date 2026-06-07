import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  ClipboardList,
  FileText,
  Shield,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import Button from '../components/ui/Button';
import { useUI } from '../context/useUI';
import { useAuth } from '../context/AuthContext';
import { treatmentAPI, complianceAPI, exceptionsAPI } from '../services/api';
import {
  Toast,
  RejectModal,
  ApproveExceptionModal,
  TreatmentCard,
  PolicyCard,
  ExceptionApprovalCard,
  daysUntil,
} from './approvals/ApprovalCards';
import { KpiCard, SessionBanner, EmptyState, ListControls } from './approvals/ApprovalUI';
import { CompletedExceptions } from './approvals/CompletedExceptions';

function sortItems(items, sortBy) {
  return [...items].sort((a, b) => {
    if (sortBy === 'deadline') {
      const da = a.deadline ? new Date(a.deadline) : new Date('9999');
      const db = b.deadline ? new Date(b.deadline) : new Date('9999');
      return da - db;
    }
    if (sortBy === 'oldest') {
      return new Date(a.created_at || 0) - new Date(b.created_at || 0);
    }
    // newest
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });
}

export default function ApprovalsInboxPage() {
  const { t, lang } = useUI();
  const { user } = useAuth();

  // ── Role gate — Approvals Inbox is for GRC Managers + Admins only ──────────
  const _userRole = user?.role || '';
  const _isManager = ['grc_manager', 'admin'].includes(_userRole);

  const [activeTab, setActiveTab] = useState('treatments');
  const [treatments, setTreatments] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [completedExceptions, setCompletedExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [sortBy, setSortBy] = useState('deadline');
  const [session, setSession] = useState({ approved: 0, rejected: 0 });

  const toastTimer = useRef(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [treatsResp, policyList, excResp, completedResp] = await Promise.all([
        treatmentAPI.getTreatments(),
        complianceAPI.getPolicies(),
        exceptionsAPI.getAll({ status: 'pending_manager' }),
        exceptionsAPI.getAll({ status: 'approved,rejected' }),
      ]);
      const treats = Array.isArray(treatsResp)
        ? treatsResp
        : Array.isArray(treatsResp?.data)
          ? treatsResp.data
          : Array.isArray(treatsResp?.results)
            ? treatsResp.results
            : [];
      const pols = Array.isArray(policyList) ? policyList : [];
      const excs = Array.isArray(excResp)
        ? excResp
        : Array.isArray(excResp?.results)
          ? excResp.results
          : [];
      const completed = Array.isArray(completedResp)
        ? completedResp
        : Array.isArray(completedResp?.results)
          ? completedResp.results
          : [];
      setTreatments(treats.filter((i) => i.status === 'Pending'));
      setPolicies(pols.filter((i) => i.status === 'review'));
      setExceptions(excs);
      setCompletedExceptions(completed);
    } catch (err) {
      console.error('[ApprovalsInbox]', err);
      showToast('error', t('approvals.loadError'));
    } finally {
      setLoading(false);
    }
  }, [showToast, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Approve single treatment ───────────────────────────────────────────────
  const approveTreatment = useCallback(
    async (id) => {
      setProcessingId(id);
      try {
        await treatmentAPI.patchTreatment(id, { status: 'In Progress' });
        setTreatments((prev) => prev.filter((i) => i.id !== id));
        setSession((s) => ({ ...s, approved: s.approved + 1 }));
        showToast('success', t('approvals.toastApproved'));
      } catch {
        showToast('error', t('approvals.toastError'));
      } finally {
        setProcessingId(null);
      }
    },
    [showToast, t]
  );

  // ── Approve single policy ──────────────────────────────────────────────────
  const approvePolicy = useCallback(
    async (id) => {
      setProcessingId(id);
      try {
        await complianceAPI.updatePolicy(id, { status: 'approved' });
        setPolicies((prev) => prev.filter((i) => i.id !== id));
        setSession((s) => ({ ...s, approved: s.approved + 1 }));
        showToast('success', t('approvals.toastApproved'));
      } catch {
        showToast('error', t('approvals.toastError'));
      } finally {
        setProcessingId(null);
      }
    },
    [showToast, t]
  );

  // ── Approve exception — opens modal to collect manager notes ──────────────
  const openApproveModal = useCallback((item) => {
    setApproveTarget(item);
  }, []);

  // ── Confirm approve (called from ApproveExceptionModal) ───────────────────
  const confirmApprove = useCallback(
    async (target, notes, expiryDate) => {
      setProcessingId(target.id);
      try {
        await exceptionsAPI.approve(target.id, notes, expiryDate);
        setExceptions((prev) => prev.filter((i) => i.id !== target.id));
        setCompletedExceptions((prev) => [
          { ...target, status: 'approved', manager_notes: notes },
          ...prev,
        ]);
        setSession((s) => ({ ...s, approved: s.approved + 1 }));
        showToast('success', t('approvals.exceptionApprovedToast'));
      } catch {
        showToast('error', t('approvals.toastError'));
      } finally {
        setProcessingId(null);
        setApproveTarget(null);
      }
    },
    [showToast, t]
  );

  // ── Reject exception (GRC Manager) ────────────────────────────────────────
  const rejectException = useCallback(
    async (id, reason) => {
      setProcessingId(id);
      try {
        await exceptionsAPI.reject(id, reason);
        setExceptions((prev) => prev.filter((i) => i.id !== id));
        setSession((s) => ({ ...s, rejected: s.rejected + 1 }));
        showToast('info', t('approvals.toastRejected'));
      } catch {
        showToast('error', t('approvals.toastError'));
      } finally {
        setProcessingId(null);
        setRejectTarget(null);
      }
    },
    [showToast, t]
  );

  // ── Approve ALL in current tab ─────────────────────────────────────────────
  const approveAll = useCallback(async () => {
    const items = activeTab === 'treatments' ? treatments : policies;
    let count = 0;
    for (const item of items) {
      try {
        if (activeTab === 'treatments') {
          await treatmentAPI.patchTreatment(item.id, { status: 'In Progress' });
          setTreatments((prev) => prev.filter((i) => i.id !== item.id));
        } else {
          await complianceAPI.updatePolicy(item.id, { status: 'approved' });
          setPolicies((prev) => prev.filter((i) => i.id !== item.id));
        }
        count++;
      } catch {
        /* skip failed items */
      }
    }
    setSession((s) => ({ ...s, approved: s.approved + count }));
    showToast('success', `${count} ${t('approvals.toastApproved')}`);
  }, [activeTab, treatments, policies, showToast, t]);

  // ── Confirm reject ─────────────────────────────────────────────────────────
  const confirmReject = useCallback(
    async (target, reason) => {
      if (target.type === 'treatment') {
        setTreatments((prev) => prev.filter((i) => i.id !== target.item.id));
        setSession((s) => ({ ...s, rejected: s.rejected + 1 }));
        showToast('info', t('approvals.toastRejected'));
        setRejectTarget(null);
      } else if (target.type === 'exception') {
        await rejectException(target.item.id, reason);
      } else {
        const id = target.item.id;
        setProcessingId(id);
        try {
          await complianceAPI.updatePolicy(id, { status: 'draft' });
          setPolicies((prev) => prev.filter((i) => i.id !== id));
          setSession((s) => ({ ...s, rejected: s.rejected + 1 }));
          showToast('info', t('approvals.toastRejected'));
        } catch {
          showToast('error', t('approvals.toastError'));
        } finally {
          setProcessingId(null);
          setRejectTarget(null);
        }
      }
    },
    [showToast, t, rejectException]
  );

  // ── Derived ────────────────────────────────────────────────────────────────
  const totalPending = treatments.length + policies.length + exceptions.length;
  const overdueCount = treatments.filter(
    (i) => daysUntil(i.deadline) !== null && daysUntil(i.deadline) < 0
  ).length;

  const sortedTreatments = useMemo(() => sortItems(treatments, sortBy), [treatments, sortBy]);
  const sortedPolicies = useMemo(() => sortItems(policies, sortBy), [policies, sortBy]);

  const TABS = [
    { id: 'treatments', labelKey: 'approvals.tabs.treatments', count: treatments.length },
    { id: 'policies', labelKey: 'approvals.tabs.policies', count: policies.length },
    { id: 'exceptions', labelKey: 'approvals.tabs.exceptions', count: exceptions.length },
  ];

  const activeItems =
    activeTab === 'treatments'
      ? sortedTreatments
      : activeTab === 'exceptions'
        ? exceptions
        : sortedPolicies;

  // ── Render ─────────────────────────────────────────────────────────────────

  // Non-managers see an access-restricted message (backend also enforces this)
  if (!_isManager) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-900/20">
          <Shield className="h-8 w-8 text-red-600 dark:text-red-400" />
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('approvals.accessRestricted')}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('approvals.accessRestrictedMsg')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <RejectModal
        target={rejectTarget}
        onConfirm={confirmReject}
        onCancel={() => setRejectTarget(null)}
        isProcessing={rejectTarget != null && processingId === rejectTarget?.item?.id}
        t={t}
      />
      <ApproveExceptionModal
        target={approveTarget}
        onConfirm={confirmApprove}
        onCancel={() => setApproveTarget(null)}
        isProcessing={approveTarget != null && processingId === approveTarget?.id}
        t={t}
      />

      <div className="space-y-5">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl
              bg-emerald-500/10 dark:bg-emerald-500/20 ring-1 ring-emerald-500/20"
            >
              <Inbox className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {t('approvals.title')}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t('approvals.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2
              text-sm font-medium text-slate-600 shadow-sm transition
              hover:bg-slate-50 disabled:opacity-50
              dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {t('approvals.refresh')}
          </button>
        </div>

        {/* ── Session stats banner ─────────────────────────────────────────── */}
        <SessionBanner session={session} t={t} />

        {/* ── KPI cards ───────────────────────────────────────────────────── */}
        <div className="grid gap-4 sm:grid-cols-4">
          <KpiCard
            label={t('approvals.kpi.total')}
            value={loading ? '…' : totalPending}
            icon={Inbox}
            colorClass="border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50"
          />
          <KpiCard
            label={t('approvals.kpi.treatments')}
            value={loading ? '…' : treatments.length}
            icon={ClipboardList}
            colorClass="border-amber-200/60 bg-amber-50/40 dark:border-amber-800/40 dark:bg-amber-900/10"
          />
          <KpiCard
            label={t('approvals.kpi.policies')}
            value={loading ? '…' : policies.length}
            icon={FileText}
            colorClass="border-blue-200/60 bg-blue-50/40 dark:border-blue-800/40 dark:bg-blue-900/10"
          />
          <KpiCard
            label={t('approvals.kpi.overdue')}
            value={loading ? '…' : overdueCount}
            icon={AlertTriangle}
            colorClass={
              overdueCount > 0
                ? 'border-red-200/60 bg-red-50/40 dark:border-red-800/40 dark:bg-red-900/10'
                : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50'
            }
            valueClass={overdueCount > 0 ? 'text-red-600 dark:text-red-400' : ''}
          />
        </div>

        {/* ── Tabs + content ───────────────────────────────────────────────── */}
        <div>
          {/* Tab bar */}
          <div className="flex border-b border-slate-200 dark:border-slate-700">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-5 py-3 text-sm font-medium transition-colors
                    ${
                      active
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                >
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                  )}
                  <span className="flex items-center gap-2">
                    {tab.label ?? t(tab.labelKey)}
                    {!loading && tab.count > 0 && (
                      <span
                        className={`inline-flex items-center justify-center rounded-full
                        min-w-[1.25rem] px-1.5 py-0.5 text-[10px] font-bold
                        ${
                          active
                            ? 'bg-blue-600 text-white dark:bg-blue-500'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Content */}
          <PageCard>
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin me-2" />
                {t('approvals.loading')}
              </div>
            ) : activeItems.length === 0 ? (
              <EmptyState
                message={
                  activeTab === 'treatments'
                    ? t('approvals.emptyTreatments')
                    : activeTab === 'exceptions'
                      ? t('approvals.emptyExceptions')
                      : t('approvals.emptyPolicies')
                }
              />
            ) : (
              <>
                <ListControls
                  count={activeItems.length}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  onApproveAll={approveAll}
                  approveAllPending={false}
                  busy={processingId != null}
                  activeTab={activeTab}
                  t={t}
                />

                <div className="space-y-3 mt-1">
                  {activeTab === 'treatments'
                    ? sortedTreatments.map((item) => (
                        <TreatmentCard
                          key={item.id}
                          item={item}
                          onApprove={approveTreatment}
                          onReject={(i) => setRejectTarget({ type: 'treatment', item: i })}
                          processingId={processingId}
                          t={t}
                        />
                      ))
                    : activeTab === 'exceptions'
                      ? exceptions.map((item) => (
                          <ExceptionApprovalCard
                            key={item.id}
                            item={item}
                            onApprove={openApproveModal}
                            onReject={(i) => setRejectTarget({ type: 'exception', item: i })}
                            processingId={processingId}
                            t={t}
                            lang={lang}
                          />
                        ))
                      : sortedPolicies.map((item) => (
                          <PolicyCard
                            key={item.id}
                            item={item}
                            onApprove={approvePolicy}
                            onReject={(i) => setRejectTarget({ type: 'policy', item: i })}
                            processingId={processingId}
                            t={t}
                          />
                        ))}
                </div>
              </>
            )}
          </PageCard>

          {/* ── Completed exceptions (approved + rejected) ─────────────────── */}
          {activeTab === 'exceptions' && !loading && (
            <CompletedExceptions completedExceptions={completedExceptions} lang={lang} t={t} />
          )}
        </div>
      </div>
    </>
  );
}
