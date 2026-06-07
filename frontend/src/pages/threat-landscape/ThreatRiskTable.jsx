// Risk table panel for ThreatLandscapeVisualization
import { Minus, ChevronRight, X } from 'lucide-react';
import { PageCard } from '../../components/ui/PageCard';
import { StatusBadge, ScoreBadge, PALETTE } from './ThreatLandscapeWidgets';

export function ThreatRiskTable({
  filteredRisks,
  selectedTaxonomy,
  totalRisks,
  byTaxonomy,
  onClearFilter,
  onSelectTaxonomy,
  t,
}) {
  return (
    <PageCard
      title={t('threatLandscape.table.title')}
      subtitle={
        selectedTaxonomy
          ? `${t('threatLandscape.table.showingTaxonomy')} ${selectedTaxonomy} (${filteredRisks.length} ${t('threatLandscape.table.risks')})`
          : `${t('threatLandscape.table.allTaxonomies')} (${totalRisks} ${t('threatLandscape.table.risks')})`
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          {/* All pill */}
          <button
            onClick={onClearFilter}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
              !selectedTaxonomy
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30'
                : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {t('threatLandscape.table.all')} ({totalRisks})
          </button>

          {/* Taxonomy filter pills */}
          {byTaxonomy.map((tax, i) => (
            <button
              key={tax.taxonomy}
              onClick={() => onSelectTaxonomy(tax.taxonomy)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                selectedTaxonomy === tax.taxonomy
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30'
                  : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
              />
              {tax.short_name} ({tax.count})
            </button>
          ))}
        </div>
      }
    >
      {/* Active filter banner */}
      {selectedTaxonomy && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-700/50 px-4 py-2 text-sm text-indigo-700 dark:text-indigo-300">
          <ChevronRight size={14} className="shrink-0" />
          <span className="flex-1">
            {t('threatLandscape.table.filterBanner')} <strong>{selectedTaxonomy}</strong>
          </span>
          <button
            onClick={onClearFilter}
            className="rounded-lg p-1 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('threatLandscape.table.code')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('threatLandscape.table.riskName')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('threatLandscape.table.taxonomy')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('threatLandscape.table.inherent')}
              </th>
              <th className="text-center pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('threatLandscape.table.residual')}
              </th>
              <th className="text-right pb-3 pe-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('threatLandscape.table.owner')}
              </th>
              <th className="text-center pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('threatLandscape.table.status')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredRisks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-slate-500">
                  <Minus className="mx-auto mb-2 h-6 w-6 opacity-30" />
                  <p className="text-sm">{t('threatLandscape.table.noRisks')}</p>
                </td>
              </tr>
            ) : (
              filteredRisks.map((r) => (
                <tr
                  key={r.id}
                  className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-3.5 pe-4 font-mono text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    {r.risk_unique_id || '—'}
                  </td>
                  <td className="py-3.5 pe-4 font-medium text-slate-800 dark:text-slate-200 max-w-[220px]">
                    <span className="line-clamp-2 leading-snug">{r.risk_title}</span>
                  </td>
                  <td className="py-3.5 pe-4 max-w-[160px]">
                    <span className="inline-block line-clamp-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {r.risk_taxonomy || '—'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <ScoreBadge score={r.inherent_score} t={t} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <ScoreBadge score={r.residual_score} t={t} />
                  </td>
                  <td className="py-3.5 pe-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {r.owner_name || '—'}
                  </td>
                  <td className="py-3.5 text-center">
                    <StatusBadge status={r.implementation_status} />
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
