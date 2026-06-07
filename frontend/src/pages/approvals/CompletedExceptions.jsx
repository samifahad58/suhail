import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Shield,
  User,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Completed Exceptions accordion
// ─────────────────────────────────────────────────────────────────────────────

export function CompletedExceptions({ completedExceptions, lang, t }) {
  const [completedOpen, setCompletedOpen] = useState(false);

  if (!completedExceptions || completedExceptions.length === 0) return null;

  return (
    <div className="mt-4">
      <button
        onClick={() => setCompletedOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-xl border border-slate-200
          dark:border-slate-700 bg-white dark:bg-slate-800/50 px-4 py-3
          text-sm font-medium text-slate-700 dark:text-slate-300
          hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        {completedOpen ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
        <span className="flex-1 text-start">{t('approvals.completedDecisions')}</span>
        <span
          className="inline-flex items-center justify-center rounded-full
          bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold
          text-slate-600 dark:text-slate-300"
        >
          {completedExceptions.length}
        </span>
      </button>

      {completedOpen && (
        <div className="mt-2 space-y-2">
          {completedExceptions.map((item) => {
            const approved = item.status === 'approved';
            return (
              <div
                key={item.id}
                className={`rounded-xl border bg-white dark:bg-slate-800/50 p-4
                  overflow-hidden border-l-4
                  ${
                    approved
                      ? 'border-slate-200 dark:border-slate-700 border-l-green-500'
                      : 'border-slate-200 dark:border-slate-700 border-l-red-500'
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full
                    ${
                      approved
                        ? 'bg-green-100 dark:bg-green-900/30'
                        : 'bg-red-100 dark:bg-red-900/30'
                    }`}
                  >
                    {approved ? (
                      <ShieldCheck className="h-4.5 w-4.5 text-green-600 dark:text-green-400" />
                    ) : (
                      <XCircle className="h-4.5 w-4.5 text-red-600 dark:text-red-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono text-[11px] text-slate-500 dark:text-slate-400
                        bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded"
                      >
                        {item.exception_id}
                      </span>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5
                        text-[10px] font-semibold
                        ${
                          approved
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300'
                        }`}
                      >
                        {approved ? (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        ) : (
                          <XCircle className="h-2.5 w-2.5" />
                        )}
                        {approved ? t('approvals.statusApproved') : t('approvals.statusRejected')}
                      </span>
                    </div>
                    {item.risk_title && (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Shield className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{item.risk_title}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-slate-400 dark:text-slate-500">
                      {item.submitted_by_name && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {item.submitted_by_name}
                        </span>
                      )}
                      {item.manager_decision_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {t('approvals.decisionLabel')}{' '}
                          {new Date(item.manager_decision_at).toLocaleDateString(
                            lang === 'ar' ? 'ar-SA' : 'en-US'
                          )}
                        </span>
                      )}
                      {item.expiry_date && approved && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {t('approvals.expiresLabel')} {item.expiry_date}
                        </span>
                      )}
                    </div>
                    {item.manager_notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic leading-relaxed">
                        {'"'}
                        {item.manager_notes}
                        {'"'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
