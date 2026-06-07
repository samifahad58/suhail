import React from 'react';

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendLabel,
  variant = 'default',
  className = '',
}) {
  const variants = {
    default:
      'border-slate-200 bg-white text-slate-800 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-100',
    primary:
      'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300',
    success:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
    warning:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
    danger:
      'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
  };

  const getTrendIcon = () => {
    if (trend > 0) return '📈';
    if (trend < 0) return '📉';
    return '➡️';
  };

  return (
    <div
      className={`group rounded-2xl border p-5 shadow-sm shadow-slate-200/60 ring-1 ring-transparent backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:ring-sky-500/40 dark:shadow-none ${variants[variant]} ${className}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-inherit md:text-3xl">{value}</p>
          {trend != null && (
            <p className="mt-1 text-xs opacity-80 flex items-center gap-1">
              <span className="text-lg">{getTrendIcon()}</span>
              {trendLabel || (trend >= 0 ? `+${trend}%` : `${trend}%`)}
            </p>
          )}
        </div>
        {Icon && (
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900/5 text-inherit transition-all duration-300 group-hover:scale-110 group-hover:bg-slate-900/10 dark:bg-slate-100/5 dark:group-hover:bg-slate-100/10">
            <Icon className="h-6 w-6 shrink-0 opacity-90" aria-hidden />
          </div>
        )}
      </div>
    </div>
  );
}
