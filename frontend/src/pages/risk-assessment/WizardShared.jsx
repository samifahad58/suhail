import React from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';
import { severityFor } from './WizardConstants';

// ─── Micro-components ──────────────────────────────────────────────────────────

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const ok = toast.type === 'success';
  return (
    <div
      className={`fixed top-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border
      max-w-sm w-[calc(100vw-2rem)]
      ltr:right-4 rtl:left-4
      ${
        ok
          ? 'bg-green-50 border-green-200 dark:bg-green-900/30 dark:border-green-800/50 text-green-800 dark:text-green-300'
          : 'bg-red-50 border-red-200 dark:bg-red-900/30 dark:border-red-800/50 text-red-800 dark:text-red-300'
      }`}
    >
      {ok ? (
        <Check className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0" />
      ) : (
        <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
      )}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button
        onClick={onClose}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0 p-0.5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ScoreBadge({ score, size = 'md', t }) {
  const cfg = severityFor(score);
  const sz = { sm: 'text-xs px-2 py-0.5', md: 'text-sm px-3 py-1', lg: 'text-base px-4 py-1.5' }[
    size
  ];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold
      ${sz} ${cfg.badgeBg} ${cfg.badgeBorder} ${cfg.badgeText}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
      {t(`assessment.severity.${cfg.key}`)} — {score}
    </span>
  );
}

export function RiskMatrix({ impact, likelihood, t }) {
  return (
    <div className="select-none">
      <div className="flex gap-2 items-start">
        <div className="flex items-center justify-center self-stretch pb-5">
          <span
            className="text-[10px] font-medium text-slate-400 tracking-wider"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {t('assessment.matrix.likelihood')}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {[5, 4, 3, 2, 1].map((l) => (
            <div key={l} className="flex gap-1 items-center">
              <span className="w-3 text-[10px] text-slate-400 text-right shrink-0">{l}</span>
              {[1, 2, 3, 4, 5].map((i) => {
                const s = l * i;
                const cfg = severityFor(s);
                const active = l === likelihood && i === impact;
                return (
                  <div
                    key={i}
                    className={`w-9 h-9 flex items-center justify-center rounded text-[11px] font-bold
                      transition-all duration-150 ${cfg.matrixBg} ${cfg.matrixText}
                      ${
                        active
                          ? 'ring-[3px] ring-offset-1 ring-slate-900 dark:ring-white scale-110 z-10 shadow-lg'
                          : 'opacity-55'
                      }`}
                  >
                    {s}
                  </div>
                );
              })}
            </div>
          ))}
          <div className="flex gap-1 pl-4 mt-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-9 text-center text-[10px] text-slate-400">
                {i}
              </div>
            ))}
          </div>
          <p className="text-center text-[10px] font-medium text-slate-400 tracking-wider mt-0.5 pl-4">
            {t('assessment.matrix.impact')}
          </p>
        </div>
      </div>
    </div>
  );
}

export function RatingSelector({ label, value, onChange, options }) {
  const selected = options.find((o) => o.value === value);
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className="grid grid-cols-5 gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex flex-col items-center justify-start p-2.5 rounded-xl border-2
                transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                ${
                  active
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50'
                }`}
            >
              <span
                className={`text-xl font-bold leading-none
                ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {opt.value}
              </span>
              <span
                className={`text-[9px] font-medium leading-tight text-center mt-1
                ${active ? 'text-blue-500 dark:text-blue-300' : 'text-slate-400 dark:text-slate-500'}`}
              >
                {opt.short}
              </span>
            </button>
          );
        })}
      </div>
      {selected && (
        <p className="text-xs text-slate-500 dark:text-slate-400 italic">{selected.sub}</p>
      )}
    </div>
  );
}

export function Field({ label, required, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-red-500 ms-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 ' +
  'px-3 py-2 text-sm text-slate-900 dark:text-slate-100 ' +
  'placeholder-slate-400 dark:placeholder-slate-500 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors';

export const textareaCls = inputCls + ' resize-none leading-relaxed';

export function SummaryItem({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">
        {label}
      </p>
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{value}</p>
    </div>
  );
}
