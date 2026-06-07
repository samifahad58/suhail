import React from 'react';
import { Download } from 'lucide-react';

export function ReportsKpiCard({
  title,
  value,
  delta,
  deltaLabel,
  description,
  icon: Icon,
  variant = 'default',
  onExport,
  children,
}) {
  const variants = {
    default:
      'border-slate-200/80 bg-white/95 text-slate-900 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-50',
    accent:
      'border-sky-300/70 bg-gradient-to-br from-sky-500/15 via-cyan-400/10 to-slate-900/90 text-slate-900 dark:from-sky-500/25 dark:via-cyan-400/15 dark:to-slate-950 dark:text-slate-50',
  };

  const deltaColor =
    typeof delta === 'number' && delta !== 0
      ? delta > 0
        ? 'text-emerald-500'
        : 'text-rose-400'
      : 'text-slate-400';

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 shadow-sm shadow-slate-200/60 ring-1 ring-slate-100/60 backdrop-blur-sm dark:shadow-black/20 dark:ring-slate-800/80 ${variants[variant]}`}
    >
      <div className="pointer-events-none absolute inset-x-0 -top-16 h-24 bg-gradient-to-br from-sky-500/20 via-cyan-400/10 to-transparent opacity-80 dark:from-sky-500/25 dark:via-cyan-400/20" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight md:text-3xl">{value}</p>
            {delta != null && (
              <span className={`text-xs font-medium ${deltaColor}`}>
                {deltaLabel ||
                  (delta > 0 ? `↑ ${Math.abs(delta)}%` : delta < 0 ? `↓ ${Math.abs(delta)}%` : '—')}
              </span>
            )}
          </div>
          {description && (
            <p className="max-w-[260px] text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          {onExport && (
            <button
              type="button"
              onClick={onExport}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-500 shadow-sm transition hover:border-sky-400 hover:text-sky-500 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              aria-label="Export report"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
          {Icon && (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900/5 text-sky-500 transition group-hover:scale-105 group-hover:bg-slate-900/10 dark:bg-slate-100/5 dark:text-sky-400 dark:group-hover:bg-slate-100/10">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
          )}
        </div>
      </div>
      {children && <div className="relative mt-3">{children}</div>}
    </div>
  );
}

export default ReportsKpiCard;
