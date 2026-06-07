import React from 'react';
import { useUI } from '../../context/useUI';

/**
 * Error banners + analytics summary cards (Top Status / Top Owners / Risk Levels)
 * and KPI strip (Total / Overdue / High Inherent / High Residual).
 */
export default function RiskAnalyticsCards({
  appError,
  error,
  importParseError,
  analytics,
  computedKpis,
  applyAnalyticsFilter,
}) {
  const { t } = useUI();

  return (
    <>
      {appError ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-red-700">{appError}</div>
      ) : null}

      {error ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-red-700">{error}</div>
      ) : null}

      {importParseError ? (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-amber-900">
          {importParseError}
        </div>
      ) : null}

      {/* Analytics: by status / by owner / by level */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.analytics.topStatus')}
          </div>

          <div className="mt-2 space-y-2">
            {analytics.byStatus.length ? (
              analytics.byStatus.map((x) => (
                <button
                  key={x.label}
                  type="button"
                  onClick={() => applyAnalyticsFilter({ type: 'status', value: x.label })}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="truncate">{x.label}</span>
                  <span className="font-semibold">{x.count}</span>
                </button>
              ))
            ) : (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {t('riskRegister.analytics.noData')}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.analytics.topOwners')}
          </div>

          <div className="mt-2 space-y-2">
            {analytics.byOwner.length ? (
              analytics.byOwner.map((x) => (
                <button
                  key={x.label}
                  type="button"
                  onClick={() => applyAnalyticsFilter({ type: 'owner', value: x.label })}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="truncate">{x.label}</span>
                  <span className="font-semibold">{x.count}</span>
                </button>
              ))
            ) : (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {t('riskRegister.analytics.noData')}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.analytics.riskLevels')}
          </div>

          <div className="mt-2 space-y-2">
            {analytics.byLevel.length ? (
              analytics.byLevel.map((x) => (
                <button
                  key={x.label}
                  type="button"
                  onClick={() => applyAnalyticsFilter({ type: 'level', value: x.label })}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="truncate">{x.label}</span>
                  <span className="font-semibold">{x.count}</span>
                </button>
              ))
            ) : (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {t('riskRegister.analytics.noData')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.kpi.total')}
          </div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
            {computedKpis.total}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.kpi.overdue')}
          </div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
            {computedKpis.overdue}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.kpi.highInherent')}
          </div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
            {computedKpis.highInherent}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.kpi.highResidual')}
          </div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
            {computedKpis.highResidual}
          </div>
        </div>
      </div>
    </>
  );
}
