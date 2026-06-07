import { useMemo } from 'react';
import { Crosshair, BarChart3, Shield, Eye, CheckCircle } from 'lucide-react';
import { useUI } from '../../context/useUI';

// Map every possible implementation_status value to a stage index (0-4)
const STATUS_TO_STAGE = {
  // Stage 0 — Identified
  Draft: 0,
  draft: 0,
  Open: 0,
  open: 0,
  Planned: 0,
  planned: 0,
  New: 0,
  new: 0,
  // Stage 1 — Assessed
  Assessed: 1,
  assessed: 1,
  'Under Assessment': 1,
  // Stage 2 — Treating
  'In Progress': 2,
  in_progress: 2,
  Treating: 2,
  treating: 2,
  Treated: 2,
  treated: 2,
  'In Treatment': 2,
  // Stage 3 — Monitoring
  Monitoring: 3,
  monitoring: 3,
  Accepted: 3,
  accepted: 3,
  Implemented: 3,
  implemented: 3,
  Completed: 3,
  completed: 3,
  // Stage 4 — Closed
  Closed: 4,
  closed: 4,
  Resolved: 4,
  resolved: 4,
};

const STAGE_ICONS = [Crosshair, BarChart3, Shield, Eye, CheckCircle];
const STAGE_KEYS = ['identified', 'assessed', 'treating', 'monitoring', 'closed'];
const STAGE_DESC_KEYS = [
  'identifiedDesc',
  'assessedDesc',
  'treatingDesc',
  'monitoringDesc',
  'closedDesc',
];

/**
 * RiskTimelineStepper — visual lifecycle progress indicator.
 * Props:
 *   status   {string}  — risk implementation_status value
 *   compact  {boolean} — small inline dots (for table cells), default false
 */
export default function RiskTimelineStepper({ status, compact = false }) {
  const { t } = useUI();

  const stages = useMemo(
    () =>
      STAGE_KEYS.map((key, i) => ({
        key,
        label: t(`riskTimeline.${key}`),
        description: t(`riskTimeline.${STAGE_DESC_KEYS[i]}`),
        Icon: STAGE_ICONS[i],
      })),
    [t]
  );

  const currentIndex = STATUS_TO_STAGE[status] ?? 0;
  const progressPct = stages.length > 1 ? (currentIndex / (stages.length - 1)) * 100 : 0;

  /* ── COMPACT (table row) ─────────────────────────────────────────────── */
  if (compact) {
    return (
      <div
        className="flex items-center gap-0.5"
        title={`${t('riskTimeline.currentStage')}: ${stages[currentIndex]?.label}`}
      >
        {stages.map((stage, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const Icon = stage.Icon;
          return (
            <div key={stage.key} className="flex items-center">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-sky-600 text-white ring-2 ring-sky-300 ring-offset-1 scale-110'
                      : 'bg-slate-200 text-slate-400 dark:bg-slate-700'
                }`}
              >
                {done ? <CheckCircle className="h-3 w-3" /> : <Icon className="h-2.5 w-2.5" />}
              </div>
              {i < stages.length - 1 && (
                <div
                  className={`h-0.5 w-3 transition-all ${
                    i < currentIndex ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  /* ── FULL (detail panel) ─────────────────────────────────────────────── */
  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {t('riskTimeline.riskLifecycle')}
        </span>
        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
          {stages[currentIndex]?.label}
        </span>
      </div>

      {/* Track */}
      <div className="relative flex items-start justify-between" dir="ltr">
        {/* Background rail */}
        <div className="absolute left-5 right-5 top-5 h-0.5 bg-slate-200 dark:bg-slate-700" />
        {/* Progress fill */}
        <div
          className="absolute left-5 top-5 h-0.5 bg-emerald-500 transition-all duration-500"
          style={{ width: `calc(${progressPct}% - ${progressPct > 0 ? '10px' : '0px'})` }}
        />

        {stages.map((stage, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const Icon = stage.Icon;

          return (
            <div
              key={stage.key}
              className="relative z-10 flex flex-col items-center"
              style={{ minWidth: '2.5rem' }}
            >
              {/* Circle */}
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 ${
                  done
                    ? 'bg-emerald-500 text-white shadow-md'
                    : active
                      ? 'scale-110 bg-sky-600 text-white shadow-lg ring-4 ring-sky-200 dark:ring-sky-900'
                      : 'bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500'
                }`}
              >
                {done ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>

              {/* Label */}
              <span
                className={`mt-2 max-w-[4.5rem] text-center text-[11px] font-semibold leading-tight ${
                  active
                    ? 'text-sky-600 dark:text-sky-400'
                    : done
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {stage.label}
              </span>

              {/* Description — active stage only */}
              {active && (
                <span className="mt-1 max-w-[5rem] text-center text-[10px] leading-tight text-sky-500 dark:text-sky-300">
                  {stage.description}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
