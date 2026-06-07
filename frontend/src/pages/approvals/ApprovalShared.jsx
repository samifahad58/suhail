/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertCircle, AlertTriangle, Star } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

export const LEVEL_CLS_MAP = {
  Critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  High: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'Very Low': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
};

export const PRIORITY_CFG = {
  critical: {
    cls: 'bg-red-100 text-red-700 border-red-200/70 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700/30',
    icon: '🔴',
  },
  high: {
    cls: 'bg-orange-100 text-orange-700 border-orange-200/70 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-700/30',
    icon: '🟠',
  },
  medium: {
    cls: 'bg-yellow-100 text-yellow-700 border-yellow-200/70 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700/30',
    icon: '🟡',
  },
  low: {
    cls: 'bg-slate-100 text-slate-600 border-slate-200/70 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/30',
    icon: '🔵',
  },
};

export const inputCls =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Returns how many whole days have elapsed since `dateStr`. */
export function daysSince(dateStr) {
  if (!dateStr) return null;
  try {
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  } catch {
    return null;
  }
}

/** Returns negative days-until-deadline (positive = overdue). */
export function daysUntil(dateStr) {
  if (!dateStr) return null;
  try {
    return Math.floor((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
  } catch {
    return null;
  }
}

export function fmtAge(days, t) {
  if (days === null) return null;
  if (days === 0) return t('approvals.age.today');
  if (days === 1) return t('approvals.age.yesterday');
  if (days < 7) return `${days} ${t('approvals.age.daysAgo')}`;
  return `${Math.floor(days / 7)} ${t('approvals.age.weeksAgo')}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Micro-components
// ─────────────────────────────────────────────────────────────────────────────

export function AgeBadge({ createdAt, t }) {
  const days = daysSince(createdAt);
  if (days === null) return null;
  const urgent = days >= 5;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium
      ${
        urgent
          ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
      }`}
    >
      <Clock className="h-2.5 w-2.5" />
      {fmtAge(days, t)}
    </span>
  );
}

export function OverdueBadge({ deadline, t }) {
  const diff = daysUntil(deadline);
  if (diff === null || diff >= 0) return null;
  const n = Math.abs(diff);
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5
      text-[10px] font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-300"
    >
      <AlertTriangle className="h-2.5 w-2.5" />
      {n} {t('approvals.due.daysOverdue')}
    </span>
  );
}

export function DueSoonBadge({ deadline, t }) {
  const diff = daysUntil(deadline);
  if (diff === null || diff < 0 || diff > 3) return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5
      text-[10px] font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300"
    >
      <Clock className="h-2.5 w-2.5" />
      {diff === 0
        ? t('approvals.due.today')
        : `${t('approvals.due.dueIn')} ${diff} ${t('approvals.due.daysLeft')}`}
    </span>
  );
}

export function PriorityBadge({ priority, t }) {
  if (!priority) return null;
  const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.low;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cfg.cls}`}
    >
      <Star className="h-2.5 w-2.5" />
      {t(`approvals.priority.${priority}`)}
    </span>
  );
}

export function StatusChip({ type, t }) {
  if (type === 'treatment') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-amber-500/40
        bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700
        dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-500/30"
      >
        <Clock className="h-2.5 w-2.5" />
        {t('approvals.statusPending')}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-blue-500/40
      bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700
      dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-500/30"
    >
      <AlertCircle className="h-2.5 w-2.5" />
      {t('approvals.statusReview')}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────────────────────

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cfg = {
    success:
      'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300',
    error:
      'bg-red-50   border-red-200   text-red-800   dark:bg-red-900/30   dark:border-red-800   dark:text-red-300',
    info: 'bg-blue-50  border-blue-200  text-blue-800  dark:bg-blue-900/30  dark:border-blue-800  dark:text-blue-300',
  };
  return (
    <div
      className={`fixed top-4 ltr:right-4 rtl:left-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl
      shadow-xl border max-w-sm w-[calc(100vw-2rem)] ${cfg[toast.type] || cfg.info}`}
    >
      {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
      {toast.type === 'info' && <AlertCircle className="h-4 w-4 shrink-0" />}
      {toast.type === 'error' && <XCircle className="h-4 w-4 shrink-0" />}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button
        onClick={onClose}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
      >
        <XCircle className="h-4 w-4" />
      </button>
    </div>
  );
}
