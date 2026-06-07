import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Shield,
  AlertCircle,
  User,
  Calendar,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { LEVEL_CLS_MAP, AgeBadge } from './ApprovalShared';

// ─────────────────────────────────────────────────────────────────────────────
// Exception Approval card
// ─────────────────────────────────────────────────────────────────────────────

export function ExceptionApprovalCard({ item, onApprove, onReject, processingId, t, lang }) {
  const [expanded, setExpanded] = useState(false);
  const busy = processingId != null;
  const thisLock = processingId === item.id;
  const levelCls =
    LEVEL_CLS_MAP[item.risk_level] ||
    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';

  return (
    <div
      className="rounded-xl border border-slate-200 dark:border-slate-700
      bg-white dark:bg-slate-800/50 overflow-hidden hover:shadow-sm transition-shadow
      border-l-4 border-l-blue-500"
    >
      {/* ── Main row ── */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-start gap-4">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
          bg-blue-50 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-700/30"
        >
          <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="font-mono text-[11px] text-slate-500 dark:text-slate-400
                  bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded"
                >
                  {item.exception_id}
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  {item.title}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <span
                className="inline-flex items-center gap-1 rounded-full border border-blue-200/70
                bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700
                dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700/30"
              >
                <AlertCircle className="h-2.5 w-2.5" />
                {t('approvals.exception.awaitingDecision')}
              </span>
              {item.risk_level && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5
                  text-[10px] font-semibold ${levelCls}`}
                >
                  {item.risk_level}
                </span>
              )}
              <AgeBadge createdAt={item.submitted_at} t={t} />
            </div>
          </div>

          {item.risk_title && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Shield className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate font-medium">{item.risk_title}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {item.submitted_by_name && (
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {t('approvals.exception.submittedBy')} {item.submitted_by_name}
              </span>
            )}
            {item.analyst_reviewed_by_name && (
              <span className="flex items-center gap-1">
                <UserCheck className="h-3 w-3" />
                {t('approvals.exception.escalatedBy')} {item.analyst_reviewed_by_name}
              </span>
            )}
            {item.submitted_at && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(item.submitted_at).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch sm:justify-start">
          <Button
            variant="success"
            size="sm"
            onClick={() => onApprove(item)}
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

      {/* Expand toggle */}
      <div className="px-4 pb-2">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400
            hover:underline font-medium"
        >
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          {expanded ? t('approvals.hideDetails') : t('approvals.exception.viewJustification')}
        </button>
      </div>

      {/* Expanded */}
      {expanded && (
        <div
          className="border-t border-slate-100 dark:border-slate-700/60
          bg-slate-50/60 dark:bg-slate-900/30 px-4 py-4 space-y-3"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              {t('approvals.justificationLabel')}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {item.justification}
            </p>
          </div>
          {item.analyst_notes && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                {t('approvals.analystNotesLabel')}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {item.analyst_notes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
