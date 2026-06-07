import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Camera,
  ChevronDown,
  Loader2,
  Plus,
  X,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Trash2,
  History,
  Shield,
  Minus,
} from 'lucide-react';
import { snapshotAPI } from '../services/api';
import { PageCard } from '../components/ui/PageCard';
import { useUI } from '../context/useUI';
import TakeSnapshotModal from './risk-maturity/TakeSnapshotModal';
import { KpiCard, Skeleton } from './risk-maturity/RiskMaturityShared';
import { ComparisonTableWithBadge } from './risk-maturity/ComparisonTable';

export default function RiskMaturityHistory() {
  const { t } = useUI();
  const [snapshots, setSnapshots] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [compareResult, setCompareResult] = useState(null);
  const [loadingSnapshots, setLoadingSnapshots] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');

  const changeConfig = useMemo(
    () => ({
      improved: {
        label: t('riskMaturity.change.improved'),
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-300 dark:border-emerald-700',
      },
      worsened: {
        label: t('riskMaturity.change.worsened'),
        bg: 'bg-red-100    dark:bg-red-900/30',
        text: 'text-red-700    dark:text-red-300',
        border: 'border-red-300    dark:border-red-700',
      },
      closed: {
        label: t('riskMaturity.change.closed'),
        bg: 'bg-slate-100  dark:bg-slate-700/50',
        text: 'text-slate-600  dark:text-slate-300',
        border: 'border-slate-300  dark:border-slate-600',
      },
      new_risks: {
        label: t('riskMaturity.change.newRisks'),
        bg: 'bg-sky-100    dark:bg-sky-900/30',
        text: 'text-sky-700    dark:text-sky-300',
        border: 'border-sky-300    dark:border-sky-700',
      },
      removed: {
        label: t('riskMaturity.change.removed'),
        bg: 'bg-amber-100  dark:bg-amber-900/30',
        text: 'text-amber-700  dark:text-amber-300',
        border: 'border-amber-300  dark:border-amber-700',
      },
      unchanged: {
        label: t('riskMaturity.change.unchanged'),
        bg: 'bg-slate-100  dark:bg-slate-700/30',
        text: 'text-slate-500  dark:text-slate-400',
        border: 'border-slate-200  dark:border-slate-600',
      },
    }),
    [t]
  );

  const loadSnapshots = useCallback(async () => {
    setLoadingSnapshots(true);
    setErrorMsg('');
    try {
      const data = await snapshotAPI.getAll();
      const list = Array.isArray(data) ? data : (data?.results ?? []);
      setSnapshots(list);
    } catch {
      setErrorMsg(t('riskMaturity.error.load'));
    } finally {
      setLoadingSnapshots(false);
    }
  }, [t]);

  useEffect(() => {
    loadSnapshots();
  }, [loadSnapshots]);

  const handleCompare = useCallback(async () => {
    if (!selectedId) return;
    setLoadingCompare(true);
    setErrorMsg('');
    setCompareResult(null);
    try {
      const result = await snapshotAPI.compare(selectedId);
      setCompareResult(result);
      setFilterType('all');
    } catch {
      setErrorMsg(t('riskMaturity.error.compare'));
    } finally {
      setLoadingCompare(false);
    }
  }, [selectedId, t]);

  const handleDelete = useCallback(
    async (id, e) => {
      e.stopPropagation();
      if (!window.confirm(t('riskMaturity.deleteConfirm'))) return;
      try {
        await snapshotAPI.delete(id);
        setSnapshots((prev) => prev.filter((s) => s.id !== id));
        if (String(selectedId) === String(id)) {
          setSelectedId('');
          setCompareResult(null);
        }
      } catch {
        setErrorMsg(t('riskMaturity.error.delete'));
      }
    },
    [selectedId, t]
  );

  const handleSnapshotCreated = useCallback((snapshot) => {
    setSnapshots((prev) => [snapshot, ...prev]);
    setSelectedId(String(snapshot.id));
  }, []);

  const visibleRisks = compareResult?.risks
    ? filterType === 'all'
      ? compareResult.risks
      : compareResult.risks.filter((r) => r.change_type === filterType)
    : [];

  const summary = compareResult?.summary ?? {};
  const snap = compareResult?.snapshot;

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('riskMaturity.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('riskMaturity.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadSnapshots}
            disabled={loadingSnapshots}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm"
          >
            <RefreshCw size={15} className={loadingSnapshots ? 'animate-spin' : ''} />
            {t('riskMaturity.refresh')}
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-sm font-medium transition-all shadow-sm shadow-indigo-200 dark:shadow-indigo-900/40"
          >
            <Camera size={15} />
            {t('riskMaturity.takeSnapshot')}
          </button>
        </div>
      </div>

      {/* ── Error Banner ─────────────────────────────────────────────── */}
      {errorMsg && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-5 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle size={16} className="shrink-0" />
          <span className="flex-1">{errorMsg}</span>
          <button
            onClick={() => setErrorMsg('')}
            className="rounded-lg p-1 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Snapshot Selector Card ───────────────────────────────────── */}
      <PageCard
        title={t('riskMaturity.historicalComparison')}
        subtitle={t('riskMaturity.historicalComparisonDesc')}
      >
        <div className="flex flex-wrap items-end gap-4">
          {/* Dropdown */}
          <div className="flex-1 min-w-[240px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
              {t('riskMaturity.selectVersion')}
            </label>
            {loadingSnapshots ? (
              <Skeleton className="h-11 w-full" />
            ) : (
              <div className="relative">
                <select
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    setCompareResult(null);
                  }}
                  className="w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-2.5 text-sm pe-9 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                >
                  <option value="">{t('riskMaturity.selectSnapshot')}</option>
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.version_label || s.period_name} — {s.snapshot_date} ({s.total_risks}{' '}
                      {t('riskMaturity.riskSuffix')})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute top-1/2 end-3 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
              </div>
            )}
          </div>

          {/* Compare button */}
          <button
            onClick={handleCompare}
            disabled={!selectedId || loadingCompare}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2.5 text-sm font-medium transition-all shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30"
          >
            {loadingCompare ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <TrendingUp size={16} />
            )}
            {loadingCompare ? t('riskMaturity.comparing') : t('riskMaturity.compare')}
          </button>

          {/* Snapshot metadata chips */}
          {snap && (
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
                {snap.snapshot_date}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-700 px-3 py-1.5 text-xs text-indigo-700 dark:text-indigo-300">
                <Shield size={12} />
                {snap.purpose_display}
              </span>
              {snap.created_by_name && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {snap.created_by_name}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Empty state */}
        {!loadingSnapshots && snapshots.length === 0 && (
          <div className="mt-6 flex flex-col items-center justify-center py-10 text-slate-400 dark:text-slate-500">
            <History className="mb-3 h-12 w-12 opacity-30" />
            <p className="text-sm font-medium">{t('riskMaturity.noSnapshots')}</p>
            <p className="text-xs mt-1">{t('riskMaturity.noSnapshotsHint')}</p>
          </div>
        )}
      </PageCard>

      {/* ── KPI Summary Cards + Comparison Table (after compare) ─────── */}
      {compareResult && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              label={t('riskMaturity.kpi.improved')}
              value={summary.improved}
              icon={TrendingDown}
              variant="emerald"
            />
            <KpiCard
              label={t('riskMaturity.kpi.worsened')}
              value={summary.worsened}
              icon={TrendingUp}
              variant="red"
            />
            <KpiCard
              label={t('riskMaturity.kpi.closed')}
              value={summary.closed}
              icon={CheckCircle}
              variant="slate"
            />
            <KpiCard
              label={t('riskMaturity.kpi.newRisks')}
              value={summary.new_risks}
              icon={Plus}
              variant="sky"
            />
            <KpiCard
              label={t('riskMaturity.kpi.removed')}
              value={summary.removed}
              icon={Minus}
              variant="amber"
            />
            <KpiCard
              label={t('riskMaturity.kpi.unchanged')}
              value={summary.unchanged}
              icon={Minus}
              variant="indigo"
            />
          </div>

          <ComparisonTableWithBadge
            compareResult={compareResult}
            snap={snap}
            summary={summary}
            visibleRisks={visibleRisks}
            filterType={filterType}
            setFilterType={setFilterType}
            changeConfig={changeConfig}
          />
        </>
      )}

      {/* ── Snapshot List (before comparing) ────────────────────────── */}
      {!compareResult && !loadingSnapshots && snapshots.length > 0 && (
        <PageCard
          title={t('riskMaturity.savedSnapshots')}
          subtitle={`${snapshots.length} ${t('riskMaturity.archivedVersions')}`}
        >
          <ul className="-mx-6 divide-y divide-slate-100 dark:divide-slate-800">
            {snapshots.map((s, i) => (
              <li
                key={s.id}
                className={`flex items-center justify-between px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${i === 0 ? 'rounded-t-none' : ''}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40">
                    <Camera className="h-5 w-5 text-indigo-500 dark:text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-sm text-slate-800 dark:text-slate-200">
                      {s.version_label || s.period_name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{s.snapshot_date}</span>
                      <span>·</span>
                      <span>
                        {s.total_risks} {t('riskMaturity.riskSuffix')}
                      </span>
                      <span>·</span>
                      <span>{s.purpose_display}</span>
                      {s.created_by_name && (
                        <>
                          <span>·</span>
                          <span>{s.created_by_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ms-4">
                  <button
                    onClick={() => setSelectedId(String(s.id))}
                    className="rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors"
                  >
                    {t('riskMaturity.select')}
                  </button>
                  <button
                    onClick={(e) => handleDelete(s.id, e)}
                    className="rounded-xl p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title={t('riskMaturity.deleteSnapshot')}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </PageCard>
      )}

      {/* ── Modal ────────────────────────────────────────────────────── */}
      {showModal && (
        <TakeSnapshotModal onClose={() => setShowModal(false)} onCreated={handleSnapshotCreated} />
      )}
    </div>
  );
}
