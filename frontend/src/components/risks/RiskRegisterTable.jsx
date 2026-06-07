import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { bandForScore, getRiskBadgeClass, RISK_LEVELS } from '../../utils/riskConstants';
import { useUI } from '../../context/useUI';
import RiskTimelineStepper from './RiskTimelineStepper';

/**
 * Paginated risk register table used inside RiskContent.
 * Supports column visibility, row selection, and keyboard navigation.
 */
export default function RiskRegisterTable({
  pagedRisks,
  visibleColumns,
  selectedIds,
  selectedRiskId,
  allOnPageSelected,
  someOnPageSelected,
  toggleSelectAllOnPage,
  toggleSelectOne,
  setSelectedRiskId,
}) {
  const { t } = useUI();
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-start">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
              <th className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  ref={(el) => {
                    if (!el) return;
                    el.indeterminate = !allOnPageSelected && someOnPageSelected;
                  }}
                  onChange={toggleSelectAllOnPage}
                  aria-label={t('riskRegister.table.selectAllOnPage')}
                />
              </th>

              {visibleColumns.risk ? (
                <th className="px-4 py-3">{t('riskRegister.table.risk')}</th>
              ) : null}
              {visibleColumns.title ? (
                <th className="px-4 py-3">{t('riskRegister.table.title')}</th>
              ) : null}
              {visibleColumns.asset ? (
                <th className="px-4 py-3">{t('riskRegister.table.asset')}</th>
              ) : null}
              {visibleColumns.inherent ? (
                <th className="px-4 py-3">{t('riskRegister.table.inherent')}</th>
              ) : null}
              {visibleColumns.residual ? (
                <th className="px-4 py-3">{t('riskRegister.table.residual')}</th>
              ) : null}
              {visibleColumns.status ? (
                <th className="px-4 py-3">{t('riskRegister.table.status')}</th>
              ) : null}
              {visibleColumns.owner ? (
                <th className="px-4 py-3">{t('riskRegister.table.owner')}</th>
              ) : null}
              {visibleColumns.due ? (
                <th className="px-4 py-3">{t('riskRegister.table.due')}</th>
              ) : null}
            </tr>
          </thead>

          <tbody>
            {!pagedRisks.length ? (
              <tr>
                <td
                  colSpan={1 + Object.values(visibleColumns).filter(Boolean).length}
                  className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  {t('riskRegister.table.noRisksMatch')}
                </td>
              </tr>
            ) : (
              pagedRisks.map((r) => {
                const inherentBand = bandForScore(r.inherentScore || 0);
                const residualBand = bandForScore(r.residualScore || 0);
                const isSelected = selectedRiskId && String(selectedRiskId) === String(r.id);
                const dueOverdue = r.dueDate ? new Date(r.dueDate) < new Date() : false;

                return (
                  <tr
                    key={r.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedRiskId(r.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedRiskId(r.id)}
                    className={
                      'border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/40 ' +
                      (isSelected ? 'bg-sky-50 dark:bg-sky-950/30' : '')
                    }
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(String(r.id))}
                        onChange={() => toggleSelectOne(r.id)}
                        aria-label={t('riskRegister.table.selectRow').replace(
                          '{id}',
                          r.riskId || r.id
                        )}
                      />
                    </td>

                    {visibleColumns.risk ? (
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="font-mono text-xs text-sky-700 dark:text-sky-300">
                            {r.riskId || r.id}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {r.treatmentStrategy || '—'}
                          </span>
                        </div>
                      </td>
                    ) : null}

                    {visibleColumns.title ? (
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {r.title || '—'}
                      </td>
                    ) : null}

                    {visibleColumns.asset ? <td className="px-4 py-3">{r.asset || '—'}</td> : null}

                    {visibleColumns.inherent ? (
                      <td className="px-4 py-3">
                        <span className={getRiskBadgeClass(inherentBand.level)}>
                          {inherentBand.level}
                          {inherentBand.level !== RISK_LEVELS.NOT_ASSESSED &&
                            ` (${Number(r.inherentScore || 0)})`}
                        </span>
                      </td>
                    ) : null}

                    {visibleColumns.residual ? (
                      <td className="px-4 py-3">
                        <span className={getRiskBadgeClass(residualBand.level)}>
                          {residualBand.level}
                          {residualBand.level !== RISK_LEVELS.NOT_ASSESSED &&
                            ` (${Number(r.residualScore || 0)})`}
                        </span>
                      </td>
                    ) : null}

                    {visibleColumns.status ? (
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <RiskTimelineStepper status={r.status} compact />
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {r.status || '—'}
                          </span>
                        </div>
                      </td>
                    ) : null}

                    {visibleColumns.owner ? (
                      <td className="px-4 py-3">{r.riskOwner || '—'}</td>
                    ) : null}

                    {visibleColumns.due ? (
                      <td className="px-4 py-3">
                        {r.dueDate ? (
                          <span
                            className={`inline-flex items-center gap-1 ${dueOverdue ? 'font-bold text-red-600 dark:text-red-400' : ''}`}
                          >
                            {r.dueDate}
                            {dueOverdue && <AlertTriangle className="h-3.5 w-3.5" />}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
