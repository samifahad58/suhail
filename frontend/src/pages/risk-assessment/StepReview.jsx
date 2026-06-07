import React from 'react';
import { Trash2, ListChecks } from 'lucide-react';
import { ScoreBadge } from './WizardShared';

// ─── Step 6 — Review & Submit ─────────────────────────────────────────────────

export function Step6({ risksList, onRemove, t }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full
          bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/50
          px-3 py-1 text-sm font-semibold text-blue-700 dark:text-blue-300"
        >
          <ListChecks className="h-4 w-4" />
          {risksList.length} {t('assessment.risksInReport')}
        </span>
      </div>

      {risksList.length === 0 ? (
        <div
          className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700
          py-12 text-center text-slate-400 dark:text-slate-500 text-sm"
        >
          {t('assessment.noRisksYet')}
        </div>
      ) : (
        <div className="space-y-3">
          {risksList.map((risk, idx) => {
            const iScore = risk.inherentImpact * risk.inherentLikelihood;
            const rScore = risk.residualImpact * risk.residualLikelihood;
            const delta = iScore - rScore;
            const pct = iScore > 0 ? Math.round((delta / iScore) * 100) : 0;
            return (
              <div
                key={risk.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700
                  bg-white dark:bg-slate-800/40 overflow-hidden"
              >
                <div
                  className="flex items-center justify-between px-4 py-3
                  bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700"
                >
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('assessment.riskNo')} #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(risk.id)}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700
                      dark:text-red-400 dark:hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('common.delete')}
                  </button>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                      {t('assessment.scenarioCol')}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {risk.riskScenario || '—'}
                    </p>
                  </div>

                  <div className="sm:col-span-1 flex flex-col gap-2">
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">
                      {t('assessment.inherentCol')} → {t('assessment.residualCol')}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <ScoreBadge score={iScore} size="sm" t={t} />
                      <span className="text-slate-300 dark:text-slate-600 rtl:rotate-180 inline-block">
                        →
                      </span>
                      <ScoreBadge score={rScore} size="sm" t={t} />
                      {delta > 0 && (
                        <span className="text-xs font-medium text-green-600 dark:text-green-400">
                          ↓{pct}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-1">
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                      {t('assessment.decisionCol')}
                    </p>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {t(`assessment.decisions.${risk.riskDecision}`)}
                    </p>
                    {risk.targetDate && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {risk.targetDate}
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
