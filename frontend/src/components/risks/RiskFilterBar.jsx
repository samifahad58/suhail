import React from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useUI } from '../../context/useUI';
import RiskAdvancedFilters from './RiskAdvancedFilters';

/**
 * Filter bar panel: search input, Views menu, quick-filter selects,
 * sort controls, column chooser, advanced filter toggle, pagination,
 * and bulk-action toolbar.
 */
export default function RiskFilterBar({
  query,
  setQuery,
  statusFilter,
  setStatusFilter,
  assetFilter,
  setAssetFilter,
  scoreFilter,
  setScoreFilter,
  sortBy,
  setSortBy,
  sortDir,
  setSortDir,
  showViewsMenu,
  setShowViewsMenu,
  newViewName,
  setNewViewName,
  views,
  activeViewId,
  showAdvancedFilters,
  setShowAdvancedFilters,
  filterCombinator,
  setFilterCombinator,
  filterRules,
  statusOptions,
  safeAssets,
  ownerOptions,
  safeRisks,
  sortedRisks,
  loading,
  pagedRisks: _pagedRisks,
  totalPages,
  safePage,
  pageSize,
  setPageSize,
  setPage,
  visibleColumns,
  showColumnChooser,
  setShowColumnChooser,
  selectedCount,
  selectedRisks,
  resetToDefault,
  updateRule,
  removeRule,
  addFilterRule,
  clearRules,
  saveView,
  loadView,
  deleteView,
  setColumns,
  bulkSetStatus,
  bulkChangeOwner,
  bulkDelete,
  exportCsv,
  clearSelection,
}) {
  const { t } = useUI();

  const columnLabelKeys = [
    ['risk', 'riskRegister.columns.risk'],
    ['title', 'riskRegister.columns.title'],
    ['asset', 'riskRegister.columns.asset'],
    ['inherent', 'riskRegister.columns.inherent'],
    ['residual', 'riskRegister.columns.residual'],
    ['status', 'riskRegister.columns.status'],
    ['owner', 'riskRegister.columns.owner'],
    ['due', 'riskRegister.columns.due'],
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      {/* Top row: search + controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('riskRegister.filterBar.searchPlaceholder')}
            className="w-full rounded-lg border border-slate-200 bg-white py-2 ps-10 pe-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('riskRegister.filterBar.filtersLabel')}
            </span>
          </div>

          {/* Views dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowViewsMenu((v) => !v)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('riskRegister.filterBar.views')}
            </button>

            {showViewsMenu ? (
              <div className="absolute start-0 top-11 z-30 w-[320px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-950">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t('riskRegister.filterBar.savedViews')}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    value={newViewName}
                    onChange={(e) => setNewViewName(e.target.value)}
                    placeholder={t('riskRegister.filterBar.viewNamePlaceholder')}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={saveView}
                    className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500"
                  >
                    {t('riskRegister.filterBar.save')}
                  </button>
                </div>

                <div className="mt-3 max-h-56 space-y-2 overflow-auto">
                  {!views.length ? (
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {t('riskRegister.filterBar.noViews')}
                    </div>
                  ) : (
                    views.map((v) => (
                      <div
                        key={v.id}
                        className={
                          'flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ' +
                          (String(activeViewId) === String(v.id)
                            ? 'border-sky-300 bg-sky-50 dark:border-sky-900/40 dark:bg-sky-950/30'
                            : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900')
                        }
                      >
                        <button
                          type="button"
                          onClick={() => loadView(v.id)}
                          className="flex-1 truncate text-start text-slate-700 hover:underline dark:text-slate-200"
                        >
                          {v.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteView(v.id)}
                          className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          {t('riskRegister.filterBar.deleteView')}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Quick filters */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">{t('riskRegister.filterBar.allStatus')}</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={assetFilter}
            onChange={(e) => setAssetFilter(e.target.value)}
            className="max-w-[240px] truncate rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">{t('riskRegister.filterBar.allAssets')}</option>
            {safeAssets.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={scoreFilter}
            onChange={(e) => setScoreFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">{t('riskRegister.filterBar.allScores')}</option>
            <option value="very_low">{t('riskRegister.filterBar.scoreVeryLow')}</option>
            <option value="low">{t('riskRegister.filterBar.scoreLow')}</option>
            <option value="high">{t('riskRegister.filterBar.scoreHigh')}</option>
            <option value="severe">{t('riskRegister.filterBar.scoreSevere')}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="updatedAt">{t('riskRegister.filterBar.sortUpdated')}</option>
            <option value="riskId">{t('riskRegister.filterBar.sortRiskId')}</option>
            <option value="asset">{t('riskRegister.filterBar.sortAsset')}</option>
            <option value="status">{t('riskRegister.filterBar.sortStatus')}</option>
            <option value="inherentScore">{t('riskRegister.filterBar.sortInherent')}</option>
            <option value="residualScore">{t('riskRegister.filterBar.sortResidual')}</option>
            <option value="dueDate">{t('riskRegister.filterBar.sortDue')}</option>
          </select>

          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {sortDir === 'asc' ? t('riskRegister.filterBar.asc') : t('riskRegister.filterBar.desc')}
          </button>

          <button
            type="button"
            onClick={resetToDefault}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('riskRegister.filterBar.reset')}
          </button>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((v) => !v)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('riskRegister.filterBar.advanced')}
          </button>

          {/* Column chooser */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColumnChooser((v) => !v)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('riskRegister.filterBar.columns')}
            </button>

            {showColumnChooser ? (
              <div className="absolute end-0 top-11 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-950">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t('riskRegister.filterBar.visibleColumns')}
                </div>

                {columnLabelKeys.map(([key, labelKey]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 py-1 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(visibleColumns?.[key])}
                      onChange={(e) => setColumns((prev) => ({ ...prev, [key]: e.target.checked }))}
                    />
                    <span>{t(labelKey)}</span>
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Advanced filter rules panel */}
      {showAdvancedFilters ? (
        <RiskAdvancedFilters
          filterCombinator={filterCombinator}
          setFilterCombinator={setFilterCombinator}
          filterRules={filterRules}
          statusOptions={statusOptions}
          safeAssets={safeAssets}
          ownerOptions={ownerOptions}
          addFilterRule={addFilterRule}
          clearRules={clearRules}
          updateRule={updateRule}
          removeRule={removeRule}
        />
      ) : null}

      {/* Count */}
      <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        {t('riskRegister.filterBar.showing')}{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {sortedRisks.length}
        </span>{' '}
        {t('riskRegister.filterBar.of')}{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-200">{safeRisks.length}</span>{' '}
        {t('riskRegister.filterBar.risksWord')}
        {loading ? <span className="ms-2">{t('riskRegister.filterBar.loading')}</span> : null}
      </div>

      {/* Pagination */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.filterBar.pageSize')}
          </label>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <div className="text-sm text-slate-600 dark:text-slate-300">
            {t('riskRegister.filterBar.page')} {safePage} / {totalPages}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage(1)}
            disabled={safePage <= 1}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {t('riskRegister.filterBar.first')}
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {t('riskRegister.filterBar.prev')}
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {t('riskRegister.filterBar.next')}
          </button>
          <button
            type="button"
            onClick={() => setPage(totalPages)}
            disabled={safePage >= totalPages}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {t('riskRegister.filterBar.last')}
          </button>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedCount ? (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-semibold">{selectedCount}</span> {t('bulk.selected')}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportCsv(selectedRisks)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('riskRegister.filterBar.exportSelected')}
            </button>

            <select
              defaultValue=""
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                bulkSetStatus(v);
                e.target.value = '';
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">{t('riskRegister.filterBar.setStatusPlaceholder')}</option>
              <option value="Open">{t('riskRegister.bulkStatuses.open')}</option>
              <option value="In Progress">{t('riskRegister.bulkStatuses.inProgress')}</option>
              <option value="Assessed">{t('riskRegister.bulkStatuses.assessed')}</option>
              <option value="Treated">{t('riskRegister.bulkStatuses.treated')}</option>
              <option value="Closed">{t('riskRegister.bulkStatuses.closed')}</option>
              <option value="Draft">{t('riskRegister.bulkStatuses.draft')}</option>
              <option value="Accepted">{t('riskRegister.bulkStatuses.accepted')}</option>
            </select>

            <select
              defaultValue=""
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                bulkChangeOwner(v);
                e.target.value = '';
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">{t('riskRegister.filterBar.setOwnerPlaceholder')}</option>
              {ownerOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.full_name || o.username}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={bulkDelete}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"
            >
              {t('bulk.delete')}
            </button>

            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('bulk.clearSelection')}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
