import React from 'react';
import { severityFor } from './WizardConstants';
import { Field, RatingSelector, RiskMatrix, textareaCls } from './WizardShared';

// ─── Step 4 — Controls & Residual ─────────────────────────────────────────────

export function Step4({ state, dispatch, t }) {
  const setN = (field) => (val) => dispatch({ field, value: val });
  const setE = (field) => (e) => dispatch({ field, value: e.target.value });

  const iScore = state.inherentImpact * state.inherentLikelihood;
  const rScore = state.residualImpact * state.residualLikelihood;
  const iCfg = severityFor(iScore);
  const rCfg = severityFor(rScore);
  const delta = iScore - rScore;
  const pct = iScore > 0 ? Math.round((delta / iScore) * 100) : 0;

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
      <Field
        label={t('assessment.fields.currentControls')}
        required
        hint={t('assessment.fields.currentControlsHint')}
      >
        <textarea
          rows={4}
          className={textareaCls}
          placeholder="e.g. Endpoint protection (AV/EDR), perimeter firewall, quarterly vulnerability scans…"
          value={state.currentControls}
          onChange={setE('currentControls')}
        />
      </Field>

      <div className="grid grid-cols-3 gap-3">
        <div className={`rounded-xl border p-4 text-center ${iCfg.badgeBg} ${iCfg.badgeBorder}`}>
          <p
            className={`text-[10px] font-semibold uppercase tracking-widest mb-1 opacity-60 ${iCfg.badgeText}`}
          >
            {t('assessment.inherent')}
          </p>
          <p className={`text-2xl font-black ${iCfg.badgeText}`}>{iScore}</p>
          <p className={`text-xs font-semibold mt-0.5 ${iCfg.badgeText}`}>
            {t(`assessment.severity.${iCfg.key}`)}
          </p>
        </div>

        <div className="flex flex-col items-center justify-center gap-1">
          <span className="text-2xl text-slate-400 dark:text-slate-500 rtl:rotate-180 inline-block">
            →
          </span>
          <span
            className={`text-sm font-bold
            ${delta >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}
          >
            {delta >= 0 ? `↓ ${pct}%` : `↑ ${Math.abs(pct)}%`}
          </span>
          <span className="text-[10px] text-slate-400">{t('assessment.reduction')}</span>
        </div>

        <div className={`rounded-xl border p-4 text-center ${rCfg.badgeBg} ${rCfg.badgeBorder}`}>
          <p
            className={`text-[10px] font-semibold uppercase tracking-widest mb-1 opacity-60 ${rCfg.badgeText}`}
          >
            {t('assessment.residual')}
          </p>
          <p className={`text-2xl font-black ${rCfg.badgeText}`}>{rScore}</p>
          <p className={`text-xs font-semibold mt-0.5 ${rCfg.badgeText}`}>
            {t(`assessment.severity.${rCfg.key}`)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <RatingSelector
            label={t('assessment.fields.impactAfter')}
            value={state.residualImpact}
            onChange={setN('residualImpact')}
            options={impactOpts}
          />
          <RatingSelector
            label={t('assessment.fields.likelihoodAfter')}
            value={state.residualLikelihood}
            onChange={setN('residualLikelihood')}
            options={likelihoodOpts}
          />
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400 self-start">
            {t('assessment.matrix.residual')}
          </p>
          <RiskMatrix impact={state.residualImpact} likelihood={state.residualLikelihood} t={t} />
        </div>
      </div>
    </div>
  );
}
