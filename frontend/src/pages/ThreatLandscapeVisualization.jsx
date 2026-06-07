import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  RefreshCw,
  AlertTriangle,
  Target,
  Shield,
  TrendingDown,
  Loader2,
  X,
  Info,
} from 'lucide-react';
import { threatLandscapeAPI } from '../services/api';
import { useUI } from '../context/useUI';
import { KpiCard, PALETTE } from './threat-landscape/ThreatLandscapeWidgets';
import { ThreatPieChart, ThreatRadarChart } from './threat-landscape/ThreatLandscapeCharts';
import { ThreatRiskTable } from './threat-landscape/ThreatRiskTable';

export default function ThreatLandscapeVisualization() {
  const { t } = useUI();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTaxonomy, setSelectedTaxonomy] = useState(null);
  const [activePieIndex, setActivePieIndex] = useState(null);

  // ── Data loading ────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await threatLandscapeAPI.getDistribution();
      setData(result);
    } catch {
      setError(t('threatLandscape.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Derived data ────────────────────────────────────────────────────────
  const pieData = useMemo(() => {
    if (!data?.by_taxonomy) return [];
    return data.by_taxonomy.map((tax, i) => ({
      name: tax.short_name,
      full_name: tax.taxonomy,
      value: tax.count,
      avg_residual: tax.avg_residual_score,
      critical_count: tax.critical_count,
      color: PALETTE[i % PALETTE.length],
    }));
  }, [data]);

  const filteredRisks = useMemo(() => {
    if (!data?.all_risks) return [];
    if (!selectedTaxonomy) return data.all_risks;
    return data.all_risks.filter((r) => r.risk_taxonomy === selectedTaxonomy);
  }, [data, selectedTaxonomy]);

  // ── Event handlers ──────────────────────────────────────────────────────
  const handlePieClick = useCallback((entry, index) => {
    if (!entry) return;
    const tax = entry.full_name || entry.name;
    setSelectedTaxonomy((prev) => (prev === tax ? null : tax));
    setActivePieIndex((prev) => (prev === index ? null : index));
  }, []);

  const selectTaxonomy = useCallback((tax) => {
    setSelectedTaxonomy((prev) => (prev === tax ? null : tax));
    setActivePieIndex(null);
  }, []);

  const clearFilter = useCallback(() => {
    setSelectedTaxonomy(null);
    setActivePieIndex(null);
  }, []);

  // ── Initial loading spinner ─────────────────────────────────────────────
  if (!data && loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-slate-400 dark:text-slate-500">
        <Activity className="h-10 w-10 mb-4 opacity-30" />
        <Loader2 className="h-8 w-8 animate-spin mb-3" />
        <p className="text-sm">{t('threatLandscape.loading')}</p>
      </div>
    );
  }

  const {
    total_risks = 0,
    total_critical = 0,
    total_high = 0,
    hotspot_taxonomy,
    hotspot_short_name,
    hotspot_avg_residual = 0,
    executive_summary = '',
    by_taxonomy = [],
    radar_data = [],
  } = data || {};

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="h-6 w-6 text-indigo-500" />
            {t('threatLandscape.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('threatLandscape.subtitle')}
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          {t('threatLandscape.refresh')}
        </button>
      </div>

      {/* ── Error banner ───────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-5 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle size={16} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => setError('')}
            className="rounded-lg p-1 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── KPI Cards ──────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={t('threatLandscape.kpi.totalRisks')}
          value={total_risks}
          icon={Shield}
          variant="slate"
        />
        <KpiCard
          label={t('threatLandscape.kpi.criticalRisks')}
          value={total_critical}
          icon={AlertTriangle}
          variant="red"
        />
        <KpiCard
          label={t('threatLandscape.kpi.highRisks')}
          value={total_high}
          icon={TrendingDown}
          variant="orange"
        />
        <KpiCard
          label={t('threatLandscape.kpi.hotspot')}
          value={hotspot_short_name || '—'}
          icon={Target}
          variant="indigo"
          sub={
            hotspot_taxonomy
              ? `${t('threatLandscape.kpi.avgResidualSub')} ${hotspot_avg_residual} / 25`
              : undefined
          }
        />
      </div>

      {/* ── Charts Row ─────────────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ThreatPieChart
          pieData={pieData}
          activePieIndex={activePieIndex}
          onPieClick={handlePieClick}
          t={t}
        />
        <ThreatRadarChart radarData={radar_data} t={t} />
      </div>

      {/* ── Executive Summary ───────────────────────────────────────────── */}
      {executive_summary && (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50 via-slate-50 to-white dark:from-indigo-900/20 dark:via-slate-900/40 dark:to-slate-900/20 px-6 py-5 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-br from-indigo-400/10 via-sky-300/5 to-transparent" />
          <div className="relative flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/50 ring-1 ring-indigo-200 dark:ring-indigo-700/50">
              <Info className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-200 mb-1.5">
                {t('threatLandscape.executiveRecommendation')}
              </h3>
              <p className="text-sm leading-relaxed text-indigo-800/90 dark:text-indigo-300">
                {executive_summary}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Risk Table ─────────────────────────────────────────────────── */}
      <ThreatRiskTable
        filteredRisks={filteredRisks}
        selectedTaxonomy={selectedTaxonomy}
        totalRisks={total_risks}
        byTaxonomy={by_taxonomy}
        onClearFilter={clearFilter}
        onSelectTaxonomy={selectTaxonomy}
        t={t}
      />
    </div>
  );
}
