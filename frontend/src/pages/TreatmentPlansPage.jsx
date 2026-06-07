import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ClipboardList,
  CheckCircle,
  Clock,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Plus,
  Download,
} from 'lucide-react';
import { useUI } from '../context/useUI';
import { treatmentAPI, riskRegisterAPI } from '../services/riskAPI';
import { userAPI } from '../services/authAPI';
import { complianceAPI } from '../services/complianceAPI';

import TreatmentCharts from './treatment/TreatmentCharts';
import { TreatmentFilterBar, BulkActionBar, TreatmentTable } from './treatment/TreatmentTable';
import {
  Modal,
  ReasonModal,
  TreatmentFormModal,
  TreatmentDetailModal,
} from './treatment/TreatmentModals';
import { STATUS_OPTIONS, STRATEGY_OPTIONS } from './treatment/TreatmentHelpers';

export default function TreatmentPlansPage() {
  const { t, isRtl } = useUI();

  const [plans, setPlans] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [risks, setRisks] = useState([]);
  const [users, setUsers] = useState([]);
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [strategyFilter, setStrategyFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [rejectPlan, setRejectPlan] = useState(null);
  const [revisionPlan, setRevisionPlan] = useState(null);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 10;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (strategyFilter) params.strategy = strategyFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (assignedFilter) params.assigned_to = assignedFilter;
      if (overdueOnly) params.overdue_only = 'true';
      if (searchQuery) params.search = searchQuery;

      const [plansData, dashData] = await Promise.all([
        treatmentAPI.getTreatments(params),
        treatmentAPI.getDashboard(),
      ]);
      const plansList = Array.isArray(plansData) ? plansData : plansData?.results || [];
      setPlans(plansList);
      setDashboard(dashData);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, strategyFilter, priorityFilter, assignedFilter, overdueOnly, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [risksData, usersData, controlsData] = await Promise.all([
          riskRegisterAPI.getAll(),
          userAPI.getUsers(),
          complianceAPI.getECCControls({ page_size: 500 }),
        ]);
        setRisks(Array.isArray(risksData) ? risksData : risksData?.results || []);
        setUsers(Array.isArray(usersData) ? usersData : usersData?.results || []);
        setControls(Array.isArray(controlsData) ? controlsData : controlsData?.results || []);
      } catch {
        /* non-critical */
      }
    };
    loadMeta();
  }, []);

  const totalPages = Math.ceil(plans.length / perPage);
  const paginatedPlans = plans.slice((page - 1) * perPage, page * perPage);

  const isOverdue = (plan) => {
    if (!plan.deadline) return false;
    return (
      new Date(plan.deadline) < new Date() &&
      !['Completed', 'Cancelled', 'Rejected'].includes(plan.status)
    );
  };

  // ── CRUD ──────────────────────────────────────────────────────────────────
  const handleSave = async (formData) => {
    setSaving(true);
    try {
      if (editingPlan) await treatmentAPI.patchTreatment(editingPlan.id, formData);
      else await treatmentAPI.createTreatment(formData);
      setShowForm(false);
      setEditingPlan(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Error saving');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await treatmentAPI.deleteTreatment(id);
      setDeleteConfirm(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error deleting');
    }
  };

  const handleApprove = async (plan) => {
    try {
      await treatmentAPI.approve(plan.id, { reason: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Error approving');
    }
  };

  const handleReject = async (id, data) => {
    try {
      await treatmentAPI.reject(id, data);
      setRejectPlan(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Error rejecting');
    }
  };

  const handleRevision = async (id, data) => {
    try {
      await treatmentAPI.requestRevision(id, data);
      setRevisionPlan(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Error requesting revision');
    }
  };

  // ── Bulk selection ────────────────────────────────────────────────────────
  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allOnPageSelected = useMemo(
    () => paginatedPlans.length > 0 && paginatedPlans.every((p) => selectedIds.has(p.id)),
    [paginatedPlans, selectedIds]
  );
  const someOnPageSelected = useMemo(
    () => paginatedPlans.some((p) => selectedIds.has(p.id)),
    [paginatedPlans, selectedIds]
  );

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) paginatedPlans.forEach((p) => next.delete(p.id));
      else paginatedPlans.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const handleBulkAction = async (action, value = '') => {
    if (selectedIds.size === 0) return;
    let confirmMsg = '';
    if (action === 'change_status') confirmMsg = `Change status of ${selectedIds.size} plans?`;
    else if (action === 'change_assigned')
      confirmMsg = `Change assignee of ${selectedIds.size} plans?`;
    else if (action === 'delete') confirmMsg = `Delete ${selectedIds.size} plans?`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await treatmentAPI.bulkUpdate({ ids: Array.from(selectedIds), action, value });
      setSelectedIds(new Set());
      fetchData();
    } catch (err) {
      alert(err?.response?.data?.error || t('common.error') || 'Error');
    }
  };

  const handleExportExcel = async () => {
    // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
    const { utils, writeFile } = await import('xlsx');
    const data = plans.map((p) => ({
      [t('treatment.risk')]: p.risk_title || '',
      [t('treatment.planTitle')]: p.action_item || '',
      [t('treatment.priority')]: p.priority || '',
      [t('treatment.strategy')]: p.strategy || '',
      [t('treatment.status')]: p.status || '',
      [t('treatment.assignedTo')]: p.assigned_to_name || '',
      [t('treatment.dueDate')]: p.deadline || '',
      [t('treatment.completionRate')]: `${p.completion_percentage || 0}%`,
    }));
    const ws = utils.json_to_sheet(data);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Treatment Plans');
    writeFile(wb, `treatment-plans-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // ── Charts data ───────────────────────────────────────────────────────────
  const strategyChartData = dashboard
    ? STRATEGY_OPTIONS.map((s) => ({
        name: t(`treatment.${s.toLowerCase()}`),
        value: dashboard.by_strategy?.[s] || 0,
      }))
    : [];
  const statusChartData = dashboard
    ? STATUS_OPTIONS.map((s) => ({ name: s, value: dashboard.by_status?.[s] || 0 }))
    : [];

  if (loading && !dashboard) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-300">
          {error}
          <button onClick={fetchData} className="ms-4 underline">
            {t('common.retry') || 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('treatment.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('treatment.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Download className="w-4 h-4" /> {t('common.export') || 'Export'}
          </button>
          <button
            onClick={() => {
              setEditingPlan(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" /> {t('treatment.addNew')}
          </button>
        </div>
      </div>

      {/* Overdue Alert */}
      {dashboard?.overdue > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <span className="font-bold text-red-700 dark:text-red-300">
              {dashboard.overdue} {t('treatment.overdueAlert')}
            </span>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            {
              label: t('treatment.total'),
              value: dashboard.total,
              icon: ClipboardList,
              color: 'blue',
            },
            {
              label: t('treatment.completed'),
              value: dashboard.by_status?.Completed || 0,
              icon: CheckCircle,
              color: 'green',
            },
            {
              label: t('treatment.inProgress'),
              value: dashboard.by_status?.['In Progress'] || 0,
              icon: Clock,
              color: 'yellow',
            },
            {
              label: t('treatment.pending'),
              value: dashboard.by_status?.Pending || 0,
              icon: AlertCircle,
              color: 'orange',
            },
            {
              label: t('treatment.overdue'),
              value: dashboard.overdue,
              icon: AlertTriangle,
              color: 'red',
            },
            {
              label: t('treatment.completionRate'),
              value: `${dashboard.completion_rate}%`,
              icon: TrendingUp,
              color: 'purple',
            },
          ].map((card, i) => {
            const Icon = card.icon;
            const cc = {
              blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
              green: 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400',
              yellow: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
              orange: 'bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
              red: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400',
              purple: 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
            };
            return (
              <div
                key={i}
                className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${cc[card.color]}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-white">{card.value}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts */}
      {dashboard && dashboard.total > 0 && (
        <TreatmentCharts strategyChartData={strategyChartData} statusChartData={statusChartData} />
      )}

      {/* Filters */}
      <TreatmentFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        strategyFilter={strategyFilter}
        setStrategyFilter={setStrategyFilter}
        priorityFilter={priorityFilter}
        setPriorityFilter={setPriorityFilter}
        assignedFilter={assignedFilter}
        setAssignedFilter={setAssignedFilter}
        overdueOnly={overdueOnly}
        setOverdueOnly={setOverdueOnly}
        users={users}
        setPage={setPage}
      />

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        handleBulkAction={handleBulkAction}
        users={users}
      />

      {/* Table */}
      <TreatmentTable
        plans={plans}
        paginatedPlans={paginatedPlans}
        page={page}
        setPage={setPage}
        totalPages={totalPages}
        perPage={perPage}
        selectedIds={selectedIds}
        allOnPageSelected={allOnPageSelected}
        someOnPageSelected={someOnPageSelected}
        toggleSelectOne={toggleSelectOne}
        toggleSelectAllOnPage={toggleSelectAllOnPage}
        isOverdue={isOverdue}
        handleApprove={handleApprove}
        setRejectPlan={setRejectPlan}
        setRevisionPlan={setRevisionPlan}
        setSelectedPlan={setSelectedPlan}
        setShowDetail={setShowDetail}
        setEditingPlan={setEditingPlan}
        setShowForm={setShowForm}
        setDeleteConfirm={setDeleteConfirm}
      />

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <Modal
          onClose={() => setDeleteConfirm(null)}
          title={t('common.confirmDelete') || 'Confirm Delete'}
        >
          <p className="text-slate-600 dark:text-slate-400 mb-6">{t('treatment.deleteConfirm')}</p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setDeleteConfirm(null)}
              className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {t('common.cancel') || 'Cancel'}
            </button>
            <button
              onClick={() => handleDelete(deleteConfirm.id)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
            >
              {t('common.delete') || 'Delete'}
            </button>
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {rejectPlan && (
        <ReasonModal
          title={t('treatment.rejectPlan')}
          description={`${t('treatment.rejectConfirm')}: ${rejectPlan.action_item}`}
          placeholder={t('treatment.rejectReason')}
          confirmLabel={t('treatment.confirmReject')}
          confirmColor="bg-red-600 hover:bg-red-700"
          onConfirm={(reason) => handleReject(rejectPlan.id, { reason })}
          onClose={() => setRejectPlan(null)}
        />
      )}

      {/* Revision Modal */}
      {revisionPlan && (
        <ReasonModal
          title={t('treatment.requestRevision')}
          description={`${t('treatment.requestRevision')}: ${revisionPlan.action_item}`}
          placeholder={t('treatment.rejectReason')}
          confirmLabel={t('treatment.requestRevision')}
          confirmColor="bg-yellow-600 hover:bg-yellow-700"
          onConfirm={(reason) => handleRevision(revisionPlan.id, { reason })}
          onClose={() => setRevisionPlan(null)}
        />
      )}

      {/* Form Modal */}
      {showForm && (
        <TreatmentFormModal
          plan={editingPlan}
          risks={risks}
          users={users}
          controls={controls}
          saving={saving}
          t={t}
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditingPlan(null);
          }}
        />
      )}

      {/* Detail Modal */}
      {showDetail && selectedPlan && (
        <TreatmentDetailModal
          plan={selectedPlan}
          t={t}
          isOverdue={isOverdue(selectedPlan)}
          onClose={() => {
            setShowDetail(false);
            setSelectedPlan(null);
          }}
        />
      )}
    </div>
  );
}
