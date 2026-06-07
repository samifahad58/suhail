import { CheckCircle, Circle, Clock } from 'lucide-react';
import { useUI } from '../../context/useUI';

const STEPS = [
  { key: 'draft', labelKey: 'policies.statusLabels.draft' },
  { key: 'submitted', labelKey: 'policies.statusLabels.submitted' },
  { key: 'under_review', labelKey: 'policies.statusLabels.under_review' },
  { key: 'approved', labelKey: 'policies.statusLabels.approved' },
  { key: 'published', labelKey: 'policies.statusLabels.published' },
];

const STATUS_ORDER = {
  draft: 0,
  rejected: 0,
  review: 0,
  submitted: 1,
  under_review: 2,
  approved: 3,
  published: 4,
  archived: 4,
};

export function ApprovalStatusBar({ status }) {
  const { t } = useUI();
  const currentIdx = STATUS_ORDER[status] ?? 0;
  const isRejected = status === 'rejected';

  return (
    <div className="flex items-center gap-0 w-full overflow-x-auto pb-1">
      {STEPS.map((step, idx) => {
        const done = idx < currentIdx;
        const active = idx === currentIdx && !isRejected;

        return (
          <div key={step.key} className="flex items-center flex-1 min-w-0">
            {/* Step circle */}
            <div className="flex flex-col items-center gap-1 flex-shrink-0">
              {done ? (
                <CheckCircle className="h-6 w-6 text-emerald-500" />
              ) : active ? (
                <Clock className="h-6 w-6 text-blue-500 animate-pulse" />
              ) : (
                <Circle
                  className={`h-6 w-6 ${isRejected && idx === 1 ? 'text-red-400' : 'text-slate-300 dark:text-slate-600'}`}
                />
              )}
              <span
                className={`text-xs whitespace-nowrap font-medium ${
                  done
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {t(step.labelKey)}
              </span>
            </div>

            {/* Connector line */}
            {idx < STEPS.length - 1 && (
              <div
                className={`h-0.5 flex-1 mx-1 rounded ${
                  done ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            )}
          </div>
        );
      })}

      {isRejected && (
        <span className="ml-2 text-xs font-semibold text-red-500 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-full px-2 py-0.5 flex-shrink-0">
          {t('policies.statusLabels.rejected')}
        </span>
      )}
    </div>
  );
}
