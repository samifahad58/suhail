/* eslint-disable react-refresh/only-export-components */
// Shared constants, helpers, and small UI widgets for ThreatLandscapeVisualization

// ── Taxonomy colour palette ───────────────────────────────────────────────────
export const PALETTE = [
  '#3b82f6', // blue   – Infrastructure
  '#8b5cf6', // violet – Business Apps
  '#f59e0b', // amber  – Human Factor
  '#10b981', // emerald– Third-Party
  '#ef4444', // red    – Data Security
  '#06b6d4', // cyan
  '#f97316', // orange
];

export const STATUS_CLS = {
  Open: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  'In Progress': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  Closed: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  Accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  Draft: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  Assessed: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  Treated: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
};

// ── Score helpers ─────────────────────────────────────────────────────────────
export function scoreLevel(s, t) {
  if (s == null)
    return { label: '—', cls: 'text-slate-400', bg: 'bg-slate-100 dark:bg-slate-700/40' };
  if (s >= 16)
    return {
      label: t('threatLandscape.score.critical'),
      cls: 'text-red-700 dark:text-red-300',
      bg: 'bg-red-100 dark:bg-red-900/30',
    };
  if (s >= 10)
    return {
      label: t('threatLandscape.score.high'),
      cls: 'text-orange-700 dark:text-orange-300',
      bg: 'bg-orange-100 dark:bg-orange-900/30',
    };
  if (s >= 5)
    return {
      label: t('threatLandscape.score.moderate'),
      cls: 'text-amber-700 dark:text-amber-300',
      bg: 'bg-amber-100 dark:bg-amber-900/30',
    };
  return {
    label: t('threatLandscape.score.low'),
    cls: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
  };
}

// ── StatusBadge ───────────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLS[status] || 'bg-slate-100 text-slate-500'}`}
    >
      {status || '—'}
    </span>
  );
}

// ── KpiCard ───────────────────────────────────────────────────────────────────
export function KpiCard({ label, value, icon: Icon, variant = 'slate', sub }) {
  const V =
    {
      slate: {
        card: 'border-slate-200 bg-slate-50 dark:border-slate-700/40 dark:bg-slate-800/40',
        icon: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
        tx: 'text-slate-900 dark:text-slate-100',
      },
      red: {
        card: 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10',
        icon: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
        tx: 'text-red-800 dark:text-red-200',
      },
      orange: {
        card: 'border-orange-200 bg-orange-50 dark:border-orange-500/30 dark:bg-orange-500/10',
        icon: 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300',
        tx: 'text-orange-800 dark:text-orange-200',
      },
      indigo: {
        card: 'border-indigo-200 bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10',
        icon: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300',
        tx: 'text-indigo-800 dark:text-indigo-200',
      },
    }[variant] || {};

  const isString = typeof value === 'string';
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${V.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-wide opacity-70 ${V.tx}`}>
            {label}
          </p>
          <p
            className={`mt-2 font-bold tracking-tight ${V.tx} ${isString && value.length > 8 ? 'text-base leading-snug' : 'text-3xl'}`}
          >
            {value ?? 0}
          </p>
          {sub && <p className={`mt-1 text-xs opacity-60 ${V.tx}`}>{sub}</p>}
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${V.icon}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

// ── PieTooltip ────────────────────────────────────────────────────────────────
export function PieTooltip({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-xl text-sm max-w-[220px]">
      <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1.5 leading-snug">
        {d?.full_name || d?.name}
      </p>
      <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
        <p>
          {t('threatLandscape.tooltip.riskCount')} <span className="font-bold">{d?.value}</span>
        </p>
        <p>
          {t('threatLandscape.tooltip.avgResidual')}{' '}
          <span className="font-bold">{d?.avg_residual}</span>
        </p>
        <p>
          {t('threatLandscape.tooltip.criticalRisks')}{' '}
          <span className="font-bold text-red-600 dark:text-red-400">{d?.critical_count}</span>
        </p>
      </div>
    </div>
  );
}

// ── RadarTooltip ──────────────────────────────────────────────────────────────
export function RadarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-xl text-sm">
      <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-xs" style={{ color: p.stroke }}>
          {p.name}: <span className="font-bold">{p.value}%</span>
        </p>
      ))}
    </div>
  );
}

// ── ScoreBadge ────────────────────────────────────────────────────────────────
export function ScoreBadge({ score, t }) {
  const lvl = scoreLevel(score, t);
  return (
    <span
      className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-bold ${lvl.bg} ${lvl.cls}`}
    >
      {score ?? '—'}
    </span>
  );
}
