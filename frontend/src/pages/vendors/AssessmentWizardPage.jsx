import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Shield,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { PageCard } from '../../components/ui';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';
import { vendorAPI } from '../../services/vendorAPI';

const STEPS = ['info', 'scope', 'security', 'continuity', 'result'];

const BAND_COLORS = {
  critical: 'text-red-600 dark:text-red-400',
  high: 'text-orange-600 dark:text-orange-400',
  medium: 'text-amber-600 dark:text-amber-400',
  low: 'text-emerald-600 dark:text-emerald-400',
};

const BAND_BG = {
  critical: 'bg-red-100 dark:bg-red-900/30',
  high: 'bg-orange-100 dark:bg-orange-900/30',
  medium: 'bg-amber-100 dark:bg-amber-900/30',
  low: 'bg-emerald-100 dark:bg-emerald-900/30',
};

const INITIAL_ANSWERS = {
  processes_pii: false,
  internal_network: false,
  data_classification: 'internal',
  data_volume: 'low',
  has_iso27001: false,
  has_soc2: false,
  recent_pentest: false,
  has_ir_plan: false,
  mfa_enabled: false,
  has_bcp: false,
  has_sla: false,
  has_dpa: false,
  contract_duration: 'medium',
  single_source: false,
  subcontractors: false,
};

export default function AssessmentWizardPage() {
  const { id: vendorId } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useUI();

  const [vendor, setVendor] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [result, setResult] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const v = await vendorAPI.getVendor(vendorId);
      setVendor(v);
      const created = await vendorAPI.createVendorAssessment(vendorId, {
        assessment_type: 'initial',
        status: 'draft',
      });
      setAssessment(created);
      if (v.contracts?.length) {
        setAnswers((prev) => ({
          ...prev,
          has_sla: v.contracts.some((c) => c.has_sla),
          has_dpa: v.contracts.some((c) => c.has_dpa),
        }));
      }
    } catch (err) {
      setError(err?.response?.data?.detail || t('wizard.errors.loadFailed', 'Failed to load'));
    } finally {
      setLoading(false);
    }
  }, [vendorId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (!assessment) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await vendorAPI.submitAssessmentWizard(assessment.id, answers);
      setResult(res);
      setStep(4);
    } catch (err) {
      setError(err?.response?.data?.detail || t('wizard.errors.submitFailed', 'Submit failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;
  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
      </div>
    );
  }

  if (error && !vendor) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      </div>
    );
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  return (
    <div className="space-y-6 p-6">
      <button
        type="button"
        onClick={() => navigate(`/vendors/${vendorId}`)}
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <BackIcon className="h-4 w-4" />
        {t('wizard.backToVendor', 'Back to vendor')}
      </button>

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {t('wizard.title', 'Vendor Risk Assessment')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {vendor?.name} {vendor?.name_ar ? `(${vendor.name_ar})` : ''}
        </p>
      </div>

      {/* Stepper */}
      <div
        className="flex items-center gap-1"
        role="progressbar"
        aria-valuenow={step + 1}
        aria-valuemax={5}
      >
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                i < step
                  ? 'bg-sky-500 text-white'
                  : i === step
                    ? 'bg-sky-100 text-sky-700 ring-2 ring-sky-500 dark:bg-sky-900/40 dark:text-sky-300'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
              }`}
            >
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-0.5 flex-1 rounded ${
                  i < step ? 'bg-sky-500' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Step panels */}
      {step === 0 && (
        <PageCard title={t('wizard.steps.info', 'Vendor Information')}>
          <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label={t('vendors.fields.name', 'Name')} value={vendor?.name} />
            <Field label={t('vendors.fields.type', 'Type')} value={vendor?.vendor_type_display} />
            <Field
              label={t('vendors.fields.criticality', 'Criticality')}
              value={t(`vendors.criticality.${vendor?.criticality}`, vendor?.criticality)}
            />
            <Field
              label={t('vendors.fields.status', 'Status')}
              value={t(`vendors.status.${vendor?.status}`, vendor?.status)}
            />
            <Field
              label={t('vendors.fields.contactName', 'Contact')}
              value={vendor?.primary_contact_name}
            />
            <Field label={t('vendors.fields.country', 'Country')} value={vendor?.country} />
          </dl>
        </PageCard>
      )}

      {step === 1 && (
        <PageCard title={t('wizard.steps.scope', 'Service Scope & Data Classification')}>
          <div className="space-y-5">
            <Toggle
              label={t('wizard.q.processes_pii', 'Does this vendor process personal data (PII)?')}
              checked={answers.processes_pii}
              onChange={(v) => set('processes_pii', v)}
            />
            <Toggle
              label={t(
                'wizard.q.internal_network',
                'Does the vendor have access to the internal network?'
              )}
              checked={answers.internal_network}
              onChange={(v) => set('internal_network', v)}
            />
            <SelectField
              label={t('wizard.q.data_classification', 'Data classification level')}
              value={answers.data_classification}
              onChange={(v) => set('data_classification', v)}
              options={[
                { value: 'public', label: t('wizard.opt.public', 'Public') },
                { value: 'internal', label: t('wizard.opt.internal', 'Internal') },
                { value: 'confidential', label: t('wizard.opt.confidential', 'Confidential') },
                { value: 'restricted', label: t('wizard.opt.restricted', 'Restricted') },
              ]}
              inputClass={inputClass}
            />
            <SelectField
              label={t('wizard.q.data_volume', 'Volume of data handled')}
              value={answers.data_volume}
              onChange={(v) => set('data_volume', v)}
              options={[
                { value: 'none', label: t('wizard.opt.none', 'None') },
                { value: 'low', label: t('wizard.opt.low', 'Low') },
                { value: 'medium', label: t('wizard.opt.medium', 'Medium') },
                { value: 'high', label: t('wizard.opt.high', 'High') },
              ]}
              inputClass={inputClass}
            />
          </div>
        </PageCard>
      )}

      {step === 2 && (
        <PageCard title={t('wizard.steps.security', 'Security Posture')}>
          <div className="space-y-5">
            <Toggle
              label={t('wizard.q.has_iso27001', 'Holds ISO 27001 certification?')}
              checked={answers.has_iso27001}
              onChange={(v) => set('has_iso27001', v)}
            />
            <Toggle
              label={t('wizard.q.has_soc2', 'Holds SOC 2 Type II certification?')}
              checked={answers.has_soc2}
              onChange={(v) => set('has_soc2', v)}
            />
            <Toggle
              label={t(
                'wizard.q.recent_pentest',
                'Penetration test conducted in the last 12 months?'
              )}
              checked={answers.recent_pentest}
              onChange={(v) => set('recent_pentest', v)}
            />
            <Toggle
              label={t('wizard.q.has_ir_plan', 'Has a documented incident response plan?')}
              checked={answers.has_ir_plan}
              onChange={(v) => set('has_ir_plan', v)}
            />
            <Toggle
              label={t('wizard.q.mfa_enabled', 'MFA enabled on all access points?')}
              checked={answers.mfa_enabled}
              onChange={(v) => set('mfa_enabled', v)}
            />
          </div>
        </PageCard>
      )}

      {step === 3 && (
        <PageCard title={t('wizard.steps.continuity', 'Continuity & Contractual')}>
          <div className="space-y-5">
            <Toggle
              label={t('wizard.q.has_bcp', 'Has a business continuity plan (BCP)?')}
              checked={answers.has_bcp}
              onChange={(v) => set('has_bcp', v)}
            />
            <Toggle
              label={t('wizard.q.has_sla', 'Contract includes a clear SLA?')}
              checked={answers.has_sla}
              onChange={(v) => set('has_sla', v)}
            />
            <Toggle
              label={t('wizard.q.has_dpa', 'Signed Data Processing Agreement (DPA)?')}
              checked={answers.has_dpa}
              onChange={(v) => set('has_dpa', v)}
            />
            <SelectField
              label={t('wizard.q.contract_duration', 'Contract duration')}
              value={answers.contract_duration}
              onChange={(v) => set('contract_duration', v)}
              options={[
                { value: 'short', label: t('wizard.opt.short', '< 1 year') },
                { value: 'medium', label: t('wizard.opt.mid', '1–3 years') },
                { value: 'long', label: t('wizard.opt.long', '> 3 years') },
              ]}
              inputClass={inputClass}
            />
            <Toggle
              label={t(
                'wizard.q.single_source',
                'Is this a single-source / sole-supplier dependency?'
              )}
              checked={answers.single_source}
              onChange={(v) => set('single_source', v)}
            />
            <Toggle
              label={t(
                'wizard.q.subcontractors',
                'Does the vendor use subcontractors with data access?'
              )}
              checked={answers.subcontractors}
              onChange={(v) => set('subcontractors', v)}
            />
          </div>
        </PageCard>
      )}

      {step === 4 && result && (
        <PageCard title={t('wizard.steps.result', 'Assessment Result')}>
          <div className="space-y-6">
            {/* Score display */}
            <div
              className={`flex flex-col items-center gap-3 rounded-2xl p-8 ${BAND_BG[result.band]}`}
            >
              <div className={`text-6xl font-black ${BAND_COLORS[result.band]}`}>
                {result.score}
              </div>
              <div
                className={`text-lg font-semibold uppercase tracking-wider ${BAND_COLORS[result.band]}`}
              >
                {t(`wizard.band.${result.band}`, result.band)}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t('wizard.scoreOf', 'Inherent risk score out of 100')}
              </p>
            </div>

            {/* Recommendations */}
            {result.recommendations?.length > 0 && (
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                  <Shield className="h-5 w-5 text-sky-500" />
                  {t('wizard.recommendations', 'Recommendations')}
                </h3>
                <ul className="space-y-2">
                  {result.recommendations.map((rec, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-center">
              <Button onClick={() => navigate(`/vendors/${vendorId}`)}>
                {t('wizard.backToVendor', 'Back to vendor')}
              </Button>
            </div>
          </div>
        </PageCard>
      )}

      {/* Navigation buttons */}
      {step < 4 && (
        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            <PrevIcon className="h-4 w-4 me-1" />
            {t('wizard.prev', 'Previous')}
          </Button>

          {step < 3 ? (
            <Button onClick={() => setStep((s) => s + 1)}>
              {t('wizard.next', 'Next')}
              <NextIcon className="h-4 w-4 ms-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} loading={submitting} variant="primary">
              <Shield className="h-4 w-4 me-1" />
              {t('wizard.submit', 'Calculate Risk Score')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">{value || '—'}</dd>
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50">
      <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
          checked ? 'bg-sky-500' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

function SelectField({ label, value, onChange, options, inputClass }) {
  return (
    <div>
      <label className="mb-1 block text-sm text-slate-700 dark:text-slate-200">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
