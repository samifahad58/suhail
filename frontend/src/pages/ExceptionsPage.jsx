/**
 * ExceptionsPage.jsx — Risk Exceptions Workflow (v3)
 * Orchestrator: state + handlers only. UI split into sub-components.
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ShieldAlert,
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import Button from '../components/ui/Button';
import { useUI } from '../context/useUI';
import { exceptionsAPI, riskAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { exportToExcel } from './exportUtils';
import {
  tx,
  fmtDateLong,
  riskLevelLabel,
  riskLevelKey,
  effectiveStatus,
  analystDecision,
} from './export-utils/common.js';
import {
  drawPieCanvas,
  drawBarCanvas,
  drawGroupedBarCanvas,
  drawLineCanvas,
  buildMonthlyData,
} from './export-utils/charts.js';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  ChartBlock,
  TextBlock,
  theme as reportTheme,
} from '../services/pdfReport';

import StatsDashboard from './exceptions/ExceptionStats';
import ExceptionCard from './exceptions/ExceptionCard';
import { ActionModal, SubmitExceptionModal } from './exceptions/ExceptionModals';
import { TABS } from './exceptions/ExceptionHelpers';

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cfg = {
    success:
      'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300',
    error:
      'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300',
    info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300',
  };
  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border max-w-sm ${cfg[toast.type] || cfg.info}`}
    >
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button onClick={onClose}>✕</button>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ExceptionsPage() {
  const { t, lang } = useUI();
  const { user: authUser } = useAuth();
  const { branding } = useBranding();

  const [exceptions, setExceptions] = useState([]);
  const [risks, setRisks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [showSubmit, setShowSubmit] = useState(false);
  const [actionTarget, setActionTarget] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportMenuRef = useRef(null);
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();

  const currentUser = {
    id: Number(authUser?.id) || null,
    role: authUser?.role || '',
    full_name: authUser?.full_name || authUser?.username || '',
  };
  const userRole = currentUser.role;

  useEffect(() => {
    if (!showExportMenu) return;
    function handleClick(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showExportMenu]);

  const toastTimer = useRef(null);
  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      setStats(await exceptionsAPI.getStats());
    } catch {
      /* non-blocking */
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [excs, riskData] = await Promise.all([
        exceptionsAPI.getAll(),
        riskAPI.getRisks({ page_size: 500 }),
      ]);
      setExceptions(Array.isArray(excs) ? excs : (excs?.results ?? []));
      setRisks(Array.isArray(riskData) ? riskData : (riskData?.results ?? []));
    } catch {
      showToast('error', 'Failed to load exceptions.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
    fetchStats();
  }, [fetchData, fetchStats]);

  const handleSubmitException = useCallback(
    async (form) => {
      setBusyId('submit');
      try {
        const created = await exceptionsAPI.create({
          risk: parseInt(form.risk, 10),
          title: form.title,
          justification: form.justification,
          expiry_date: form.expiry_date || null,
        });
        setExceptions((prev) => [created, ...prev]);
        setShowSubmit(false);
        showToast(
          'success',
          `Exception ${created.exception_id} submitted. Risk Analysts have been notified.`
        );
        fetchStats();
      } catch {
        showToast('error', 'Failed to submit exception.');
      } finally {
        setBusyId(null);
      }
    },
    [showToast, fetchStats]
  );

  const handleActionConfirm = useCallback(
    async (notes, expiry) => {
      if (!actionTarget) return;
      const { action, item } = actionTarget;
      setBusyId(item.id);
      try {
        let updated;
        if (action === 'escalate') updated = await exceptionsAPI.escalate(item.id, notes);
        else if (action === 'resolve') updated = await exceptionsAPI.resolve(item.id, notes);
        else if (action === 'approve')
          updated = await exceptionsAPI.approve(item.id, notes, expiry);
        else if (action === 'reject') updated = await exceptionsAPI.reject(item.id, notes);
        setExceptions((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        setActionTarget(null);
        const msgs = {
          escalate: 'Escalated to GRC Manager. Notifications sent.',
          resolve: 'Exception resolved.',
          approve: 'Exception approved — badge will appear on the Risk Register.',
          reject: 'Exception rejected.',
        };
        showToast(action === 'approve' ? 'success' : 'info', msgs[action] || 'Done.');
        fetchStats();
      } catch (err) {
        showToast('error', err?.message || 'Action failed.');
      } finally {
        setBusyId(null);
      }
    },
    [actionTarget, showToast, fetchStats]
  );

  const counts = useMemo(
    () => ({
      all: exceptions.length,
      pending_analyst: exceptions.filter((e) => e.status === 'pending_analyst').length,
      pending_manager: exceptions.filter((e) => e.status === 'pending_manager').length,
      approved: exceptions.filter((e) => e.status === 'approved' && !e.is_expired).length,
      expiring_soon: exceptions.filter((e) => e.is_expiring_soon).length,
      rejected: exceptions.filter((e) => e.status === 'rejected').length,
      expired: exceptions.filter((e) => e.status === 'expired' || e.is_expired).length,
    }),
    [exceptions]
  );

  const scopeLabel = useMemo(
    () =>
      activeTab === 'all'
        ? t('exceptions.all', 'All')
        : (TABS.find((tb) => tb.id === activeTab)?.label ?? activeTab),
    [activeTab, t]
  );

  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportPDF(reportRef.current, {
        fileName: `Risk_Exceptions_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        orgName: branding?.organization_name ?? 'سهيل',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [exportPDF, branding]);

  const filtered = useMemo(() => {
    if (activeTab === 'all') return exceptions;
    if (activeTab === 'expiring_soon') return exceptions.filter((e) => e.is_expiring_soon);
    if (activeTab === 'expired')
      return exceptions.filter((e) => e.status === 'expired' || e.is_expired);
    if (activeTab === 'approved')
      return exceptions.filter((e) => e.status === 'approved' && !e.is_expired);
    return exceptions.filter((e) => e.status === activeTab);
  }, [exceptions, activeTab]);

  const canSubmit = ['risk_owner', 'admin', 'grc_manager', 'risk_analyst'].includes(userRole);

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />

      {showSubmit && (
        <SubmitExceptionModal
          risks={risks}
          onSubmit={handleSubmitException}
          onCancel={() => setShowSubmit(false)}
          busy={busyId === 'submit'}
          currentUserId={currentUser.id}
          userRole={userRole}
        />
      )}

      {actionTarget && (
        <ActionModal
          action={actionTarget.action}
          exception={actionTarget.item}
          onConfirm={handleActionConfirm}
          onCancel={() => setActionTarget(null)}
          busy={busyId === actionTarget.item.id}
        />
      )}

      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 dark:bg-orange-500/20 ring-1 ring-orange-500/20">
              <ShieldAlert className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Risk Exceptions</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Full workflow management with audit trail and automatic notifications.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Export dropdown */}
            <div className="relative" ref={exportMenuRef}>
              <button
                onClick={() => setShowExportMenu((v) => !v)}
                disabled={loading || exceptions.length === 0}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                تصدير
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showExportMenu ? 'rotate-180' : ''}`}
                />
              </button>
              {showExportMenu && (
                <div className="absolute left-0 top-full mt-1 z-30 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg overflow-hidden">
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      const excelScope =
                        activeTab === 'all'
                          ? t('exceptions.all', 'All')
                          : (TABS.find((tb) => tb.id === activeTab)?.label ?? activeTab);
                      exportToExcel(
                        filtered,
                        stats,
                        branding?.organization_name ?? 'سهيل',
                        currentUser.full_name,
                        excelScope,
                        lang
                      );
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-green-600 dark:text-green-400" />
                    {t('exceptions.exportExcel', 'Export Excel')}
                  </button>
                  <div className="h-px bg-slate-100 dark:bg-slate-700" />
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      handleExportPDF();
                    }}
                    disabled={exporting || isExporting}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors disabled:opacity-50"
                  >
                    {exporting || isExporting ? (
                      <Loader2 className="h-4 w-4 animate-spin text-red-500 dark:text-red-400" />
                    ) : (
                      <FileText className="h-4 w-4 text-red-500 dark:text-red-400" />
                    )}
                    {t('exceptions.exportPdf', 'Export PDF')}
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                fetchData();
                fetchStats();
              }}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {canSubmit && (
              <Button variant="primary" size="sm" onClick={() => setShowSubmit(true)}>
                <Plus className="h-4 w-4 me-1" />
                {t('exceptions.submitException')}
              </Button>
            )}
          </div>
        </div>

        {/* Statistics dashboard */}
        <StatsDashboard stats={stats} loading={statsLoading} />

        {/* Tabs */}
        <div>
          <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
            {TABS.map((tab) => {
              const count = counts[tab.id] ?? 0;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 px-4 py-3 text-sm font-medium transition-colors ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
                >
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                  )}
                  <span className="flex items-center gap-2">
                    {tab.label}
                    {tab.urgent && count > 0 ? (
                      <span className="inline-flex items-center justify-center rounded-full min-w-[1.25rem] px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white">
                        {count}
                      </span>
                    ) : !loading && count > 0 ? (
                      <span
                        className={`inline-flex items-center justify-center rounded-full min-w-[1.25rem] px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-blue-600 text-white dark:bg-blue-500' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          <PageCard>
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin me-2" />
                Loading exceptions...
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400 dark:text-slate-500">
                <ShieldAlert className="h-10 w-10 opacity-30" />
                <p className="text-sm">No exceptions found for this filter.</p>
                {canSubmit && activeTab === 'all' && (
                  <Button variant="outline" size="sm" onClick={() => setShowSubmit(true)}>
                    <Plus className="h-4 w-4 me-1" />
                    Submit First Exception
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => (
                  <ExceptionCard
                    key={item.id}
                    item={item}
                    userRole={userRole}
                    onAction={(action, exc) => setActionTarget({ action, item: exc })}
                    busy={busyId === item.id}
                  />
                ))}
              </div>
            )}
          </PageCard>
        </div>
      </div>

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {filtered.length > 0 && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <RiskExceptionsReportShell
            ref={reportRef}
            data={filtered}
            stats={stats}
            allCount={exceptions.length}
            scopeLabel={scopeLabel}
            orgName={branding?.organization_name ?? 'سهيل'}
            userName={currentUser.full_name}
            userRole={currentUser.role}
            lang={lang}
          />
        </div>
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Risk Exceptions report — offscreen shell                                 */
/*                                                                           */
/*  Single React composition that replaces the legacy 5-page html2canvas     */
/*  exporter (pages/export-utils/exportPDF.js + pdfPages.js). Charts are     */
/*  pre-rendered via Canvas 2D (drawPieCanvas / drawBarCanvas / …) and       */
/*  dropped into ChartBlock — same pattern the four dashboards use.          */
/* ═══════════════════════════════════════════════════════════════════════════ */

const LEVEL_BADGE = {
  Critical: { bg: '#fee2e2', fg: '#991b1b' },
  High: { bg: '#fef3c7', fg: '#92400e' },
  Medium: { bg: '#ecfccb', fg: '#3f6212' },
  Low: { bg: '#f0fdf4', fg: '#166534' },
};
const STATUS_BADGE = {
  approved: { bg: '#d1fae5', fg: '#065f46' },
  rejected: { bg: '#fee2e2', fg: '#991b1b' },
  pending_analyst: { bg: '#fef3c7', fg: '#92400e' },
  pending_manager: { bg: '#dbeafe', fg: '#1e40af' },
  resolved: { bg: '#f1f5f9', fg: '#475569' },
  expired: { bg: '#fde8d0', fg: '#c2410c' },
};
const STEP_COLOR = {
  submission: '#2563eb',
  analyst: '#d97706',
  approved: '#059669',
  rejected: '#dc2626',
  expired: '#9a3412',
};
const STEP_BG = {
  submission: '#eff6ff',
  analyst: '#fffbeb',
  approved: '#f0fdf4',
  rejected: '#fef2f2',
  expired: '#fff7ed',
};

const RiskExceptionsReportShell = React.forwardRef(function RiskExceptionsReportShell(
  { data, stats, allCount, scopeLabel, orgName, userName, userRole, lang },
  ref
) {
  const T = tx(lang);
  const today = new Date();
  const dispDate = fmtDateLong(today, lang);

  // ── Derived KPIs ────────────────────────────────────────────────────────
  const approvedCount = data.filter((e) => e.status === 'approved' && !e.is_expired).length;
  const rejectedCount = data.filter((e) => e.status === 'rejected').length;
  const pendingCount = data.filter((e) =>
    ['pending_analyst', 'pending_manager'].includes(e.status)
  ).length;
  const expiredCount = data.filter((e) => e.status === 'expired' || e.is_expired).length;
  const resolvedCount = data.filter((e) => e.status === 'resolved').length;
  const decided = approvedCount + rejectedCount;
  const approvalRate = decided > 0 ? Math.round((approvedCount / decided) * 100) : 0;
  const avgResValue =
    stats?.avg_resolution_days != null
      ? `${Number(stats.avg_resolution_days).toFixed(1)} ${T.days}`
      : T.notAvailable;

  // ── Chart data (canvas → data URL, deterministic offscreen) ────────────
  const monthly = buildMonthlyData(data, lang);
  const pieSlices = [
    { value: approvedCount, color: '#22c55e', label: T.approved },
    { value: rejectedCount, color: '#ef4444', label: T.rejected },
    {
      value: data.filter((e) => e.status === 'pending_analyst').length,
      color: '#f59e0b',
      label: T.pendingAnalyst,
    },
    {
      value: data.filter((e) => e.status === 'pending_manager').length,
      color: '#3b82f6',
      label: T.pendingManager,
    },
    { value: resolvedCount, color: '#94a3b8', label: T.resolved },
    { value: expiredCount, color: '#dc2626', label: T.expired },
  ].filter((s) => s.value > 0);

  const lvlBuckets = [
    { key: 'Critical', label: T.critical, color: '#dc2626', min: 16, max: Infinity },
    { key: 'High', label: T.high, color: '#f97316', min: 10, max: 16 },
    { key: 'Medium', label: T.medium, color: '#eab308', min: 5, max: 10 },
    { key: 'Low', label: T.low, color: '#22c55e', min: 0.0001, max: 5 },
  ]
    .map((b) => {
      const count = data.filter((e) => {
        const s = Number(e.risk_inherent_score || 0);
        return s >= b.min && s < b.max;
      }).length;
      return { ...b, count };
    })
    .filter((b) => b.count > 0);

  const pieSrc = pieSlices.length > 0 ? drawPieCanvas(pieSlices, 320, 320) : null;
  const barSrc =
    lvlBuckets.length > 0
      ? drawBarCanvas(
          lvlBuckets.map((b) => b.label),
          lvlBuckets.map((b) => b.count),
          lvlBuckets.map((b) => b.color),
          360,
          220
        )
      : null;
  const lineSrc =
    monthly.length >= 2
      ? drawLineCanvas(
          monthly.map((m) => m.label),
          monthly.map((m) => m.submitted),
          700,
          230
        )
      : null;
  const groupedSrc =
    monthly.length >= 2
      ? drawGroupedBarCanvas(
          monthly.map((m) => m.label),
          monthly.map((m) => m.approved),
          monthly.map((m) => m.rejected),
          '#22c55e',
          '#ef4444',
          lang,
          700,
          230
        )
      : null;

  const withWorkflow = data.filter((e) => e.analyst_reviewed_by_name || e.manager_decision_by_name);
  const hasCharts = lineSrc || groupedSrc || barSrc;

  const recordsText =
    data.length === allCount
      ? `${data.length} ${data.length === 1 ? T.exceptionWord : T.exceptionsWord}`
      : `${data.length} ${data.length === 1 ? T.exceptionWord : T.exceptionsWord} (${T.filteredFrom} ${allCount})`;

  // ReportShell forces a global dir="ltr" so the bidi algorithm can leave
  // English labels / dates / "X / Y" compounds intact. That means free-form
  // Arabic prose has to opt back into RTL locally, and every embedded
  // Latin/numeric token has to be isolated with <bdi> so it doesn't drift
  // into the wrong reading order ("GRC", percentages, integers etc.).
  const avgResNum =
    stats?.avg_resolution_days != null ? Number(stats.avg_resolution_days).toFixed(1) : null;
  const summaryNode =
    lang === 'ar' ? (
      <span dir="rtl">
        من أصل <bdi>{data.length}</bdi> طلب استثناء، تلقى <bdi>{decided}</bdi> قرارًا من مدير{' '}
        <bdi>GRC</bdi> (نسبة الموافقة: <bdi>{`${approvalRate}%`}</bdi>). <bdi>{pendingCount}</bdi>{' '}
        استثناء{pendingCount !== 1 ? 'ات' : ''} في انتظار الإجراء حاليًا.
        {avgResNum != null && (
          <>
            {' '}
            متوسط وقت الحل: <bdi>{avgResNum}</bdi> يوم.
          </>
        )}
      </span>
    ) : (
      <span>
        Of <bdi>{data.length}</bdi> exception request{data.length !== 1 ? 's' : ''},{' '}
        <bdi>{decided}</bdi> received a GRC Manager decision (approval rate:{' '}
        <bdi>{`${approvalRate}%`}</bdi>). <bdi>{pendingCount}</bdi> exception
        {pendingCount !== 1 ? 's are' : ' is'} currently awaiting action.
        {avgResNum != null && (
          <>
            {' '}
            Average resolution time: <bdi>{avgResNum}</bdi> days.
          </>
        )}
      </span>
    );

  const topMonth =
    monthly.length > 0
      ? monthly.reduce((a, b) => (a.submitted > b.submitted ? a : b), { submitted: 0, label: '—' })
      : { submitted: 0, label: '—' };

  return (
    <ReportShell
      ref={ref}
      orgName={orgName}
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'Risk Exceptions Register',
        titleAr: 'تقرير سجل استثناءات المخاطر',
        subtitle: recordsText,
        reportDetailsLabel: T.reportDetails,
        infoRows: [
          [T.reportDate, dispDate],
          [T.generatedBy, `${userName || 'N/A'}${userRole ? ` (${userRole})` : ''}`],
          [T.totalRecords, recordsText],
          [T.scopeLabel, scopeLabel || T.all],
          [T.classification, T.confidential],
        ],
      }}
    >
      {/* ═══ Executive Summary ═══ */}
      <SectionHeader title={T.execSummary} subtitle={T.kpiMetrics} />
      <KpiGrid
        columns={3}
        items={[
          {
            label: T.totalExceptions,
            value: data.length,
            color: reportTheme.colors.status.info,
            bg: reportTheme.colors.status.infoBg,
          },
          {
            label: T.approvedActive,
            value: approvedCount,
            color: reportTheme.colors.status.success,
            bg: reportTheme.colors.status.successBg,
          },
          {
            label: T.rejectedKpi,
            value: rejectedCount,
            color: reportTheme.colors.status.danger,
            bg: reportTheme.colors.status.dangerBg,
          },
          {
            label: T.pendingReview,
            value: pendingCount,
            color: reportTheme.colors.status.warning,
            bg: reportTheme.colors.status.warningBg,
          },
          { label: T.expiredKpi, value: expiredCount, color: '#9a3412', bg: '#fff7ed' },
          {
            label: T.approvalRate,
            value: `${approvalRate}%`,
            color: reportTheme.colors.brand.navy,
          },
        ]}
      />
      <KpiGrid
        columns={3}
        items={[
          { label: T.avgResLabel, value: avgResValue, color: reportTheme.colors.brand.navy },
          {
            label: T.expSoonLabel,
            value: String(stats?.expiring_soon_count ?? 0),
            color: reportTheme.colors.status.warning,
          },
          {
            label: T.resolvedLabel,
            value: String(resolvedCount),
            color: reportTheme.colors.text.muted,
          },
        ]}
      />

      {pieSrc && <ChartBlock src={pieSrc} caption={T.statusDistLabel} height={220} />}
      {barSrc && <ChartBlock src={barSrc} caption={T.riskLevelDistLabel} height={200} />}

      <TextBlock title={T.workflowSummary}>{summaryNode}</TextBlock>

      {/* ═══ Exceptions Detail ═══ */}
      <SectionHeader title={T.exceptionsDetail} subtitle={`${T.total} ${recordsText}`} />
      <DataTable
        headers={[
          { label: T.excId, width: 80 },
          { label: T.excRiskId, width: 70 },
          { label: T.status, align: 'center', width: 100 },
          { label: T.riskLevel, align: 'center', width: 80 },
          { label: T.exceptionTitle },
          { label: T.requestedBy, width: 100 },
          { label: T.requestDate, width: 95 },
          { label: T.expiryDate, width: 95 },
        ]}
        rows={data.map((exc) => {
          const st = effectiveStatus(exc);
          const stMeta = STATUS_BADGE[st] || {
            bg: reportTheme.colors.surface.borderSoft,
            fg: reportTheme.colors.text.muted,
          };
          const lvlKey = riskLevelKey(exc);
          const lvlMeta = LEVEL_BADGE[lvlKey] || {
            bg: reportTheme.colors.surface.borderSoft,
            fg: reportTheme.colors.text.muted,
          };
          return [
            { value: exc.exception_id || '—', color: reportTheme.colors.brand.navy },
            { value: exc.risk_unique_id || '—', color: reportTheme.colors.text.muted },
            {
              value:
                T[
                  st === 'pending_analyst'
                    ? 'pendingAnalyst'
                    : st === 'pending_manager'
                      ? 'pendingManager'
                      : st
                ] || st,
              badge: true,
              bg: stMeta.bg,
              color: stMeta.fg,
            },
            { value: riskLevelLabel(exc, lang), badge: true, bg: lvlMeta.bg, color: lvlMeta.fg },
            { value: exc.title || '—' },
            { value: exc.submitted_by_name || '—', color: reportTheme.colors.text.muted },
            { value: fmtDateLong(exc.submitted_at, lang), color: reportTheme.colors.text.muted },
            {
              value: exc.expiry_date ? fmtDateLong(exc.expiry_date, lang) : '—',
              color: reportTheme.colors.text.muted,
            },
          ];
        })}
      />

      {/* ═══ Workflow Timelines ═══ */}
      {withWorkflow.length > 0 && (
        <>
          <SectionHeader title={T.workflowTimelines} subtitle={T.workflowDesc} />
          {withWorkflow.map((exc) => (
            <WorkflowCard key={exc.id} exc={exc} lang={lang} T={T} />
          ))}
        </>
      )}

      {/* ═══ Trend Analysis & Charts ═══ */}
      {hasCharts && (
        <>
          <SectionHeader title={T.trendAnalysis} subtitle={T.analysisInsights} />
          {lineSrc && <ChartBlock src={lineSrc} caption={T.monthlySubmitted} height={220} />}
          {groupedSrc && <ChartBlock src={groupedSrc} caption={T.monthlyApprVsRej} height={220} />}
          {barSrc && <ChartBlock src={barSrc} caption={T.riskLevelDistChart} height={200} />}
          <KpiGrid
            columns={4}
            items={[
              {
                label: T.totalExceptions,
                value: String(data.length),
                color: reportTheme.colors.brand.navy,
              },
              {
                label: T.approvalRate,
                value: `${approvalRate}%`,
                color: reportTheme.colors.status.success,
              },
              {
                label: T.monthsTracked,
                value: String(monthly.length),
                color: reportTheme.colors.status.info,
              },
              {
                label: T.topMonth,
                value: `${topMonth.label} (${topMonth.submitted})`,
                color: reportTheme.colors.brand.gold,
              },
            ]}
          />
        </>
      )}
    </ReportShell>
  );
});

/* Per-exception workflow timeline card. Marked data-pdf-break so the
   slicer packs cards across pages without splitting one in half. */
function WorkflowCard({ exc, lang, T }) {
  const st = effectiveStatus(exc);
  const stMeta = STATUS_BADGE[st] || {
    bg: reportTheme.colors.surface.borderSoft,
    fg: reportTheme.colors.text.muted,
  };
  const stLabel =
    T[
      st === 'pending_analyst' ? 'pendingAnalyst' : st === 'pending_manager' ? 'pendingManager' : st
    ] || st;
  const steps = [
    {
      type: 'submission',
      role: T.riskOwner,
      name: exc.submitted_by_name || '—',
      date: fmtDateLong(exc.submitted_at, lang),
      notes: exc.justification,
      outcome: T.submittedAction,
    },
    ...(exc.analyst_reviewed_by_name
      ? [
          {
            type: 'analyst',
            role: T.riskAnalyst,
            name: exc.analyst_reviewed_by_name,
            date: fmtDateLong(exc.analyst_reviewed_at, lang),
            notes: exc.analyst_notes,
            outcome: analystDecision(exc, lang),
          },
        ]
      : []),
    ...(exc.manager_decision_by_name
      ? [
          {
            type: st === 'approved' ? 'approved' : 'rejected',
            role: T.grcManagerRole,
            name: exc.manager_decision_by_name,
            date: fmtDateLong(exc.manager_decision_at, lang),
            notes: exc.manager_notes,
            outcome: st === 'approved' ? T.approved : T.rejected,
          },
        ]
      : []),
    ...(st === 'expired'
      ? [
          {
            type: 'expired',
            role: T.system,
            name: T.automatic,
            date: exc.expiry_date ? fmtDateLong(exc.expiry_date, lang) : '—',
            notes: `${T.periodLapsed} ${exc.expiry_date || '—'}`,
            outcome: T.expired,
          },
        ]
      : []),
  ];

  return (
    <div
      data-pdf-break
      style={{
        margin: '8px 0 12px',
        border: `1px solid ${reportTheme.colors.surface.border}`,
        borderRadius: 8,
        overflow: 'hidden',
        breakInside: 'avoid',
      }}
    >
      <div
        style={{
          background: reportTheme.colors.surface.light,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `1px solid ${reportTheme.colors.surface.border}`,
        }}
      >
        <div
          style={{
            fontWeight: 700,
            color: reportTheme.colors.brand.navy,
            fontSize: 11,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: 480,
          }}
        >
          {exc.exception_id || ''} — {exc.title || ''}
        </div>
        <span
          style={{
            background: stMeta.bg,
            color: stMeta.fg,
            padding: '2px 10px',
            borderRadius: 12,
            fontSize: 9,
            fontWeight: 700,
          }}
        >
          {stLabel}
        </span>
      </div>
      <div style={{ padding: '10px 14px' }}>
        {steps.map((step, i) => {
          const isLast = i === steps.length - 1;
          const sc = STEP_COLOR[step.type] || reportTheme.colors.text.muted;
          const sb = STEP_BG[step.type] || reportTheme.colors.surface.light;
          const notes = step.notes ? String(step.notes).trim().slice(0, 130) : '';
          return (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: isLast ? 0 : 8 }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: 18,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: sc,
                    marginTop: 3,
                  }}
                />
                {!isLast && (
                  <div
                    style={{
                      width: 2,
                      flex: 1,
                      background: reportTheme.colors.surface.border,
                      margin: '3px 0',
                      minHeight: 10,
                    }}
                  />
                )}
              </div>
              <div
                style={{
                  flex: 1,
                  background: sb,
                  border: `1px solid ${reportTheme.colors.surface.border}`,
                  borderRadius: 6,
                  padding: '8px 10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 3,
                  }}
                >
                  <div style={{ fontWeight: 700, color: sc, fontSize: 10 }}>{step.role}</div>
                  <span
                    style={{
                      background: '#ffffff',
                      color: sc,
                      border: `1px solid ${sc}`,
                      padding: '1px 8px',
                      borderRadius: 8,
                      fontSize: 9,
                      fontWeight: 600,
                    }}
                  >
                    {step.outcome}
                  </span>
                </div>
                <div
                  style={{
                    color: reportTheme.colors.text.muted,
                    fontSize: 9,
                    marginBottom: notes ? 3 : 0,
                  }}
                >
                  {step.name} • {step.date}
                </div>
                {notes && (
                  <div
                    style={{
                      color: reportTheme.colors.text.muted,
                      fontSize: 9,
                      lineHeight: 1.4,
                      fontStyle: 'italic',
                    }}
                  >
                    "{notes}
                    {step.notes && step.notes.length > 130 ? '…' : ''}"
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
