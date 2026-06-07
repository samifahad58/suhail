import { Minus } from 'lucide-react';
import { PageCard } from '../../components/ui/PageCard';
import { useUI } from '../../context/useUI';
import { Badge, ScoreArrow, ScorePair } from './RiskMaturityShared';

export default function ComparisonTable({
  compareResult,
  snap,
  summary,
  visibleRisks,
  filterType,
  setFilterType,
}) {
  const { t } = useUI();

  return (
    <PageCard
      title={t('riskMaturity.comparisonTable')}
      subtitle={`${snap?.version_label || snap?.period_name || ''} ${t('riskMaturity.vsCurrentStatus')}`}
      action={
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `${t('riskMaturity.all')} (${compareResult.risks.length})` },
            {
              key: 'improved',
              label: `${t('riskMaturity.kpi.improved')} (${summary.improved ?? 0})`,
            },
            {
              key: 'worsened',
              label: `${t('riskMaturity.kpi.worsened')} (${summary.worsened ?? 0})`,
            },
            {
              key: 'closed',
              label: `${t('riskMaturity.kpi.closed')} (${summary.closed ?? 0})`,
            },
            {
              key: 'new_risks',
              label: `${t('riskMaturity.kpi.newRisks')} (${summary.new_risks ?? 0})`,
            },
            {
              key: 'removed',
              label: `${t('riskMaturity.kpi.removed')} (${summary.removed ?? 0})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterType(tab.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                filterType === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30'
                  : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.code')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.riskName')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.classification')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.inherent')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.residual')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.delta')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.status')}
              </th>
              <th className="text-center pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.change')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleRisks.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500">
                  <Minus className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  <p className="text-sm">{t('riskMaturity.noResultsForFilter')}</p>
                </td>
              </tr>
            ) : (
              visibleRisks.map((r) => <ComparisonRow key={r.risk_unique_id} r={r} />)
            )}
          </tbody>
        </table>
      </div>
    </PageCard>
  );
}

function ComparisonRow({ r }) {
  // changeConfig is passed via Badge — we need it here from parent context.
  // Since Badge needs changeConfig, we import a version without it for the status cell only.
  return (
    <tr className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <td className="py-3.5 pe-4 font-mono text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
        {r.risk_unique_id}
      </td>
      <td className="py-3.5 pe-4 font-medium text-slate-800 dark:text-slate-200 max-w-[220px]">
        <span className="line-clamp-2 leading-snug">{r.risk_title}</span>
      </td>
      <td className="py-3.5 pe-4 max-w-[140px]">
        <span className="inline-block line-clamp-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-500 dark:text-slate-400">
          {r.risk_taxonomy || '—'}
        </span>
      </td>
      <td className="py-3.5 px-4 text-center">
        <ScorePair snap={r.snapshot_inherent} curr={r.current_inherent} />
      </td>
      <td className="py-3.5 px-4 text-center">
        <ScorePair snap={r.snapshot_residual} curr={r.current_residual} />
      </td>
      <td className="py-3.5 px-4 text-center">
        <ScoreArrow delta={r.score_delta} />
      </td>
      <td className="py-3.5 pe-4">
        {r.snapshot_status !== r.current_status &&
        r.snapshot_status != null &&
        r.current_status != null ? (
          <span className="inline-flex items-center gap-1 text-xs">
            <span className="line-through text-slate-400">{r.snapshot_status}</span>
            <span className="text-slate-400">→</span>
            <span className="text-slate-700 dark:text-slate-300 font-medium">
              {r.current_status}
            </span>
          </span>
        ) : (
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {r.current_status ?? r.snapshot_status ?? '—'}
          </span>
        )}
      </td>
      <td className="py-3.5 text-center">
        {/* changeConfig is injected via prop drilling from the parent */}
        <span data-change-type={r.change_type} className="change-badge-slot" />
      </td>
    </tr>
  );
}

/**
 * Full-featured row that also renders the Badge.
 * Used by RiskMaturityHistory to avoid prop-drilling changeConfig into ComparisonTable.
 */
export function ComparisonTableWithBadge({
  compareResult,
  snap,
  summary,
  visibleRisks,
  filterType,
  setFilterType,
  changeConfig,
}) {
  const { t } = useUI();

  return (
    <PageCard
      title={t('riskMaturity.comparisonTable')}
      subtitle={`${snap?.version_label || snap?.period_name || ''} ${t('riskMaturity.vsCurrentStatus')}`}
      action={
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `${t('riskMaturity.all')} (${compareResult.risks.length})` },
            {
              key: 'improved',
              label: `${t('riskMaturity.kpi.improved')} (${summary.improved ?? 0})`,
            },
            {
              key: 'worsened',
              label: `${t('riskMaturity.kpi.worsened')} (${summary.worsened ?? 0})`,
            },
            {
              key: 'closed',
              label: `${t('riskMaturity.kpi.closed')} (${summary.closed ?? 0})`,
            },
            {
              key: 'new_risks',
              label: `${t('riskMaturity.kpi.newRisks')} (${summary.new_risks ?? 0})`,
            },
            {
              key: 'removed',
              label: `${t('riskMaturity.kpi.removed')} (${summary.removed ?? 0})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterType(tab.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                filterType === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30'
                  : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.code')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.riskName')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.classification')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.inherent')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.residual')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('riskMaturity.table.delta')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.status')}
              </th>
              <th className="text-center pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskMaturity.table.change')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleRisks.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500">
                  <Minus className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  <p className="text-sm">{t('riskMaturity.noResultsForFilter')}</p>
                </td>
              </tr>
            ) : (
              visibleRisks.map((r) => (
                <tr
                  key={r.risk_unique_id}
                  className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-3.5 pe-4 font-mono text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    {r.risk_unique_id}
                  </td>
                  <td className="py-3.5 pe-4 font-medium text-slate-800 dark:text-slate-200 max-w-[220px]">
                    <span className="line-clamp-2 leading-snug">{r.risk_title}</span>
                  </td>
                  <td className="py-3.5 pe-4 max-w-[140px]">
                    <span className="inline-block line-clamp-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {r.risk_taxonomy || '—'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <ScorePair snap={r.snapshot_inherent} curr={r.current_inherent} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <ScorePair snap={r.snapshot_residual} curr={r.current_residual} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <ScoreArrow delta={r.score_delta} />
                  </td>
                  <td className="py-3.5 pe-4">
                    {r.snapshot_status !== r.current_status &&
                    r.snapshot_status != null &&
                    r.current_status != null ? (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <span className="line-through text-slate-400">{r.snapshot_status}</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {r.current_status}
                        </span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {r.current_status ?? r.snapshot_status ?? '—'}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 text-center">
                    <Badge type={r.change_type} changeConfig={changeConfig} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </PageCard>
  );
}
