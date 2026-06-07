// ─────────────────────────────────────────────────────────────────────────────
// Constants & helpers shared across Exception sub-components
// ─────────────────────────────────────────────────────────────────────────────

import { Clock, ArrowUpRight, CheckCircle2, XCircle, CheckCheck, Timer } from 'lucide-react';

export const STATUS_CFG = {
  pending_analyst: {
    labelKey: 'exceptions.status.pending_analyst',
    cls: 'bg-amber-100 text-amber-700 border-amber-200/70 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-700/30',
    icon: Clock,
  },
  pending_manager: {
    labelKey: 'exceptions.status.pending_manager',
    cls: 'bg-blue-100 text-blue-700 border-blue-200/70 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700/30',
    icon: ArrowUpRight,
  },
  approved: {
    labelKey: 'exceptions.status.approved',
    cls: 'bg-green-100 text-green-700 border-green-200/70 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700/30',
    icon: CheckCircle2,
  },
  rejected: {
    labelKey: 'exceptions.status.rejected',
    cls: 'bg-red-100 text-red-700 border-red-200/70 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700/30',
    icon: XCircle,
  },
  resolved: {
    labelKey: 'exceptions.status.resolved',
    cls: 'bg-slate-100 text-slate-600 border-slate-200/70 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/30',
    icon: CheckCheck,
  },
  expired: {
    labelKey: 'exceptions.status.expired',
    cls: 'bg-red-200 text-red-800 border-red-300/70 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/40',
    icon: Timer,
  },
};

export function levelBadge(score) {
  const s = Number(score || 0);
  if (s >= 16)
    return {
      labelKey: 'exceptions.level.critical',
      cls: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300',
    };
  if (s >= 10)
    return {
      labelKey: 'exceptions.level.high',
      cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300',
    };
  if (s >= 5)
    return {
      labelKey: 'exceptions.level.medium',
      cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300',
    };
  return {
    labelKey: 'exceptions.level.low',
    cls: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300',
  };
}

export function fmt(d, lang = 'en') {
  if (!d) return '—';
  const loc = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Date(d).toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return d;
  }
}

export function fmtTime(d, lang = 'en') {
  if (!d) return '—';
  const loc = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Date(d).toLocaleString(loc, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d;
  }
}

export const PIE_COLORS = {
  approved: '#22c55e',
  rejected: '#ef4444',
  pending_analyst: '#f59e0b',
  pending_manager: '#3b82f6',
  resolved: '#94a3b8',
  expired: '#991b1b',
};

export const TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending_analyst', label: 'Pending Analyst' },
  { id: 'pending_manager', label: 'Pending Manager' },
  { id: 'approved', label: 'Approved' },
  { id: 'expiring_soon', label: 'Expiring Soon', urgent: true },
  { id: 'rejected', label: 'Rejected' },
  { id: 'expired', label: 'Expired' },
];
