import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { getRiskBadgeClass, RISK_LEVELS } from '../../utils/riskConstants';
import { useUI } from '../../context/useUI';

/**
 * RiskTable – Professional data grid for CRMS Risk Register (NFCRM)
 * -----------------------------------------------------------------
 * Displays: Assets, Threats, Vulnerabilities, Risk Score (with NCA level badge),
 * Owner, Due date, Status (Draft → Assessed → Treated → Closed).
 * Enterprise SaaS style with distinct level badges (Green / Yellow / Red).
 */
function RiskTable({ risks = [], onStatusChange }) {
  const { t } = useUI();
  const getLevelFromScore = (score) => {
    const s = Number(score);
    if (!s || s <= 0) return RISK_LEVELS.NOT_ASSESSED;
    if (s >= 20) return RISK_LEVELS.CATASTROPHIC;
    if (s >= 15) return RISK_LEVELS.HIGH;
    if (s >= 9) return RISK_LEVELS.MODERATE;
    if (s >= 4) return RISK_LEVELS.LOW;
    return RISK_LEVELS.VERY_LOW;
  };

  const isOverdue = (dueDate) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date() && dueDate !== '';
  };

  if (!risks.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-700/50 dark:bg-slate-900/50 dark:text-slate-400">
        {t('risks.noRisks')}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/50 dark:bg-slate-900/50">
      <div className="overflow-x-auto">
        <table
          className="w-full min-w-[800px] border-collapse text-right"
          role="grid"
          aria-label={t('risks.title')}
        >
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700/50 dark:bg-slate-800/50">
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.id')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.asset')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.threat')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.vulnerability')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.assessment')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.owner')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.dueDate')}
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {t('risks.status')}
              </th>
            </tr>
          </thead>
          <tbody>
            {risks.map((r) => {
              const level = getLevelFromScore(r.score);
              const overdue = isOverdue(r.dueDate);
              return (
                <tr
                  key={r.id}
                  className="border-b border-slate-200 transition-colors hover:bg-slate-50 dark:border-slate-700/30 dark:hover:bg-slate-800/30"
                >
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">
                      {r.id}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {r.asset}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.threat}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {r.vulnerability ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={getRiskBadgeClass(level)}>
                      {level}
                      {level !== RISK_LEVELS.NOT_ASSESSED && ` (${r.score})`}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.owner ?? '—'}</td>
                  <td className="px-4 py-3">
                    {r.dueDate ? (
                      <span
                        className={`inline-flex items-center gap-1 ${overdue ? 'font-bold text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        {r.dueDate}
                        {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {onStatusChange ? (
                      <select
                        value={r.status}
                        onChange={(e) => onStatusChange(r.id, e.target.value)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                        aria-label={`تغيير حالة ${r.id}`}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Assessed">Assessed</option>
                        <option value="Treated">Treated</option>
                        <option value="Closed">Closed</option>
                      </select>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-300">{r.status}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RiskTable;
