import React from 'react';
import { severityFor } from './WizardConstants';
import { RatingSelector, RiskMatrix } from './WizardShared';

// ─── Step 3 — Inherent Risk ────────────────────────────────────────────────────

export function Step3({ state, dispatch, t }) {
  const setN = (field) => (val) => dispatch({ field, value: val });
  const score = state.inherentImpact * state.inherentLikelihood;
  const cfg = severityFor(score);

  const impactOpts = [1, 2, 3, 4, 5].map((v) => ({
    value: v,
    short: t(`assessment.impact.${v}.short`),
    sub: t(`assessment.impact.${v}.sub`),
  }));
  const likelihoodOpts = [1, 2, 3, 4, 5].map((v) => ({
    value: v,
    short: t(`assessment.likelihood.${v}.short`),
    sub: t(`assessment.likelihood.${v}.sub`),
  }));

  return (
    <div className="space-y-6">
      <div
        className={`rounded-xl border p-4 flex items-center justify-between gap-4 ${cfg.badgeBg} ${cfg.badgeBorder}`}
      >
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-widest mb-1 ${cfg.badgeText} opacity-70`}
          >
            {t('assessment.inherentScore')}
          </p>
          <p className={`text-3xl font-black ${cfg.badgeText}`}>
            {score}
            <span className="text-base font-medium opacity-60 ms-1">{t('assessment.scoreOf')}</span>
          </p>
        </div>
        <div className="text-end">
          <p
            className={`text-xs font-semibold uppercase tracking-widest mb-1 ${cfg.badgeText} opacity-70`}
          >
            {t('assessment.severityLevel')}
          </p>
          <p className={`text-2xl font-black ${cfg.badgeText}`}>
            {t(`assessment.severity.${cfg.key}`)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <RatingSelector
            label={t('assessment.fields.impactBefore')}
            value={state.inherentImpact}
            onChange={setN('inherentImpact')}
            options={impactOpts}
          />
          <RatingSelector
            label={t('assessment.fields.likelihoodBefore')}
            value={state.inherentLikelihood}
            onChange={setN('inherentLikelihood')}
            options={likelihoodOpts}
          />
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400 self-start">
            {t('assessment.matrix.position')}
          </p>
          <RiskMatrix impact={state.inherentImpact} likelihood={state.inherentLikelihood} t={t} />
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 justify-center">
            {[
              { bk: 'veryLow', cls: 'bg-green-500' },
              { bk: 'low', cls: 'bg-lime-500' },
              { bk: 'moderate', cls: 'bg-yellow-400' },
              { bk: 'high', cls: 'bg-red-500' },
              { bk: 'catastrophic', cls: 'bg-red-950' },
            ].map(({ bk, cls }) => (
              <span
                key={bk}
                className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400"
              >
                <span className={`h-2 w-2 rounded-sm flex-shrink-0 ${cls}`} />
                {t(`assessment.bands.${bk}`)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
