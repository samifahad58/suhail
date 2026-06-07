// Statistics Dashboard sub-component for ExceptionsPage
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2, Activity, Timer, TrendingUp, Clock } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { PIE_COLORS } from './ExceptionHelpers';

export default function StatsDashboard({ stats, loading }) {
  const { t } = useUI();

  const pieData = stats
    ? [
        {
          name: t('exceptions.status.approved'),
          value: stats.approved || 0,
          color: PIE_COLORS.approved,
        },
        {
          name: t('exceptions.status.rejected'),
          value: stats.rejected || 0,
          color: PIE_COLORS.rejected,
        },
        {
          name: t('exceptions.status.pending_analyst'),
          value: stats.pending_analyst || 0,
          color: PIE_COLORS.pending_analyst,
        },
        {
          name: t('exceptions.status.pending_manager'),
          value: stats.pending_manager || 0,
          color: PIE_COLORS.pending_manager,
        },
        {
          name: t('exceptions.status.resolved'),
          value: stats.resolved || 0,
          color: PIE_COLORS.resolved,
        },
        {
          name: t('exceptions.status.expired'),
          value: stats.expired || 0,
          color: PIE_COLORS.expired,
        },
      ].filter((d) => d.value > 0)
    : [];

  const cards = [
    {
      label: t('exceptions.stats.activeExceptions'),
      value: loading ? '…' : (stats?.active_count ?? '—'),
      icon: Activity,
      cls: 'border-green-200/60 bg-green-50/40 dark:border-green-800/40 dark:bg-green-900/10',
      subLabel: t('exceptions.stats.approvedNotExpired'),
    },
    {
      label: t('exceptions.stats.expiringWithin7d'),
      value: loading ? '…' : (stats?.expiring_soon_count ?? '—'),
      icon: Timer,
      cls:
        stats?.expiring_soon_count > 0
          ? 'border-amber-200/60 bg-amber-50/40 dark:border-amber-800/40 dark:bg-amber-900/10'
          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50',
      valueClass: stats?.expiring_soon_count > 0 ? 'text-amber-600 dark:text-amber-400' : '',
    },
    {
      label: t('exceptions.stats.approvalRate'),
      value: loading ? '…' : stats ? `${stats.approval_rate}%` : '—',
      icon: TrendingUp,
      cls: 'border-blue-200/60 bg-blue-50/40 dark:border-blue-800/40 dark:bg-blue-900/10',
      subLabel: `${stats?.approved ?? 0} ${t('exceptions.stats.approved')} / ${(stats?.approved ?? 0) + (stats?.rejected ?? 0)} ${t('exceptions.stats.decided')}`,
    },
    {
      label: t('exceptions.stats.avgResolutionTime'),
      value: loading
        ? '…'
        : stats?.avg_resolution_days != null
          ? `${stats.avg_resolution_days}d`
          : '—',
      icon: Clock,
      cls: 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50',
      subLabel: t('exceptions.stats.submissionToDecision'),
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      {/* KPI cards — 3 cols */}
      <div className="lg:col-span-3 grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl border p-4 ${c.cls}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-snug">
                {c.label}
              </span>
              <c.icon className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
            </div>
            <p
              className={`text-2xl font-bold text-slate-800 dark:text-slate-100 ${c.valueClass || ''}`}
            >
              {c.value}
            </p>
            {c.subLabel && (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{c.subLabel}</p>
            )}
          </div>
        ))}
      </div>

      {/* Pie chart — 2 cols */}
      <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">
          {t('exceptions.stats.statusDistribution')}
        </p>
        {loading || pieData.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-slate-400 dark:text-slate-500">
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <span className="text-sm">{t('exceptions.stats.noData')}</span>
            )}
          </div>
        ) : (
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                  innerRadius={30}
                  paddingAngle={2}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v, n) => [v, n]}
                  contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        {/* Legend */}
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {pieData.map((d) => (
            <span
              key={d.name}
              className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400"
            >
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{ background: d.color }}
              />
              {d.name} ({d.value})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
