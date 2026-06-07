import React, { useState } from 'react';
import {
  Inbox,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ClipboardList,
  CheckCheck,
  ArrowUpDown,
} from 'lucide-react';
import Button from '../../components/ui/Button';

export function KpiCard({ label, value, icon: Icon, colorClass, valueClass = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-xl border p-4 gap-3 ${colorClass}`}>
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p
          className={`text-2xl font-bold mt-0.5 ${valueClass || 'text-slate-900 dark:text-white'}`}
        >
          {value}
        </p>
      </div>
      <Icon className="h-8 w-8 shrink-0 opacity-50" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Session banner
// ─────────────────────────────────────────────────────────────────────────────

export function SessionBanner({ session, t }) {
  const total = session.approved + session.rejected;
  if (total === 0) return null;
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-emerald-200/60
      bg-emerald-50/60 dark:border-emerald-800/40 dark:bg-emerald-900/10 px-4 py-3"
    >
      <CheckCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      <p className="text-sm text-emerald-800 dark:text-emerald-300">
        <span className="font-semibold">{total}</span> {t('approvals.session.reviewed')}
        {' — '}
        <span className="font-semibold text-green-700 dark:text-green-400">
          {session.approved}
        </span>{' '}
        {t('approvals.session.approved')}
        {session.rejected > 0 && (
          <>
            {' '}
            ·{' '}
            <span className="font-semibold text-red-600 dark:text-red-400">
              {session.rejected}
            </span>{' '}
            {t('approvals.session.rejected')}
          </>
        )}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Empty state
// ─────────────────────────────────────────────────────────────────────────────

export function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400 dark:text-slate-500">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-full
        bg-emerald-50 dark:bg-emerald-900/20"
      >
        <CheckCircle2 className="h-7 w-7 text-emerald-500 dark:text-emerald-400" />
      </div>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sort + Bulk bar
// ─────────────────────────────────────────────────────────────────────────────

export function ListControls({
  count,
  sortBy,
  onSortChange,
  onApproveAll,
  approveAllPending,
  busy,
  _activeTab,
  t,
}) {
  const [showApproveAllConfirm, setShowApproveAllConfirm] = useState(false);
  if (count === 0) return null;

  const sortOptions = [
    { value: 'deadline', label: t('approvals.sort.deadline') },
    { value: 'newest', label: t('approvals.sort.newest') },
    { value: 'oldest', label: t('approvals.sort.oldest') },
  ];

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-1
      border-b border-slate-100 dark:border-slate-700/60"
    >
      {/* Sort */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          {t('approvals.sort.label')}:
        </span>
        <div className="flex gap-1">
          {sortOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onSortChange(opt.value)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors
                ${
                  sortBy === opt.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk approve */}
      {!showApproveAllConfirm ? (
        <button
          onClick={() => setShowApproveAllConfirm(true)}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-lg border border-green-300 bg-green-50
            px-3 py-1.5 text-xs font-semibold text-green-700 transition
            hover:bg-green-100 disabled:opacity-40
            dark:border-green-700/50 dark:bg-green-900/20 dark:text-green-300 dark:hover:bg-green-900/30"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          {t('approvals.approveAll')} ({count})
        </button>
      ) : (
        <div
          className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50
          px-3 py-1.5 dark:border-amber-700/50 dark:bg-amber-900/20"
        >
          <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {t('approvals.approveAllConfirm')}
          </span>
          <button
            onClick={() => {
              onApproveAll();
              setShowApproveAllConfirm(false);
            }}
            loading={approveAllPending}
            className="rounded-md bg-green-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-700"
          >
            {t('common.confirm')}
          </button>
          <button
            onClick={() => setShowApproveAllConfirm(false)}
            className="rounded-md bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600
              hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300"
          >
            {t('common.cancel')}
          </button>
        </div>
      )}
    </div>
  );
}
