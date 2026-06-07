import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ClipboardList,
  Shield,
  User,
  Calendar,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { daysUntil, StatusChip, AgeBadge, OverdueBadge, DueSoonBadge } from './ApprovalShared';

// ─────────────────────────────────────────────────────────────────────────────
// Treatment Plan card
// ─────────────────────────────────────────────────────────────────────────────

export function TreatmentCard({ item, onApprove, onReject, processingId, t }) {
  const [expanded, setExpanded] = useState(false);
  const busy = processingId != null;
  const thisLock = processingId === item.id;
  const diff = daysUntil(item.deadline);
  const isOverdue = diff !== null && diff < 0;

  // Left border urgency colour
  const accentBorder = isOverdue
    ? 'border-l-4 border-l-red-500'
    : diff !== null && diff <= 3
      ? 'border-l-4 border-l-amber-400'
      : 'border-l-4 border-l-slate-200 dark:border-l-slate-700';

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
          bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-700/30"
        >
          <ClipboardList className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Title + chips row */}
          <div className="flex flex-wrap items-start gap-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug flex-1 min-w-0">
              {item.action_item || `${t('approvals.treatment')} #${item.id}`}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <StatusChip type="treatment" t={t} />
              <AgeBadge createdAt={item.created_at} t={t} />
              <OverdueBadge deadline={item.deadline} t={t} />
              <DueSoonBadge deadline={item.deadline} t={t} />
            </div>
          </div>

          {/* Risk link */}
          {item.risk_title && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Shield className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate font-medium">{item.risk_title}</span>
            </p>
          )}

          {/* Meta row */}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400 dark:text-slate-500">
            {item.assigned_to_name && (
              <span className="flex items-center gap-1.5">
                <User className="h-3 w-3" />
                {item.assigned_to_name}
              </span>
            )}
            {item.deadline && (
              <span
                className={`flex items-center gap-1.5 ${isOverdue ? 'text-red-500 dark:text-red-400 font-semibold' : ''}`}
              >
                <Calendar className="h-3 w-3" />
                {item.deadline}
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
          {item.action_item && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                {t('approvals.detail.actionItem')}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {item.action_item}
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {item.risk_title && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.linkedRisk')}
                </p>
                <p className="text-slate-700 dark:text-slate-300 font-medium">{item.risk_title}</p>
              </div>
            )}
            {item.assigned_to_name && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.assignedTo')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.assigned_to_name}</p>
              </div>
            )}
            {item.deadline && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {t('approvals.detail.deadline')}
                </p>
                <p
                  className={`font-medium ${isOverdue ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-300'}`}
                >
                  {item.deadline}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
