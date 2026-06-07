// Table + Bulk Action Bar + Filters for TreatmentPlansPage
import {
  AlertTriangle,
  Eye,
  Pencil,
  Trash2,
  ThumbsUp,
  XCircle,
  RotateCcw,
  Filter,
  Search,
} from 'lucide-react';
import { useUI } from '../../context/useUI';
import {
  STATUS_OPTIONS,
  STRATEGY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  STRATEGY_COLORS,
  PRIORITY_COLORS,
  Badge,
} from './TreatmentHelpers';

// ── FilterBar ─────────────────────────────────────────────────────────────────

export function TreatmentFilterBar({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  strategyFilter,
  setStrategyFilter,
  priorityFilter,
  setPriorityFilter,
  assignedFilter,
  setAssignedFilter,
  overdueOnly,
  setOverdueOnly,
  users,
  setPage,
}) {
  const { t } = useUI();
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('common.search') || 'Search...'}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="ps-9 pe-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
        >
          <option value="">{t('treatment.allStatuses')}</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={strategyFilter}
          onChange={(e) => {
            setStrategyFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
        >
          <option value="">{t('treatment.allStrategies')}</option>
          {STRATEGY_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
        >
          <option value="">{t('treatment.allPriorities')}</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {t(`treatment.${p}`)}
            </option>
          ))}
        </select>
        <select
          value={assignedFilter}
          onChange={(e) => {
            setAssignedFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
        >
          <option value="">{t('treatment.assignedTo')}</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.full_name || u.username}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => {
              setOverdueOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded border-slate-300 text-red-600 focus:ring-red-500"
          />
          {t('treatment.overdueOnly')}
        </label>
      </div>
    </div>
  );
}

// ── BulkActionBar ─────────────────────────────────────────────────────────────

export function BulkActionBar({ selectedIds, setSelectedIds, handleBulkAction, users }) {
  const { t } = useUI();
  if (selectedIds.size === 0) return null;
  return (
    <div className="sticky top-0 z-20 flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-slate-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="font-bold">
          {selectedIds.size} {t('bulk.selected') || 'selected'}
        </span>
        <button
          onClick={() => setSelectedIds(new Set())}
          className="text-sky-600 dark:text-sky-400 text-sm underline"
        >
          {t('bulk.clearSelection') || 'Clear'}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              handleBulkAction('change_status', e.target.value);
              e.target.value = '';
            }
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="">{t('bulk.changeStatus') || 'Change Status…'}</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              handleBulkAction('change_assigned', e.target.value);
              e.target.value = '';
            }
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="">{t('bulk.changeAssigned') || 'Change Assignee…'}</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.full_name || u.username}
            </option>
          ))}
        </select>
        <button
          onClick={() => handleBulkAction('delete')}
          className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500 flex items-center gap-1"
        >
          <Trash2 className="w-4 h-4" /> {t('bulk.delete') || 'Delete'}
        </button>
      </div>
    </div>
  );
}

// ── TreatmentTable ────────────────────────────────────────────────────────────

export function TreatmentTable({
  plans,
  paginatedPlans,
  page,
  setPage,
  totalPages,
  perPage,
  selectedIds,
  allOnPageSelected,
  someOnPageSelected,
  toggleSelectOne,
  toggleSelectAllOnPage,
  isOverdue,
  handleApprove,
  setRejectPlan,
  setRevisionPlan,
  setSelectedPlan,
  setShowDetail,
  setEditingPlan,
  setShowForm,
  setDeleteConfirm,
}) {
  const { t } = useUI();

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      {plans.length === 0 ? (
        <div className="text-center py-16 text-slate-500 dark:text-slate-400">
          <p>{t('treatment.noPlans')}</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = !allOnPageSelected && someOnPageSelected;
                      }}
                      onChange={toggleSelectAllOnPage}
                      aria-label={t('bulk.selectAll') || 'Select all'}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.risk')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.planTitle')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.priority')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.strategy')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.status')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.assignedTo')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.dueDate')}
                  </th>
                  <th className="px-4 py-3 text-start font-medium text-slate-600 dark:text-slate-300">
                    {t('treatment.completionRate')}
                  </th>
                  <th className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-300"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {paginatedPlans.map((plan) => (
                  <tr
                    key={plan.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-700/30 transition ${selectedIds.has(plan.id) ? 'bg-sky-50 dark:bg-sky-950/20' : ''}`}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(plan.id)}
                        onChange={() => toggleSelectOne(plan.id)}
                        aria-label={`Select ${plan.action_item}`}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 max-w-[180px] truncate">
                      {plan.risk_title || '-'}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white max-w-[180px] truncate">
                      {plan.action_item}
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={plan.priority || 'medium'} colorMap={PRIORITY_COLORS} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={plan.strategy || 'Mitigate'} colorMap={STRATEGY_COLORS} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={plan.status} colorMap={STATUS_COLORS} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {plan.assigned_to_name || '-'}
                    </td>
                    <td
                      className={`px-4 py-3 ${isOverdue(plan) ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-600 dark:text-slate-400'}`}
                    >
                      {plan.deadline || '-'}
                      {isOverdue(plan) && <AlertTriangle className="inline w-3.5 h-3.5 ms-1" />}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-200 dark:bg-slate-600 rounded-full h-2 max-w-[80px]">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${plan.completion_percentage || 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {plan.completion_percentage || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-0.5">
                        {plan.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(plan)}
                              className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/30 text-green-600 transition"
                              title={t('treatment.approve')}
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setRejectPlan(plan)}
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 transition"
                              title={t('treatment.reject')}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setRevisionPlan(plan)}
                              className="p-1.5 rounded-lg hover:bg-yellow-50 dark:hover:bg-yellow-900/30 text-yellow-600 transition"
                              title={t('treatment.requestRevision')}
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            setSelectedPlan(plan);
                            setShowDetail(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
                          title={t('common.view') || 'View'}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingPlan(plan);
                            setShowForm(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
                          title={t('common.edit') || 'Edit'}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(plan)}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 transition"
                          title={t('common.delete') || 'Delete'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700">
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {(page - 1) * perPage + 1}-{Math.min(page * perPage, plans.length)} / {plans.length}
              </span>
              <div className="flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
