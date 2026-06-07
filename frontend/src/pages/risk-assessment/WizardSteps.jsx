/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { Check } from 'lucide-react';
import { STEP_DEFS } from './WizardConstants';

// ─── Re-exports so existing consumers keep one import point ───────────────────
export {
  DECISION_MAP,
  WIZARD_DRAFT_KEY,
  STEP_DEFS,
  TYPE_KEYS,
  RISK_CODES,
  INITIAL_REPORT,
  INITIAL_DRAFT,
  reportReducer,
  draftReducer,
  severityFor,
} from './WizardConstants';

export {
  Toast,
  ScoreBadge,
  RiskMatrix,
  RatingSelector,
  Field,
  inputCls,
  textareaCls,
  SummaryItem,
} from './WizardShared';

export { Step1 } from './StepBasicInfo';
export { Step2 } from './StepIdentification';
export { Step3 } from './StepInherentRisk';
export { Step4 } from './StepControls';
export { Step5 } from './StepTreatment';
export { Step6 } from './StepReview';

// ─── Stepper ──────────────────────────────────────────────────────────────────

export function Stepper({ current, t }) {
  return (
    <nav aria-label="Assessment progress" className="mb-8">
      <ol className="flex items-start">
        {STEP_DEFS.map((step, idx) => {
          const done = current > step.id;
          const active = current === step.id;
          const { Icon } = step;
          return (
            <React.Fragment key={step.id}>
              <li className="flex flex-col items-center flex-1 min-w-0">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2
                  transition-all duration-200 shrink-0
                  ${
                    done
                      ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-200 dark:shadow-blue-900/30'
                      : active
                        ? 'border-blue-600 bg-white dark:bg-slate-900 text-blue-600'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-400'
                  }`}
                >
                  {done ? (
                    <Check className="h-5 w-5" strokeWidth={2.5} />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>
                <span
                  className={`mt-2 text-[10px] sm:text-xs font-medium text-center leading-tight
                  max-w-[64px] sm:max-w-[80px] px-0.5
                  ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : done
                        ? 'text-slate-600 dark:text-slate-400'
                        : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {t(`assessment.steps.${step.key}`)}
                </span>
              </li>
              {idx < STEP_DEFS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mt-5 mx-1 transition-colors duration-300
                  ${done ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

// ─── Validation ───────────────────────────────────────────────────────────────

export function validateStep(step, reportState, draftState, risksList, t) {
  const errs = [];
  if (step === 1) {
    if (!reportState.cyberMemberName.trim()) errs.push(t('assessment.validate.cyberMember'));
    if (!reportState.assetOwner.trim()) errs.push(t('assessment.validate.assetOwner'));
    if (!reportState.assetDepartmentName.trim()) errs.push(t('assessment.validate.assetDept'));
  }
  if (step === 2) {
    if (!draftState.riskScenario.trim()) errs.push(t('assessment.validate.riskScenario'));
    if (!draftState.vulnerability.trim()) errs.push(t('assessment.validate.vulnerability'));
    if (!draftState.threat.trim()) errs.push(t('assessment.validate.threat'));
  }
  if (step === 5) {
    if (!draftState.suggestedControls.trim()) errs.push(t('assessment.validate.suggestedControls'));
    if (!draftState.targetDate) errs.push(t('assessment.validate.targetDate'));
  }
  if (step === 6) {
    if (risksList.length === 0) errs.push(t('assessment.validate.noRisks'));
  }
  return errs;
}

// ─── Success screen ───────────────────────────────────────────────────────────

export function ProgressDots({ step }) {
  return (
    <div className="hidden sm:flex items-center gap-1.5">
      {STEP_DEFS.map((s) => (
        <div
          key={s.id}
          className={`rounded-full transition-all duration-300 ${
            s.id === step
              ? 'w-4 h-1.5 bg-blue-600'
              : s.id < step
                ? 'w-1.5 h-1.5 bg-blue-300 dark:bg-blue-700'
                : 'w-1.5 h-1.5 bg-slate-300 dark:bg-slate-600'
          }`}
        />
      ))}
    </div>
  );
}

// ─── Assessment List Panel ────────────────────────────────────────────────────
