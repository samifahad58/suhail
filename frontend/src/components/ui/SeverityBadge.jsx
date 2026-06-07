import React from 'react';

const STYLES = {
  Critical: 'bg-red-500/20 text-red-400 border-red-500/40',
  High: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
  Medium: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  Low: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
  Resolved: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
  Contained: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
  Investigating: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  Open: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  Patched: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
  'In Progress': 'bg-sky-500/20 text-sky-400 border-sky-500/40',
};

export function SeverityBadge({ value, className = '' }) {
  const style = STYLES[value] || STYLES.Medium;
  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {value}
    </span>
  );
}
