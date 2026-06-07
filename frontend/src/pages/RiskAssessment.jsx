import React, { useReducer, useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Check, ListChecks, FileText } from 'lucide-react';
import { PageCard } from '../components/ui';
import Button from '../components/ui/Button';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import { riskRegisterAPI, treatmentAPI, assessmentListAPI } from '../services/api';
import {
  DECISION_MAP,
  WIZARD_DRAFT_KEY,
  STEP_DEFS,
  INITIAL_REPORT,
  INITIAL_DRAFT,
  reportReducer,
  draftReducer,
  Toast,
  Stepper,
  ProgressDots,
  Step1,
  Step2,
  Step3,
  Step4,
  Step5,
  Step6,
  validateStep,
} from './risk-assessment/WizardSteps';
import { AssessmentListPanel } from './risk-assessment/AssessmentList';
import { SuccessScreen } from './risk-assessment/AssessmentSuccess';

export default function RiskAssessment() {
  const { t, isRtl } = useUI();
  const { assets = [] } = useApp();

  const [report, dispatchReport] = useReducer(reportReducer, INITIAL_REPORT);
  const [draft, dispatchDraft] = useReducer(draftReducer, INITIAL_DRAFT);
  const [risksList, setRisksList] = useState([]);

  // view: 'list' shows past assessments; 'wizard' shows the stepper
  const [view, setView] = useState('list');
  const [assessments, setAssessments] = useState([]);
  const [isLoadingAssessments, setIsLoadingAssessments] = useState(false);

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState(null);
  const [draftRestore, setDraftRestore] = useState(null); // parsed draft to restore
  const [autoSaveDone, setAutoSaveDone] = useState(false); // flash indicator
  const autoSaveTimer = useRef(null);
  const autoSaveFadeTimer = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  // ── Debounced auto-save to localStorage ──────────────────────────────────────
  useEffect(() => {
    if (view !== 'wizard' || submitted) return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(
          WIZARD_DRAFT_KEY,
          JSON.stringify({
            report,
            draft,
            risksList,
            step,
            savedAt: new Date().toISOString(),
          })
        );
        setAutoSaveDone(true);
        clearTimeout(autoSaveFadeTimer.current);
        autoSaveFadeTimer.current = setTimeout(() => setAutoSaveDone(false), 2000);
      } catch {
        /* storage quota — ignore */
      }
    }, 800);
    return () => clearTimeout(autoSaveTimer.current);
  }, [report, draft, risksList, step, view, submitted]);

  const showToast = (type, message) => setToast({ type, message });

  const restoreFromDraft = () => {
    if (!draftRestore) return;
    const { report: r, draft: d, risksList: rl, step: s } = draftRestore;
    Object.entries(r || {}).forEach(([field, value]) => dispatchReport({ field, value }));
    Object.entries(d || {}).forEach(([field, value]) => dispatchDraft({ field, value }));
    setRisksList(Array.isArray(rl) ? rl : []);
    setStep(typeof s === 'number' && s >= 1 && s <= 6 ? s : 1);
    setErrors([]);
    setSubmitted(false);
    setDraftRestore(null);
  };

  const discardDraft = () => {
    localStorage.removeItem(WIZARD_DRAFT_KEY);
    dispatchReport({ type: 'RESET' });
    dispatchDraft({ type: 'RESET' });
    setRisksList([]);
    setStep(1);
    setErrors([]);
    setSubmitted(false);
    setDraftRestore(null);
  };

  const fetchAssessments = useCallback(async () => {
    setIsLoadingAssessments(true);
    try {
      const data = await assessmentListAPI.getAll();
      setAssessments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('[RiskAssessment] Failed to load assessments:', err);
      setAssessments([]);
    } finally {
      setIsLoadingAssessments(false);
    }
  }, []);

  useEffect(() => {
    if (view === 'list') fetchAssessments();
  }, [view, fetchAssessments]);

  const goNext = () => {
    const errs = validateStep(step, report, draft, risksList, t);
    if (errs.length) {
      setErrors(errs);
      return;
    }
    setErrors([]);
    setStep((s) => Math.min(6, s + 1));
  };

  const goPrev = () => {
    setErrors([]);
    setStep((s) => Math.max(1, s - 1));
  };

  const addRiskToReport = () => {
    const errs = validateStep(5, report, draft, risksList, t);
    if (errs.length) {
      setErrors(errs);
      return;
    }
    setErrors([]);
    setRisksList((prev) => [...prev, { ...draft, id: Date.now() }]);
    dispatchDraft({ type: 'RESET' });
    setStep(6);
    showToast('success', t('assessment.riskAddedToast'));
  };

  const addAnotherRisk = () => {
    dispatchDraft({ type: 'RESET' });
    setErrors([]);
    setStep(2);
  };

  const removeRisk = (id) => setRisksList((prev) => prev.filter((r) => r.id !== id));

  const handleSubmit = async () => {
    const errs = validateStep(6, report, draft, risksList, t);
    if (errs.length) {
      setErrors(errs);
      return;
    }
    setIsSaving(true);
    setErrors([]);
    try {
      // Generate one batch ID for this entire submission
      const batchId = `ASSESS-${Date.now()}`;

      // POST each risk individually to the already-registered api/risks/ endpoint
      for (let idx = 0; idx < risksList.length; idx++) {
        const r = risksList[idx];
        const scenario = (r.riskScenario || '').trim();

        const riskPayload = {
          // Core required field
          risk_title: scenario.substring(0, 100) || `Risk #${idx + 1} — ${report.assessmentType}`,
          // Context description
          description: [
            `Assessed by: ${report.cyberMemberName}`,
            `Asset Owner: ${report.assetOwner}`,
            `Department:  ${report.assetDepartmentName}`,
            `Date:        ${report.assessmentDate}`,
          ].join('\n'),
          // Wizard step fields (match RiskRegisterCreateSerializer)
          risk_area: report.assessmentType,
          risk_scenario: scenario,
          associated_vulnerability: r.vulnerability,
          vulnerability: r.vulnerability,
          associated_threats: r.threat,
          threat_source: r.threat,
          inherent_impact: r.inherentImpact, // integer 1-5 ✓
          inherent_likelihood: r.inherentLikelihood, // integer 1-5 ✓
          current_control_description: r.currentControls,
          residual_impact: r.residualImpact, // integer 1-5 ✓
          residual_likelihood: r.residualLikelihood, // integer 1-5 ✓
          action_plan: r.suggestedControls,
          treatment_strategy: DECISION_MAP[r.riskDecision] || 'Mitigate',
          due_date: r.targetDate || null,
          assessor: report.cyberMemberName,
          implementation_status: 'Open',
          assets: report.assetId ? [parseInt(report.assetId, 10)] : [],
          // Separates this from the Risk Register + groups the batch
          source: 'assessment',
          assessment_batch: batchId,
        };

        // Create the risk — returns { id, risk_title, ... }
        const created = await riskRegisterAPI.create(riskPayload);

        // Create TreatmentPlan when suggested controls + target date are provided
        if (r.suggestedControls && r.targetDate && created?.id) {
          try {
            await treatmentAPI.createTreatment({
              risk: created.id,
              action_item: r.suggestedControls.substring(0, 255),
              deadline: r.targetDate,
              status: 'Pending',
            });
          } catch (tpErr) {
            // TreatmentPlan failure must not roll back the saved risk
            console.warn('[RiskAssessment] TreatmentPlan creation skipped:', tpErr?.response?.data);
          }
        }
      }

      // Pre-load list so it's ready when user navigates back
      localStorage.removeItem(WIZARD_DRAFT_KEY);
      fetchAssessments();
      setSubmitted(true);
    } catch (err) {
      const serverDetail =
        err?.response?.data?.detail ||
        JSON.stringify(err?.response?.data) ||
        err?.message ||
        'Unknown error';
      console.error('[RiskAssessment] Submit failed:', {
        status: err?.response?.status,
        url: err?.config?.url,
        payload: err?.config?.data,
        server: serverDetail,
      });
      showToast('error', t('assessment.submitError'));
    } finally {
      setIsSaving(false);
    }
  };

  // Start wizard — check for an existing auto-saved draft first
  const handleStartWizard = () => {
    try {
      const raw = localStorage.getItem(WIZARD_DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.savedAt) {
          setDraftRestore(saved);
          setView('wizard');
          return;
        }
      }
    } catch {
      /* malformed JSON — ignore */
    }
    // No draft — fresh start
    dispatchReport({ type: 'RESET' });
    dispatchDraft({ type: 'RESET' });
    setRisksList([]);
    setStep(1);
    setErrors([]);
    setSubmitted(false);
    setView('wizard');
  };

  // After SuccessScreen "Start New Assessment" → go back to list (already refreshed)
  const handleReset = () => {
    localStorage.removeItem(WIZARD_DRAFT_KEY);
    dispatchReport({ type: 'RESET' });
    dispatchDraft({ type: 'RESET' });
    setRisksList([]);
    setStep(1);
    setErrors([]);
    setSubmitted(false);
    setView('list');
  };

  // ── List view (default) ────────────────────────────────────────────────────
  if (view === 'list') {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <AssessmentListPanel
          assessments={assessments}
          isLoading={isLoadingAssessments}
          onCreateNew={handleStartWizard}
          onDelete={(batchId) => setAssessments((prev) => prev.filter((b) => b.batch !== batchId))}
          t={t}
        />
      </>
    );
  }

  // ── Success screen (wizard submitted) ──────────────────────────────────────
  if (submitted) {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <div className="max-w-4xl mx-auto">
          <PageCard>
            <SuccessScreen
              risksList={risksList}
              reportData={report}
              t={t}
              onReset={handleReset}
              onViewRegister={handleReset}
            />
          </PageCard>
        </div>
      </>
    );
  }

  // ── Draft restore prompt ────────────────────────────────────────────────────
  if (draftRestore) {
    const savedDate = (() => {
      try {
        return new Date(draftRestore.savedAt).toLocaleString();
      } catch {
        return '';
      }
    })();
    const savedRisks = draftRestore.risksList?.length ?? 0;
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <div className="max-w-4xl mx-auto">
          <PageCard>
            <div className="flex flex-col items-center text-center py-12 px-4 gap-5">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full
                bg-blue-100 dark:bg-blue-900/30 ring-4 ring-blue-50 dark:ring-blue-900/10"
              >
                <FileText className="h-7 w-7 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {t('assessment.draft.restoreTitle')}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t('assessment.draft.restoreDesc')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{savedDate}</p>
                {savedRisks > 0 && (
                  <p
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium
                    text-blue-600 dark:text-blue-400"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    {savedRisks} {t('assessment.risksInReport')}
                  </p>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mt-2">
                <Button variant="primary" size="lg" onClick={restoreFromDraft}>
                  {t('assessment.draft.restore')}
                </Button>
                <Button variant="outline" size="lg" onClick={discardDraft}>
                  {t('assessment.draft.discard')}
                </Button>
              </div>
            </div>
          </PageCard>
        </div>
      </>
    );
  }

  const panels = {
    1: <Step1 state={report} dispatch={dispatchReport} assets={assets} t={t} />,
    2: <Step2 state={draft} dispatch={dispatchDraft} t={t} />,
    3: <Step3 state={draft} dispatch={dispatchDraft} t={t} />,
    4: <Step4 state={draft} dispatch={dispatchDraft} t={t} />,
    5: <Step5 state={draft} dispatch={dispatchDraft} reportDetails={report} t={t} />,
    6: <Step6 risksList={risksList} onRemove={removeRisk} t={t} />,
  };

  const stepKey = STEP_DEFS[step - 1].key;

  /* Navigation bar — varies by step */
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const navBar = (() => {
    if (step === 6) {
      return (
        <div
          className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-700/60
          flex items-center justify-between gap-3"
        >
          <Button variant="outline" onClick={addAnotherRisk}>
            <PrevIcon className="h-4 w-4 me-1" />
            {t('assessment.addAnother')}
          </Button>
          <Button
            variant="success"
            onClick={handleSubmit}
            loading={isSaving}
            disabled={risksList.length === 0}
          >
            <Check className="h-4 w-4 me-1.5" />
            {isSaving ? t('assessment.submitting') : t('assessment.submitAssessment')}
          </Button>
        </div>
      );
    }

    if (step === 5) {
      return (
        <div
          className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-700/60
          flex items-center justify-between"
        >
          <Button variant="outline" onClick={goPrev}>
            <PrevIcon className="h-4 w-4 me-1" />
            {t('assessment.prev')}
          </Button>
          <ProgressDots step={step} />
          <Button variant="primary" onClick={addRiskToReport}>
            <Check className="h-4 w-4 me-1.5" />
            {t('assessment.addRisk')}
          </Button>
        </div>
      );
    }

    return (
      <div
        className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-700/60
        flex items-center justify-between"
      >
        <Button variant="outline" onClick={goPrev} disabled={step === 1}>
          <PrevIcon className="h-4 w-4 me-1" />
          {t('assessment.prev')}
        </Button>
        <ProgressDots step={step} />
        <Button variant="primary" onClick={goNext}>
          {t('assessment.next')}
          <NextIcon className="h-4 w-4 ms-1" />
        </Button>
      </div>
    );
  })();

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {t('assessment.pageTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
              <span>
                {t('assessment.pageSubtitle')} · {step} / {STEP_DEFS.length}
              </span>
              {risksList.length > 0 && (
                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                  <ListChecks className="h-3.5 w-3.5" />
                  {risksList.length} {t('assessment.risksInReport')}
                </span>
              )}
              {autoSaveDone && (
                <span
                  className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400
                  transition-opacity duration-500"
                >
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  {t('assessment.draft.savedIndicator')}
                </span>
              )}
            </p>
          </div>
          <button
            onClick={() => setView('list')}
            className="shrink-0 text-sm text-slate-500 hover:text-blue-600 dark:hover:text-blue-400
              flex items-center gap-1 transition-colors pt-1"
          >
            <ChevronLeft className="h-4 w-4" />
            {t('assessment.listTitle')}
          </button>
        </div>

        <PageCard>
          <Stepper current={step} t={t} />

          <div className="mb-6 pb-5 border-b border-slate-100 dark:border-slate-700/60">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t(`assessment.stepTitles.${stepKey}`)}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t(`assessment.stepSubtitles.${stepKey}`)}
            </p>
          </div>

          {errors.length > 0 && (
            <div
              className="mb-6 rounded-lg border border-red-200 dark:border-red-800/50
              bg-red-50 dark:bg-red-900/20 p-4"
            >
              <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
                {t('assessment.validate.fixErrors')}
              </p>
              <ul className="space-y-1">
                {errors.map((e, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400"
                  >
                    <span className="mt-0.5 shrink-0">•</span>
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>{panels[step]}</div>

          {navBar}
        </PageCard>
      </div>
    </>
  );
}
