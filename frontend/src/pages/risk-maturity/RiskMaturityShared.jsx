/* eslint-disable react-refresh/only-export-components */
/**
 * Shared small components for the Risk Maturity History page.
 * Kept separate to reduce the main page file size.
 */

import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

// ── Score helpers ──────────────────────────────────────────────────────────────

export const SCORE_LEVEL = (s) => {
  if (s == null) return { cls: 'text-slate-400' };
  if (s >= 16) return { cls: 'text-red-600    dark:text-red-400    font-bold' };
  if (s >= 10) return { cls: 'text-orange-600 dark:text-orange-400 font-semibold' };
  if (s >= 5) return { cls: 'text-amber-600  dark:text-amber-400' };
  return { cls: 'text-emerald-600 dark:text-emerald-400' };
};

// ── KPI variant map — mirrors DashboardPage ───────────────────────────────────

export const KPI_VARIANTS = {
  emerald: {
    card: 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    text: 'text-emerald-800 dark:text-emerald-200',
  },
  red: {
    card: 'border-red-200     bg-red-50     dark:border-red-500/30     dark:bg-red-500/10',
    icon: 'bg-red-100     text-red-600     dark:bg-red-900/40     dark:text-red-300',
    text: 'text-red-800     dark:text-red-200',
  },
  slate: {
    card: 'border-slate-200   bg-slate-50   dark:border-slate-500/30   dark:bg-slate-500/10',
    icon: 'bg-slate-100   text-slate-600   dark:bg-slate-800      dark:text-slate-300',
    text: 'text-slate-800   dark:text-slate-200',
  },
  sky: {
    card: 'border-sky-200     bg-sky-50     dark:border-sky-500/30     dark:bg-sky-500/10',
    icon: 'bg-sky-100     text-sky-600     dark:bg-sky-900/40     dark:text-sky-300',
    text: 'text-sky-800     dark:text-sky-200',
  },
  amber: {
    card: 'border-amber-200   bg-amber-50   dark:border-amber-500/30   dark:bg-amber-500/10',
    icon: 'bg-amber-100   text-amber-600   dark:bg-amber-900/40   dark:text-amber-300',
    text: 'text-amber-800   dark:text-amber-200',
  },
  indigo: {
    card: 'border-indigo-200  bg-indigo-50  dark:border-indigo-500/30  dark:bg-indigo-500/10',
    icon: 'bg-indigo-100  text-indigo-600  dark:bg-indigo-900/40  dark:text-indigo-300',
    text: 'text-indigo-800  dark:text-indigo-200',
  },
};

// ── KpiCard ───────────────────────────────────────────────────────────────────

export function KpiCard({ label, value, icon: Icon, variant = 'slate' }) {
  const v = KPI_VARIANTS[variant];
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:shadow-none ${v.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-wide opacity-70 ${v.text}`}>
            {label}
          </p>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${v.text}`}>{value ?? 0}</p>
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${v.icon}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────

export function Badge({ type, changeConfig }) {
  const cfg = changeConfig[type] || changeConfig.unchanged;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.label}
    </span>
  );
}

// ── ScoreArrow ────────────────────────────────────────────────────────────────

export function ScoreArrow({ delta }) {
  if (delta == null) return <span className="text-slate-400">—</span>;
  if (delta < 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold">
        <ArrowDownRight size={14} />
        {Math.abs(delta)}
      </span>
    );
  if (delta > 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-red-600 dark:text-red-400 font-semibold">
        <ArrowUpRight size={14} />
        {delta}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-0.5 text-slate-400">
      <Minus size={14} />0
    </span>
  );
}

// ── ScorePair ─────────────────────────────────────────────────────────────────

export function ScorePair({ snap, curr }) {
  if (snap == null && curr == null) return <span className="text-slate-400">—</span>;
  const snapLvl = SCORE_LEVEL(snap);
  const currLvl = SCORE_LEVEL(curr);
  if (snap == null) return <span className={currLvl.cls}>{curr}</span>;
  if (curr == null) return <span className={`line-through ${snapLvl.cls} opacity-60`}>{snap}</span>;
  if (snap === curr) return <span className={currLvl.cls}>{curr}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="line-through text-slate-400 text-xs">{snap}</span>
      <span className="text-slate-400">→</span>
      <span className={currLvl.cls}>{curr}</span>
    </span>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700 ${className}`} />;
}
