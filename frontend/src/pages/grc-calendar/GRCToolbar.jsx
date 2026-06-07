// Custom toolbar component for the GRC Calendar
import { Views } from 'react-big-calendar';
import { ChevronLeft, ChevronRight, RefreshCw, Loader2 } from 'lucide-react';

export function GRCToolbar({ label, onNavigate, onView, view, onRefresh, loading, t }) {
  const viewLabels = {
    [Views.MONTH]: t('calendar.viewMonth'),
    [Views.WEEK]: t('calendar.viewWeek'),
    [Views.DAY]: t('calendar.viewDay'),
    [Views.AGENDA]: t('calendar.viewAgenda'),
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
      {/* Navigation */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onNavigate('PREV')}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 transition"
          aria-label="Previous"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('TODAY')}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300 transition"
        >
          {t('calendar.today')}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('NEXT')}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 transition"
          aria-label="Next"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="ms-3 text-base font-semibold text-slate-900 dark:text-white">{label}</span>
      </div>

      {/* View selectors + refresh */}
      <div className="flex items-center gap-1">
        {[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onView(v)}
            className={[
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
              view === v
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
            ].join(' ')}
          >
            {viewLabels[v] ?? v}
          </button>
        ))}

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="ms-2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 transition disabled:opacity-50"
          aria-label="Refresh"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
