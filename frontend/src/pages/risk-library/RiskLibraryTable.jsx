/* eslint-disable react-refresh/only-export-components */
import { RefreshCw, AlertTriangle, BookOpen, ChevronRight, ChevronDown, Zap } from 'lucide-react';
import { PageCard } from '../../components/ui';

export const TAXONOMY_COLORS = [
  {
    bg: 'bg-blue-50',
    text: 'text-blue-900',
    border: 'border-blue-300',
    badge: 'bg-blue-100 text-blue-700',
    dot: 'bg-blue-500',
  },
  {
    bg: 'bg-violet-50',
    text: 'text-violet-900',
    border: 'border-violet-300',
    badge: 'bg-violet-100 text-violet-700',
    dot: 'bg-violet-500',
  },
  {
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    badge: 'bg-amber-100 text-amber-700',
    dot: 'bg-amber-500',
  },
  {
    bg: 'bg-emerald-50',
    text: 'text-emerald-900',
    border: 'border-emerald-300',
    badge: 'bg-emerald-100 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  {
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    badge: 'bg-rose-100 text-rose-700',
    dot: 'bg-rose-500',
  },
  {
    bg: 'bg-cyan-50',
    text: 'text-cyan-900',
    border: 'border-cyan-300',
    badge: 'bg-cyan-100 text-cyan-700',
    dot: 'bg-cyan-500',
  },
];

export function Highlight({ text, term }) {
  if (!term || !text) return <>{text || <span className="text-slate-300">—</span>}</>;
  const lower = text.toLowerCase();
  const lowerTerm = term.toLowerCase();
  const parts = [];
  let cursor = 0;
  let idx = lower.indexOf(lowerTerm, cursor);
  while (idx !== -1) {
    if (idx > cursor) parts.push(<span key={cursor}>{text.slice(cursor, idx)}</span>);
    parts.push(
      <mark key={idx} className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">
        {text.slice(idx, idx + term.length)}
      </mark>
    );
    cursor = idx + term.length;
    idx = lower.indexOf(lowerTerm, cursor);
  }
  if (cursor < text.length) parts.push(<span key={cursor}>{text.slice(cursor)}</span>);
  return <>{parts}</>;
}

export default function RiskLibraryTable({
  loading,
  error,
  visibleRows,
  filteredItems,
  items,
  activeFilterCount,
  searchTerm,
  taxonomyColorMap,
  collapsedGroups,
  taxonomies,
  toggleGroup,
  onToggleAll,
  clearFilters,
  fetchItems,
  onAssess,
  t,
}) {
  const allCollapsed = collapsedGroups.size >= taxonomies.length && taxonomies.length > 0;

  return (
    <PageCard>
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-500 mr-3" />
          <span className="text-slate-500">Loading risk library…</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
          <p className="text-slate-600 font-medium">{error}</p>
          <button
            onClick={fetchItems}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Try Again
          </button>
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="flex items-center justify-center h-12 w-12 rounded-full bg-slate-100">
            <BookOpen className="h-6 w-6 text-slate-400" />
          </div>
          <p className="text-slate-500">No risks match your filters</p>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="text-sm text-blue-600 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-800 text-white text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold border-r border-slate-600 w-44">
                    Risk Taxonomy
                  </th>
                  <th className="px-4 py-3 text-left font-semibold border-r border-slate-600 w-52">
                    Tactical Risk
                  </th>
                  <th className="px-4 py-3 text-left font-semibold border-r border-slate-600">
                    Vulnerability
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">Risk Scenario</th>
                  <th className="px-4 py-3 text-center font-semibold w-28">
                    {t('library.assess') || 'Assess'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map(
                  (
                    {
                      item,
                      taxonomy,
                      collapsed,
                      showTaxonomy,
                      taxonomySpan,
                      showTactical,
                      tacticalSpan,
                      totalInTaxonomy,
                    },
                    index
                  ) => {
                    const color = taxonomyColorMap.get(taxonomy) || TAXONOMY_COLORS[0];
                    return (
                      <tr
                        key={`${item.id}-${index}`}
                        className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors align-top"
                      >
                        {showTaxonomy && (
                          <td
                            rowSpan={taxonomySpan}
                            className={`px-3 py-3 border-r border-slate-200 ${color.bg} align-middle`}
                            style={{ verticalAlign: 'middle' }}
                          >
                            <button
                              onClick={() => toggleGroup(taxonomy)}
                              className="flex items-start gap-1.5 w-full text-left group"
                              title={collapsed ? 'Expand group' : 'Collapse group'}
                            >
                              <span
                                className={`mt-0.5 flex-shrink-0 p-0.5 rounded transition-colors group-hover:bg-white/60 ${color.text}`}
                              >
                                {collapsed ? (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <div>
                                <p className={`font-semibold text-xs leading-snug ${color.text}`}>
                                  {item.risk_taxonomy}
                                </p>
                                <span
                                  className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${color.badge}`}
                                >
                                  {totalInTaxonomy} risk{totalInTaxonomy !== 1 ? 's' : ''}
                                </span>
                              </div>
                            </button>
                          </td>
                        )}

                        {collapsed ? (
                          <>
                            <td
                              colSpan={3}
                              className={`px-4 py-2.5 text-xs italic ${color.text} opacity-50 cursor-pointer`}
                              onClick={() => toggleGroup(taxonomy)}
                            >
                              Click to expand {totalInTaxonomy} risks…
                            </td>
                            <td className="px-4 py-2.5" />
                          </>
                        ) : (
                          <>
                            {showTactical && (
                              <td
                                rowSpan={tacticalSpan}
                                className="px-4 py-3 font-medium text-slate-700 bg-slate-50/80 border-r border-slate-200 align-middle text-xs leading-snug"
                                style={{ verticalAlign: 'middle' }}
                              >
                                <Highlight text={item.tactical_risk} term={searchTerm} />
                              </td>
                            )}

                            <td className="px-4 py-3 text-slate-600 border-r border-slate-200 leading-relaxed text-xs">
                              {item.vulnerability ? (
                                <Highlight text={item.vulnerability} term={searchTerm} />
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-slate-600 leading-relaxed text-xs">
                              {item.risk_scenario ? (
                                <Highlight text={item.risk_scenario} term={searchTerm} />
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => onAssess(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors"
                                title={t('library.quickAssess') || 'Quick Assess'}
                              >
                                <Zap className="w-3 h-3" />
                                {t('library.quickAssess') || 'Assess'}
                              </button>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
            <p className="text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-700">{filteredItems.length}</span>{' '}
              of <span className="font-semibold text-slate-700">{items.length}</span> risks
              {activeFilterCount > 0 && (
                <span className="ml-2 text-blue-600">
                  · {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} active
                </span>
              )}
            </p>
            <button
              onClick={onToggleAll}
              className="text-xs text-slate-400 hover:text-slate-700 transition-colors"
            >
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </button>
          </div>
        </>
      )}
    </PageCard>
  );
}
