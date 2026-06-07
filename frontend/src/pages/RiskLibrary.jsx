/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, AlertTriangle, Shield, RefreshCw, Download, X } from 'lucide-react';
import { PageCard } from '../components/ui';
import { libraryAPI } from '../services/api';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ui/ToastContainer';
import { useUI } from '../context/useUI';
import RiskLibraryTable, { TAXONOMY_COLORS } from './risk-library/RiskLibraryTable';

// ── Export visible rows to CSV ────────────────────────────────────────────────
function exportToCSV(rows) {
  const headers = ['Risk Taxonomy', 'Tactical Risk', 'Vulnerability', 'Risk Scenario'];
  const escape = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escape).join(','),
    ...rows.map(({ item }) =>
      [item.risk_taxonomy, item.tactical_risk, item.vulnerability, item.risk_scenario]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'risk_library.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ── Auto-score from taxonomy ──────────────────────────────────────────────────
const TAXONOMY_SCORES = [
  { key: 'cyber', scores: { likelihood: 4, impact: 4 } },
  { key: 'data', scores: { likelihood: 3, impact: 5 } },
  { key: 'access', scores: { likelihood: 3, impact: 4 } },
  { key: 'network', scores: { likelihood: 4, impact: 3 } },
  { key: 'application', scores: { likelihood: 3, impact: 4 } },
  { key: 'physical', scores: { likelihood: 2, impact: 3 } },
  { key: 'business', scores: { likelihood: 2, impact: 5 } },
  { key: 'compliance', scores: { likelihood: 3, impact: 4 } },
  { key: 'third', scores: { likelihood: 3, impact: 4 } },
  { key: 'cloud', scores: { likelihood: 4, impact: 4 } },
];

function getAutoScores(entry) {
  const taxonomy = (entry.risk_taxonomy || '').toLowerCase();
  for (const { key, scores } of TAXONOMY_SCORES) {
    if (taxonomy.includes(key)) return scores;
  }
  return { likelihood: 3, impact: 3 };
}

// ─────────────────────────────────────────────────────────────────────────────

export default function RiskLibrary() {
  const { toasts, toast } = useToast();
  const { t } = useUI();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTaxonomy, setSelectedTaxonomy] = useState('All');
  const [selectedTactical, setSelectedTactical] = useState('All');
  const [collapsedGroups, setCollapsedGroups] = useState(new Set());

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await libraryAPI.getLibraryItems();
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Failed to fetch risk library:', err);
      setError('Failed to load risk library data.');
      toast.error('Failed to load risk library data.');
    } finally {
      setLoading(false);
    }
  };

  // Ordered unique taxonomies (preserves backend order)
  const taxonomies = useMemo(() => {
    const seen = new Set();
    return items.reduce((acc, i) => {
      if (i.risk_taxonomy && !seen.has(i.risk_taxonomy)) {
        seen.add(i.risk_taxonomy);
        acc.push(i.risk_taxonomy);
      }
      return acc;
    }, []);
  }, [items]);

  // Taxonomy → colour theme
  const taxonomyColorMap = useMemo(() => {
    const m = new Map();
    taxonomies.forEach((tx, i) => m.set(tx, TAXONOMY_COLORS[i % TAXONOMY_COLORS.length]));
    return m;
  }, [taxonomies]);

  // Tactical risk options (scoped to selected taxonomy)
  const tacticalRisks = useMemo(() => {
    const source =
      selectedTaxonomy === 'All'
        ? items
        : items.filter((i) => i.risk_taxonomy === selectedTaxonomy);
    const seen = new Set();
    return source.reduce((acc, i) => {
      if (i.tactical_risk && !seen.has(i.tactical_risk)) {
        seen.add(i.tactical_risk);
        acc.push(i.tactical_risk);
      }
      return acc;
    }, []);
  }, [items, selectedTaxonomy]);

  const activeFilterCount = [
    searchTerm,
    selectedTaxonomy !== 'All' && selectedTaxonomy,
    selectedTactical !== 'All' && selectedTactical,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTaxonomy('All');
    setSelectedTactical('All');
  };

  // Filtered items
  const filteredItems = useMemo(() => {
    const s = searchTerm.toLowerCase();
    return items.filter((item) => {
      if (selectedTaxonomy !== 'All' && item.risk_taxonomy !== selectedTaxonomy) return false;
      if (selectedTactical !== 'All' && item.tactical_risk !== selectedTactical) return false;
      if (
        s &&
        ![item.risk_taxonomy, item.tactical_risk, item.vulnerability, item.risk_scenario].some(
          (v) => (v || '').toLowerCase().includes(s)
        )
      )
        return false;
      return true;
    });
  }, [items, searchTerm, selectedTaxonomy, selectedTactical]);

  // Build grouped row list with rowSpan metadata
  const groupedRows = useMemo(() => {
    const rows = [];
    const byTaxonomy = new Map();
    filteredItems.forEach((item) => {
      const k = item.risk_taxonomy || '';
      if (!byTaxonomy.has(k)) byTaxonomy.set(k, []);
      byTaxonomy.get(k).push(item);
    });

    byTaxonomy.forEach((taxItems, taxonomy) => {
      const collapsed = collapsedGroups.has(taxonomy);
      const byTactical = new Map();
      taxItems.forEach((item) => {
        const k = item.tactical_risk || '';
        if (!byTactical.has(k)) byTactical.set(k, []);
        byTactical.get(k).push(item);
      });
      let firstTactical = true;
      byTactical.forEach((tacItems) => {
        tacItems.forEach((item, idx) => {
          const isFirstInTaxonomy = firstTactical && idx === 0;
          const isFirstInTactical = idx === 0;
          rows.push({
            item,
            taxonomy,
            collapsed,
            showTaxonomy: isFirstInTaxonomy,
            taxonomySpan: isFirstInTaxonomy ? (collapsed ? 1 : taxItems.length) : 0,
            showTactical: isFirstInTactical,
            tacticalSpan: isFirstInTactical ? tacItems.length : 0,
            totalInTaxonomy: taxItems.length,
          });
        });
        firstTactical = false;
      });
    });
    return rows;
  }, [filteredItems, collapsedGroups]);

  // Only show the first row per collapsed group
  const visibleRows = useMemo(
    () => groupedRows.filter((r) => !r.collapsed || r.showTaxonomy),
    [groupedRows]
  );

  const toggleGroup = (taxonomy) =>
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      next.has(taxonomy) ? next.delete(taxonomy) : next.add(taxonomy);
      return next;
    });

  const allCollapsed = collapsedGroups.size >= taxonomies.length && taxonomies.length > 0;

  const handleToggleAll = () => setCollapsedGroups(allCollapsed ? new Set() : new Set(taxonomies));

  const handleQuickAssess = (entry) => {
    const scores = getAutoScores(entry);
    const description = [
      entry.vulnerability ? `Vulnerability: ${entry.vulnerability}` : '',
      entry.risk_scenario ? `Risk Scenario: ${entry.risk_scenario}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    navigate('/risks/register', {
      state: {
        prefill: {
          fromLibrary: true,
          libraryId: entry.id,
          risk_title: entry.tactical_risk || '',
          risk_taxonomy: entry.risk_taxonomy || '',
          tactical_risk: entry.tactical_risk || '',
          tacticalRisk: entry.tactical_risk || '',
          vulnerability: entry.vulnerability || '',
          risk_scenario: entry.risk_scenario || '',
          description,
          library_source: String(entry.id),
          libraryReference: String(entry.id),
          likelihood: scores.likelihood,
          impact: scores.impact,
        },
      },
    });
  };

  // Stats
  const stats = useMemo(
    () => ({
      total: items.length,
      taxonomyCount: new Set(items.map((i) => i.risk_taxonomy).filter(Boolean)).size,
      tacticalCount: new Set(items.map((i) => i.tactical_risk).filter(Boolean)).size,
    }),
    [items]
  );

  const taxonomyStats = useMemo(() => {
    const m = new Map();
    items.forEach((i) => {
      if (i.risk_taxonomy) m.set(i.risk_taxonomy, (m.get(i.risk_taxonomy) || 0) + 1);
    });
    return m;
  }, [items]);

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} />

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Risk Library</h1>
          <p className="mt-1 text-sm text-slate-500">
            {stats.total} risks · {stats.taxonomyCount} taxonomies · {stats.tacticalCount} tactical
            categories
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportToCSV(groupedRows)}
            disabled={loading || groupedRows.length === 0}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 text-sm transition-colors disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={fetchItems}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: 'Total Risks',
            value: stats.total,
            icon: BookOpen,
            iconBg: 'bg-blue-100',
            iconColor: 'text-blue-600',
          },
          {
            label: 'Risk Taxonomies',
            value: stats.taxonomyCount,
            icon: Shield,
            iconBg: 'bg-violet-100',
            iconColor: 'text-violet-600',
          },
          {
            label: 'Tactical Risks',
            value: stats.tacticalCount,
            icon: AlertTriangle,
            iconBg: 'bg-orange-100',
            iconColor: 'text-orange-600',
          },
        ].map(({ label, value, icon: Icon, iconBg, iconColor }) => (
          <PageCard key={label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="text-2xl font-bold text-slate-900">{value}</p>
              </div>
              <div className={`flex items-center justify-center h-10 w-10 rounded-full ${iconBg}`}>
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
            </div>
          </PageCard>
        ))}
      </div>

      {/* ── Taxonomy quick-filter chips ── */}
      <div className="flex flex-wrap gap-2">
        {taxonomies.map((tx) => {
          const color = taxonomyColorMap.get(tx);
          const count = taxonomyStats.get(tx) || 0;
          const active = selectedTaxonomy === tx;
          return (
            <button
              key={tx}
              onClick={() => {
                setSelectedTaxonomy(active ? 'All' : tx);
                setSelectedTactical('All');
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                active
                  ? `${color.bg} ${color.text} ${color.border} shadow-sm`
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <span className={`h-2 w-2 rounded-full flex-shrink-0 ${color.dot}`} />
              {tx}
              <span
                className={`px-1.5 py-0.5 rounded-full font-semibold ${active ? color.badge : 'bg-slate-100 text-slate-400'}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Search & filters ── */}
      <PageCard>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search across all columns..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-8 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={selectedTaxonomy}
            onChange={(e) => {
              setSelectedTaxonomy(e.target.value);
              setSelectedTactical('All');
            }}
            className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
          >
            <option value="All">All Taxonomies</option>
            {taxonomies.map((tx) => (
              <option key={tx} value={tx}>
                {tx}
              </option>
            ))}
          </select>

          <select
            value={selectedTactical}
            onChange={(e) => setSelectedTactical(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
          >
            <option value="All">All Tactical Risks</option>
            {tacticalRisks.map((tx) => (
              <option key={tx} value={tx}>
                {tx}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              Clear&nbsp;({activeFilterCount})
            </button>
          )}
        </div>
      </PageCard>

      {/* ── Main table ── */}
      <RiskLibraryTable
        loading={loading}
        error={error}
        visibleRows={visibleRows}
        filteredItems={filteredItems}
        items={items}
        activeFilterCount={activeFilterCount}
        searchTerm={searchTerm}
        taxonomyColorMap={taxonomyColorMap}
        collapsedGroups={collapsedGroups}
        taxonomies={taxonomies}
        toggleGroup={toggleGroup}
        onToggleAll={handleToggleAll}
        clearFilters={clearFilters}
        fetchItems={fetchItems}
        onAssess={handleQuickAssess}
        t={t}
      />
    </div>
  );
}
