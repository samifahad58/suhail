import React from 'react';
import { RISK_CODES } from './WizardConstants';
import { Field, ScoreBadge, SummaryItem, inputCls, textareaCls } from './WizardShared';

// ─── Step 5 — Treatment ────────────────────────────────────────────────────────

export function Step5({ state, dispatch, reportDetails, t }) {
  const setE = (field) => (e) => dispatch({ field, value: e.target.value });

  const iScore = state.inherentImpact * state.inherentLikelihood;
  const rScore = state.residualImpact * state.residualLikelihood;

  return (
    <div className="space-y-6">
      <Field
        label={t('assessment.fields.suggestedControls')}
        required
        hint={t('assessment.fields.suggestedCtrlHint')}
      >
        <textarea
          rows={4}
          className={textareaCls}
          placeholder="e.g. Deploy SIEM for real-time monitoring, enforce network micro-segmentation…"
          value={state.suggestedControls}
          onChange={setE('suggestedControls')}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label={t('assessment.fields.decision')} required>
          <select className={inputCls} value={state.riskDecision} onChange={setE('riskDecision')}>
            {RISK_CODES.map((k) => (
              <option key={k} value={k}>
                {t(`assessment.decisions.${k}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label={t('assessment.fields.targetDate')}
          required
          hint={t('assessment.fields.targetDateHint')}
        >
          <input
            type="date"
            className={inputCls}
            value={state.targetDate}
            onChange={setE('targetDate')}
          />
        </Field>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="bg-slate-50 dark:bg-slate-800/60 px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {t('assessment.summary')}
          </h4>
        </div>
        <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <SummaryItem
            label={t('assessment.fields.assessmentType')}
            value={t(`assessment.types.${reportDetails.assessmentType}`)}
          />
          <SummaryItem
            label={t('assessment.cyberMemberLbl')}
            value={reportDetails.cyberMemberName || '—'}
          />
          <SummaryItem label={t('asset.owner')} value={reportDetails.assetOwner || '—'} />
          <SummaryItem
            label={t('assessment.deptLbl')}
            value={reportDetails.assetDepartmentName || '—'}
          />
          <SummaryItem
            label={t('assessment.fields.decision')}
            value={t(`assessment.decisions.${state.riskDecision}`)}
          />
          <SummaryItem label={t('assessment.fields.targetDate')} value={state.targetDate || '—'} />

          <div className="col-span-2 sm:col-span-3 border-t border-slate-200 dark:border-slate-700 pt-4 mt-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              {t('assessment.riskScores')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-[10px] text-slate-400 mb-1">{t('assessment.inherent')}</p>
                <ScoreBadge score={iScore} t={t} />
              </div>
              <span className="text-slate-300 dark:text-slate-600 text-xl rtl:rotate-180 inline-block">
                →
              </span>
              <div>
                <p className="text-[10px] text-slate-400 mb-1">{t('assessment.residual')}</p>
                <ScoreBadge score={rScore} t={t} />
              </div>
              {rScore < iScore && (
                <span className="text-xs text-green-600 dark:text-green-400 font-medium ms-1">
                  ↓ {Math.round(((iScore - rScore) / iScore) * 100)}% {t('assessment.reduction')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
