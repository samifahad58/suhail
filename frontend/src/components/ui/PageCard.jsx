import React from 'react';

export function PageCard({ title, subtitle, action, children, className = '' }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-lg shadow-slate-200/60 ring-1 ring-slate-100/60 backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/70 dark:shadow-black/20 dark:ring-slate-800/70 ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-40 bg-gradient-to-br from-sky-500/10 via-cyan-400/5 to-transparent dark:from-sky-500/20 dark:via-cyan-400/10" />
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-700/50">
          <div>
            {title && (
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            )}
            {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="relative p-6">{children}</div>
    </div>
  );
}
