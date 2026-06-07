/* eslint-disable react-refresh/only-export-components */
import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileText,
  User,
  Calendar,
  ChevronDown,
  ChevronUp,
  Building2,
  UserCheck,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { StatusChip, PriorityBadge, AgeBadge } from './ApprovalShared';

// ─────────────────────────────────────────────────────────────────────────────
// Policy card
// ─────────────────────────────────────────────────────────────────────────────

export const POLICY_TYPE_COLORS = {
  policy: 'bg-blue-50   text-blue-700   dark:bg-blue-900/20   dark:text-blue-300',
  procedure: 'bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300',
  guideline: 'bg-teal-50   text-teal-700   dark:bg-teal-900/20   dark:text-teal-300',
  standard: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300',
  regulation: 'bg-rose-50   text-rose-700   dark:bg-rose-900/20   dark:text-rose-300',
  framework: 'bg-amber-50  text-amber-700  dark:bg-amber-900/20  dark:text-amber-300',
};

export const PRIORITY_BORDER = {
  critical: 'border-l-4 border-l-red-500',
  high: 'border-l-4 border-l-orange-400',
  medium: 'border-l-4 border-l-yellow-400',
  low: 'border-l-4 border-l-slate-200 dark:border-l-slate-700',
};

export function PolicyCard({ item, onApprove, onReject, processingId, t }) {
  const [expanded, setExpanded] = useState(false);
  const busy = processingId != null;
  const thisLock = processingId === item.id;
  const typeColor = POLICY_TYPE_COLORS[item.policy_type] || POLICY_TYPE_COLORS.policy;
  const accentBorder = PRIORITY_BORDER[item.priority] || PRIORITY_BORDER.low;

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-700
      bg-white dark:bg-slate-800/50 overflow-hidden
      hover:shadow-sm transition-shadow ${accentBorder}`}
    >
      {/* ── Main row ── */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-start gap-4">
        {/* Icon */}
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
          bg-blue-50 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-700/30"
        >
          <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Title + chips */}
          <div className="flex flex-wrap items-start gap-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug flex-1 min-w-0">
              {item.title}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <StatusChip type="policy" t={t} />
              <PriorityBadge priority={item.priority} t={t} />
              <AgeBadge createdAt={item.created_at} t={t} />
            </div>
          </div>

          {/* Type + version chips */}
          <div className="flex flex-wrap gap-1.5">
            {item.policy_type && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${typeColor}`}
              >
                {item.policy_type_display || item.policy_type}
              </span>
            )}
            {item.version && (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium
                bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              >
                v{item.version}
              </span>
            )}
            {item.department_name && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium
                bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              >
                <Building2 className="h-2.5 w-2.5" />
                {item.department_name}
              </span>
            )}
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400 dark:text-slate-500">
            {item.owner_name && (
              <span className="flex items-center gap-1.5">
                <User className="h-3 w-3" />
                {item.owner_name}
              </span>
            )}
            {item.approver_name && (
              <span className="flex items-center gap-1.5">
                <UserCheck className="h-3 w-3" />
                {item.approver_name}
              </span>
            )}
            {item.next_review_date && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3 w-3" />
                {item.next_review_date}
              </span>
            )}
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded((e) => !e)}
            className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400
              hover:underline font-medium mt-0.5"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {expanded ? t('approvals.hideDetails') : t('approvals.viewDetails')}
          </button>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch sm:justify-start">
          <Button
            variant="success"
            size="sm"
            onClick={() => onApprove(item.id)}
            loading={thisLock}
            disabled={busy}
            className="flex-1 sm:flex-none whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5 me-1.5" />
            {t('approvals.approve')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onReject(item)}
            disabled={busy}
            className="flex-1 sm:flex-none whitespace-nowrap"
          >
            <XCircle className="h-3.5 w-3.5 me-1.5" />
            {t('approvals.reject')}
          </Button>
        </div>
      </div>

      {/* ── Expanded detail panel ── */}
      {expanded && (
        <div
          className="border-t border-slate-100 dark:border-slate-700/60
          bg-slate-50/60 dark:bg-slate-900/30 px-4 py-4 space-y-3"
        >
          {item.description && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                {t('approvals.detail.description')}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-6">
                {item.description}
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {item.owner_name && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.owner')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.owner_name}</p>
              </div>
            )}
            {item.approver_name && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.designatedApprover')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.approver_name}</p>
              </div>
            )}
            {item.department_name && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.department')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.department_name}</p>
              </div>
            )}
            {item.version && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.version')}
                </p>
                <p className="text-slate-700 dark:text-slate-300 font-medium">v{item.version}</p>
              </div>
            )}
            {item.next_review_date && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.nextReview')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.next_review_date}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
