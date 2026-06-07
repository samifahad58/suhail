// Event detail modal for the GRC Calendar
import { useMemo } from 'react';
import { format, isPast, isToday } from 'date-fns';
import { X, AlertTriangle } from 'lucide-react';
import { TYPES } from './grcCalendarConfig';

function fmtDate(date) {
  if (!date) return '—';
  return format(date, 'dd MMM yyyy');
}

export function EventDetailModal({ event, onClose, t }) {
  const cfg = TYPES[event.type] ?? TYPES.treatment;
  const TypeIcon = cfg.icon;
  const overdue = event.start && isPast(event.start) && !isToday(event.start);

  const rows = useMemo(() => {
    const d = event.data ?? {};
    if (event.type === 'treatment') {
      return [
        { label: t('calendar.detail.actionItem'), value: d.action_item || d.action_plan || '—' },
        {
          label: t('calendar.detail.assignedTo'),
          value: d.assigned_to_name || d.assigned_to || '—',
        },
        { label: t('calendar.detail.status'), value: d.status || '—' },
        { label: t('calendar.detail.deadline'), value: fmtDate(event.start) },
        { label: t('calendar.detail.linkedRisk'), value: d.risk_title || d.risk || '—' },
      ];
    }
    if (event.type === 'policy') {
      return [
        { label: t('calendar.detail.policyName'), value: d.name || d.title || '—' },
        { label: t('calendar.detail.status'), value: d.status || '—' },
        { label: t('calendar.detail.department'), value: d.department || '—' },
        { label: t('calendar.detail.version'), value: d.version || '—' },
        { label: t('calendar.detail.reviewDate'), value: fmtDate(event.start) },
      ];
    }
    // risk
    return [
      { label: t('calendar.detail.riskTitle'), value: d.title || d.name || '—' },
      { label: t('calendar.detail.category'), value: d.category || '—' },
      { label: t('calendar.detail.status'), value: d.status || '—' },
      { label: t('calendar.detail.owner'), value: d.owner || d.risk_owner || '—' },
      { label: t('calendar.detail.assessedDate'), value: fmtDate(event.start) },
    ];
  }, [event, t]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Header */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b ${cfg.bgLight} ${cfg.bgDark}`}>
          <TypeIcon className="h-5 w-5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-0.5">
              {t(`calendar.type.${event.type}`)}
            </p>
            <p className="font-semibold truncate">{event.title}</p>
          </div>
          {overdue && (
            <span className="flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400">
              <AlertTriangle className="h-2.5 w-2.5" />
              {t('calendar.overdue')}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-black/10 dark:hover:bg-white/10 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <dl className="divide-y divide-slate-100 dark:divide-slate-800 px-5 py-2">
          {rows.map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                {label}
              </dt>
              <dd className="text-xs text-slate-900 dark:text-slate-100 text-right break-all">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
