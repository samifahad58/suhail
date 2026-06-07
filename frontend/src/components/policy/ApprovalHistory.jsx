import { CheckCircle, XCircle, Clock, RotateCcw } from 'lucide-react';
import { useUI } from '../../context/useUI';

const STATUS_ICON = {
  approved: <CheckCircle className="h-5 w-5 text-emerald-500" />,
  rejected: <XCircle className="h-5 w-5 text-red-500" />,
  returned: <RotateCcw className="h-5 w-5 text-amber-500" />,
  pending: <Clock className="h-5 w-5 text-blue-400 animate-pulse" />,
};

const STATUS_COLORS = {
  approved: 'border-emerald-200 bg-emerald-50 dark:bg-emerald-900/10 dark:border-emerald-800',
  rejected: 'border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-800',
  returned: 'border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800',
  pending: 'border-blue-200 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-800',
};

export function ApprovalHistory({ approvals, loading }) {
  const { t, lang } = useUI();

  if (loading) {
    return (
      <div className="flex justify-center py-6 text-slate-400">
        <Clock className="animate-spin h-5 w-5" />
      </div>
    );
  }

  if (!approvals || approvals.length === 0) {
    return (
      <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">
        {t('policies.noApprovalHistory')}
      </p>
    );
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-3">
      {approvals.map((a) => (
        <div
          key={a.id}
          className={`rounded-lg border p-4 flex items-start gap-3 ${STATUS_COLORS[a.status] || STATUS_COLORS.pending}`}
        >
          <div className="flex-shrink-0 mt-0.5">{STATUS_ICON[a.status] || STATUS_ICON.pending}</div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                {a.approver_name || '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t('policies.approvalLevel')} {a.level} — {a.level_display}
              </span>
              <span className="text-xs font-medium">{a.status_display}</span>
            </div>
            {a.comments && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 italic">
                {'"'}
                {a.comments}
                {'"'}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              {a.decided_at ? formatDate(a.decided_at) : t('policies.pendingDecision')}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
