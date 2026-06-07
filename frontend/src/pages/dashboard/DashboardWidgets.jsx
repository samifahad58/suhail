/* eslint-disable react-refresh/only-export-components */
// Sub-components for DashboardPage
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ExternalLink,
  AlertTriangle,
  Clock,
  Archive,
  CheckSquare,
  Activity,
  Layers,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { PageCard } from '../../components/ui/PageCard';
import Heatmap from '../../components/dashboard/Heatmap';
import { WidgetErrorBoundary } from '../../components/ErrorBoundary';

// ── Skeleton box ─────────────────────────────────────────────────────────────
export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700 ${className}`} />;
}

// ── KpiCard — inline stat card with skeleton + trend + click ─────────────────
const KPI_VARIANTS = {
  default: {
    card: 'border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60',
    icon: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    text: 'text-slate-800 dark:text-slate-100',
  },
  primary: {
    card: 'border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10',
    icon: 'bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
    text: 'text-sky-800 dark:text-sky-200',
  },
  success: {
    card: 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    text: 'text-emerald-800 dark:text-emerald-200',
  },
  warning: {
    card: 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10',
    icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
    text: 'text-amber-800 dark:text-amber-200',
  },
  danger: {
    card: 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10',
    icon: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
    text: 'text-red-800 dark:text-red-200',
  },
};

export function KpiCard({
  label,
  value,
  icon: Icon,
  variant = 'default',
  onClick,
  trend = 'stable',
  trendLabel,
  trendGood = false,
  isLoading,
  isEmpty = false,
  emptyLabel = '',
}) {
  const v = KPI_VARIANTS[variant] || KPI_VARIANTS.default;
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendCls =
    trend === 'stable'
      ? 'text-slate-400'
      : trendGood
        ? trend === 'up'
          ? 'text-emerald-500'
          : 'text-red-500'
        : trend === 'up'
          ? 'text-red-500'
          : 'text-emerald-500';

  return (
    <div
      className={`group relative rounded-lg border p-5 shadow-sm transition-all duration-200 hover:shadow-md dark:shadow-none ${v.card} ${onClick ? 'cursor-pointer select-none' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      {onClick && (
        <ExternalLink className="absolute top-3 start-3 h-3.5 w-3.5 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100" />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-wide opacity-70 ${v.text}`}>
            {label}
          </p>

          {isLoading ? (
            <Skeleton className="mt-2 h-9 w-24" />
          ) : isEmpty ? (
            <div className="mt-2 flex items-center gap-2">
              <svg
                className="h-6 w-6 flex-shrink-0 text-emerald-500 dark:text-emerald-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span className="text-sm font-semibold leading-tight text-emerald-600 dark:text-emerald-400">
                {emptyLabel}
              </span>
            </div>
          ) : (
            <p className={`mt-2 text-3xl font-bold tracking-tight ${v.text}`}>{value}</p>
          )}

          {!isLoading && !isEmpty && trendLabel && (
            <p className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${trendCls}`}>
              <TrendIcon className="h-3.5 w-3.5 shrink-0" />
              {trendLabel}
            </p>
          )}
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 ${v.icon}`}
        >
          {isLoading ? <Skeleton className="h-6 w-6 rounded" /> : <Icon className="h-6 w-6" />}
        </div>
      </div>
    </div>
  );
}

// ── Custom recharts Tooltip ───────────────────────────────────────────────────
export function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
      <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

// ── Activity icon map ─────────────────────────────────────────────────────────
export const ACTIVITY_ICON = {
  risk: {
    Icon: AlertTriangle,
    bg: 'bg-red-100 dark:bg-red-900/30',
    text: 'text-red-600 dark:text-red-400',
  },
  treatment: {
    Icon: CheckSquare,
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-600 dark:text-blue-400',
  },
  asset: {
    Icon: Archive,
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
};

// ── Severity/color constants ──────────────────────────────────────────────────
export const DIST_COLORS = {
  'Very Low': '#22c55e',
  Low: '#3b82f6',
  Moderate: '#f59e0b',
  High: '#f97316',
  Catastrophic: '#ef4444',
};

export const PIE_COLORS = {
  Pending: '#94a3b8',
  'In Progress': '#3b82f6',
  Completed: '#10b981',
};

export const SEVERITY_I18N = {
  'Very Low': 'veryLow',
  Low: 'low',
  Moderate: 'moderate',
  High: 'high',
  Catastrophic: 'catastrophic',
};

// ── RiskDistChart ─────────────────────────────────────────────────────────────
export function RiskDistChart({ dashLoading, riskDistribution, t }) {
  return (
    <WidgetErrorBoundary name="risk-dist-chart">
      <PageCard title={t('dashboard.riskDistByLevel')}>
        {dashLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={riskDistribution} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {riskDistribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          {Object.entries(DIST_COLORS).map(([name, color]) => (
            <span key={name} className="flex items-center gap-1 text-xs text-slate-500">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
              {t(`dashboard.severity.${SEVERITY_I18N[name]}`)}
            </span>
          ))}
        </div>
      </PageCard>
    </WidgetErrorBoundary>
  );
}

// ── WorkflowChart ─────────────────────────────────────────────────────────────
export function WorkflowChart({ dashLoading, workflowData, t }) {
  return (
    <WidgetErrorBoundary name="workflow-chart">
      <PageCard title={t('dashboard.riskDistByStage')}>
        {dashLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={workflowData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 30, bottom: 0 }}
            >
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="stage"
                tick={{ fill: '#64748b', fontSize: 10 }}
                width={75}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="count" name={t('dashboard.riskCount')} radius={[0, 6, 6, 0]}>
                {workflowData.map((entry) => {
                  const stageColors = {
                    Draft: '#94a3b8',
                    Open: '#3b82f6',
                    'In Progress': '#f59e0b',
                    Assessed: '#8b5cf6',
                    Treated: '#6366f1',
                    Accepted: '#10b981',
                    Closed: '#22c55e',
                  };
                  return <Cell key={entry.stage} fill={stageColors[entry.stage] || '#94a3b8'} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </PageCard>
    </WidgetErrorBoundary>
  );
}

// ── TaskStatusChart ───────────────────────────────────────────────────────────
export function TaskStatusChart({ dashLoading, taskStatusData, t }) {
  return (
    <WidgetErrorBoundary name="task-status-chart">
      <PageCard title={t('dashboard.taskStatus')}>
        {dashLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={taskStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {taskStatusData.map((entry) => (
                    <Cell key={entry._key} fill={PIE_COLORS[entry._key] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [value, name]}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
                        <p
                          style={{
                            color: PIE_COLORS[payload[0].payload?._key] || payload[0].color,
                          }}
                          className="font-semibold"
                        >
                          {payload[0].name}: {payload[0].value}
                        </p>
                      </div>
                    ) : null
                  }
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="mt-1 flex justify-center gap-4">
              {taskStatusData.map((e) => (
                <div key={e._key} className="flex flex-col items-center gap-0.5">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ background: PIE_COLORS[e._key] }}
                  />
                  <span className="text-xs text-slate-500">{e.name}</span>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    {e.value}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </PageCard>
    </WidgetErrorBoundary>
  );
}

// ── HeatmapSection ────────────────────────────────────────────────────────────
export function HeatmapSection({ loading, risks, t }) {
  return (
    <WidgetErrorBoundary name="heatmap">
      <div className="lg:col-span-2">
        <PageCard title={t('dashboard.riskMatrix')} subtitle={t('dashboard.heatmapSubtitle')}>
          {loading ? <Skeleton className="h-56 w-full" /> : <Heatmap risks={risks} />}
        </PageCard>
      </div>
    </WidgetErrorBoundary>
  );
}

// ── RecentActivitySection ─────────────────────────────────────────────────────
function timeAgo(dateStr, t, lang = 'ar') {
  if (!dateStr) return '—';
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    if (isNaN(diff) || diff < 0) return '—';
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t('dashboard.now');
    const prefix = t('dashboard.agoPrefix');
    if (mins < 60) return `${prefix} ${mins} ${t('dashboard.minutesAgo')}`.trim();
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${prefix} ${hours} ${t('dashboard.hoursAgo')}`.trim();
    const days = Math.floor(hours / 24);
    if (days < 30) return `${prefix} ${days} ${t('dashboard.daysAgo')}`.trim();
    return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US');
  } catch {
    return '—';
  }
}

export function RecentActivitySection({ dashLoading, recentActivity, t, lang }) {
  return (
    <WidgetErrorBoundary name="recent-activity">
      <PageCard title={t('dashboard.recentActivity')} subtitle={t('dashboard.last5Ops')}>
        {dashLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : recentActivity.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-400">
            <Layers className="mb-2 h-10 w-10 opacity-30" />
            <p className="text-sm">{t('dashboard.noRecentActivity')}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {recentActivity.map((item, i) => {
              const cfg = ACTIVITY_ICON[item.type] || ACTIVITY_ICON.risk;
              return (
                <li key={i} className="flex items-start gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cfg.bg}`}
                  >
                    <cfg.Icon className={`h-4 w-4 ${cfg.text}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-400">{timeAgo(item.time, t, lang)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PageCard>
    </WidgetErrorBoundary>
  );
}

// ── AppetiteViolations ────────────────────────────────────────────────────────
export function AppetiteViolations({ appetiteViolations, t }) {
  if (!appetiteViolations.length) return null;
  return (
    <div className="space-y-2">
      {appetiteViolations.map((v, i) => {
        const isHigh = v.severity === 'high';
        const isMedium = v.severity === 'medium';
        const borderCls = isHigh
          ? 'border-red-200 bg-red-50 dark:border-red-800/60 dark:bg-red-900/20'
          : isMedium
            ? 'border-orange-200 bg-orange-50 dark:border-orange-800/60 dark:bg-orange-900/20'
            : 'border-yellow-200 bg-yellow-50 dark:border-yellow-800/60 dark:bg-yellow-900/20';
        const textCls = isHigh
          ? 'text-red-800 dark:text-red-300'
          : isMedium
            ? 'text-orange-800 dark:text-orange-300'
            : 'text-yellow-800 dark:text-yellow-300';
        const iconCls = isHigh ? 'text-red-500' : isMedium ? 'text-orange-500' : 'text-yellow-500';
        return (
          <div key={i} className={`flex items-start gap-3 rounded-xl border p-4 ${borderCls}`}>
            <AlertTriangle className={`mt-0.5 h-5 w-5 flex-shrink-0 ${iconCls}`} />
            <div className="min-w-0 flex-1">
              <h4 className={`font-semibold ${textCls}`}>
                {t('appetite.violation') || 'تجاوز شهية المخاطر'}
              </h4>
              <p className={`mt-0.5 text-sm ${textCls} opacity-80`}>{v.message}</p>
            </div>
            <Link
              to="/risk-appetite"
              className={`flex-shrink-0 text-xs font-medium underline ${textCls}`}
            >
              {t('appetite.viewDetails') || 'التفاصيل'}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

// ── PolicyReviewAlerts ────────────────────────────────────────────────────────
export function PolicyReviewAlerts({ reviewAlerts }) {
  if (!reviewAlerts || (reviewAlerts.expired_count === 0 && reviewAlerts.upcoming_count === 0)) {
    return null;
  }
  return (
    <div className="space-y-3">
      {reviewAlerts.expired_count > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800/60 dark:bg-red-900/20">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-red-800 dark:text-red-300">
              سياسات منتهية الصلاحية ({reviewAlerts.expired_count})
            </h4>
            <p className="mt-0.5 text-sm text-red-600 dark:text-red-400">
              السياسات التالية انتهت صلاحيتها وتحتاج مراجعة عاجلة
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {reviewAlerts.expired.map((p) => (
                <Link
                  key={p.id}
                  to={`/governance/policies/${p.id}`}
                  className="text-sm text-red-700 hover:underline dark:text-red-300"
                >
                  • {p.title}
                  {p.next_review_date && (
                    <span className="text-red-400 dark:text-red-500"> ({p.next_review_date})</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      {reviewAlerts.upcoming_count > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/60 dark:bg-amber-900/20">
          <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" />
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-amber-800 dark:text-amber-300">
              سياسات تحتاج مراجعة قريباً ({reviewAlerts.upcoming_count})
            </h4>
            <p className="mt-0.5 text-sm text-amber-600 dark:text-amber-400">
              السياسات التالية تحتاج مراجعة خلال 30 يوم
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {reviewAlerts.upcoming.map((p) => (
                <Link
                  key={p.id}
                  to={`/governance/policies/${p.id}`}
                  className="text-sm text-amber-700 hover:underline dark:text-amber-300"
                >
                  • {p.title}
                  {p.next_review_date && (
                    <span className="text-amber-500 dark:text-amber-500">
                      {' '}
                      ({p.next_review_date})
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
