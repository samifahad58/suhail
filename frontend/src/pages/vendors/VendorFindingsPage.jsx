import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Plus, Search, Clock } from 'lucide-react';
import { PageCard, StatCard } from '../../components/ui';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';
import { vendorAPI } from '../../services/vendorAPI';
import FindingFormModal from './FindingFormModal';

const SEV_COLORS = {
  critical:
    'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/50',
  high: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/50',
  medium:
    'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50',
  low: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50',
};

const STATUS_COLORS = {
  open: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  closed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  wont_fix: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export default function VendorFindingsPage() {
  const { t } = useUI();
  const [searchParams] = useSearchParams();
  const vendorFilter = searchParams.get('vendor') || '';

  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [filterSev, setFilterSev] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (vendorFilter) params.assessment__vendor = vendorFilter;
      if (filterSev) params.severity = filterSev;
      if (filterStatus) params.status = filterStatus;
      const data = await vendorAPI.getAllFindings(params);
      const list = Array.isArray(data) ? data : data.results || [];
      setFindings(list);
    } catch (err) {
      setError(err?.response?.data?.detail || t('findings.errors.loadFailed', 'Failed to load'));
    } finally {
      setLoading(false);
    }
  }, [vendorFilter, filterSev, filterStatus, t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return findings;
    const q = search.toLowerCase();
    return findings.filter(
      (f) =>
        (f.title || '').toLowerCase().includes(q) ||
        (f.description || '').toLowerCase().includes(q) ||
        (f.recommendation || '').toLowerCase().includes(q)
    );
  }, [findings, search]);

  const stats = useMemo(() => {
    const open = findings.filter((f) => f.status === 'open').length;
    const inProgress = findings.filter((f) => f.status === 'in_progress').length;
    const overdue = findings.filter(
      (f) => f.status !== 'closed' && f.due_date && new Date(f.due_date) < new Date()
    ).length;
    const critical = findings.filter(
      (f) => f.severity === 'critical' && f.status !== 'closed'
    ).length;
    return { open, inProgress, overdue, critical };
  }, [findings]);

  const handleStatusChange = async (finding, newStatus) => {
    try {
      const update = { status: newStatus };
      if (newStatus === 'closed') update.closed_at = new Date().toISOString();
      await vendorAPI.updateFinding(finding.id, update);
      await load();
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed');
    }
  };

  const handleCreate = async (data) => {
    if (!data._assessment_id) {
      setError(t('findings.errors.noAssessment', 'Select an assessment first'));
      return;
    }
    await vendorAPI.createAssessmentFinding(data._assessment_id, data);
    await load();
  };

  const handleEdit = async (data) => {
    if (!editTarget) return;
    await vendorAPI.updateFinding(editTarget.id, data);
    setEditTarget(null);
    await load();
  };

  const isOverdue = (f) => f.status !== 'closed' && f.due_date && new Date(f.due_date) < new Date();

  const sc =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t('findings.title', 'Vendor Findings')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('findings.subtitle', 'Track and remediate third-party assessment findings')}
          </p>
        </div>
      </div>

      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="findings-stats"
      >
        <StatCard
          label={t('findings.stats.open', 'Open')}
          value={stats.open}
          icon={AlertTriangle}
          variant="danger"
        />
        <StatCard
          label={t('findings.stats.inProgress', 'In Progress')}
          value={stats.inProgress}
          icon={Clock}
          variant="warning"
        />
        <StatCard
          label={t('findings.stats.overdue', 'Overdue')}
          value={stats.overdue}
          icon={AlertTriangle}
          variant={stats.overdue > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label={t('findings.stats.critical', 'Critical Open')}
          value={stats.critical}
          icon={AlertTriangle}
          variant={stats.critical > 0 ? 'danger' : 'default'}
        />
      </div>

      <PageCard
        title={t('findings.listTitle', 'All Findings')}
        subtitle={`${filtered.length} / ${findings.length}`}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={t('findings.searchPlaceholder', 'Search findings...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${sc} w-full ps-9`}
            />
          </div>
          <select value={filterSev} onChange={(e) => setFilterSev(e.target.value)} className={sc}>
            <option value="">{t('findings.filter.allSeverities', 'All severities')}</option>
            <option value="critical">{t('findings.severity.critical', 'Critical')}</option>
            <option value="high">{t('findings.severity.high', 'High')}</option>
            <option value="medium">{t('findings.severity.medium', 'Medium')}</option>
            <option value="low">{t('findings.severity.low', 'Low')}</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={sc}
          >
            <option value="">{t('findings.filter.allStatuses', 'All statuses')}</option>
            <option value="open">{t('findings.status.open', 'Open')}</option>
            <option value="in_progress">{t('findings.status.inProgress', 'In Progress')}</option>
            <option value="closed">{t('findings.status.closed', 'Closed')}</option>
            <option value="wont_fix">{t('findings.status.wontFix', "Won't Fix")}</option>
          </select>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {t('common.loading', 'Loading...')}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {t('findings.empty', 'No findings match your filters')}
          </div>
        ) : (
          <div className="overflow-x-auto" data-testid="findings-table">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="px-3 py-3 text-start">{t('findings.fields.title', 'Title')}</th>
                  <th className="px-3 py-3 text-start">{t('findings.fields.vendor', 'Vendor')}</th>
                  <th className="px-3 py-3 text-start">
                    {t('findings.fields.severity', 'Severity')}
                  </th>
                  <th className="px-3 py-3 text-start">{t('findings.fields.status', 'Status')}</th>
                  <th className="px-3 py-3 text-start">
                    {t('findings.fields.dueDate', 'Due Date')}
                  </th>
                  <th className="px-3 py-3 text-start">
                    {t('findings.fields.actions', 'Actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => (
                  <tr
                    key={f.id}
                    className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {f.title}
                      </div>
                      {f.recommendation && (
                        <div className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                          {f.recommendation}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                      {f.vendor_name || '—'}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${SEV_COLORS[f.severity] || ''}`}
                      >
                        {t(`findings.severity.${f.severity}`, f.severity)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[f.status] || ''}`}
                      >
                        {t(`findings.status.${f.status}`, f.status_display || f.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={
                          isOverdue(f)
                            ? 'font-semibold text-red-600 dark:text-red-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {f.due_date || '—'}
                        {isOverdue(f) && (
                          <AlertTriangle className="ms-1 inline h-3.5 w-3.5 align-text-bottom" />
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        {f.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(f, 'in_progress')}
                            className="rounded border border-amber-300 px-2 py-0.5 text-xs text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/20"
                          >
                            {t('findings.actions.start', 'Start')}
                          </button>
                        )}
                        {f.status === 'in_progress' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(f, 'closed')}
                            className="rounded border border-emerald-300 px-2 py-0.5 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-900/20"
                          >
                            {t('findings.actions.close', 'Close')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(f);
                            setModalOpen(true);
                          }}
                          className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {t('common.edit', 'Edit')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      <FindingFormModal
        open={modalOpen}
        finding={editTarget}
        onClose={() => {
          setModalOpen(false);
          setEditTarget(null);
        }}
        onSubmit={editTarget ? handleEdit : handleCreate}
      />
    </div>
  );
}
