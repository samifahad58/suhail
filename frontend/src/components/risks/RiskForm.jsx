import React, { useState } from 'react';
import { Save, AlertTriangle } from 'lucide-react';
import { getRiskBadgeClass, RISK_STATUS } from '../../utils/riskConstants';
import { useRiskCalculator } from '../../hooks/useRiskCalculator';
import { useUI } from '../../context/useUI';

/**
 * RiskForm – Add/Edit risk with NFCRM Inherent Risk auto-calculation
 * ----------------------------------------------------------------
 * On change of Likelihood or Impact, Inherent Risk (score + level + color)
 * is computed immediately via calculateRisk(likelihood, impact) per NCA formula.
 * Supports Owner, Due date, and Status (Draft → Assessed → Treated → Closed).
 */
const LIKELIHOOD_OPTIONS = [1, 2, 3, 4, 5];
const IMPACT_OPTIONS = [1, 2, 3, 4, 5];

function RiskForm({ assets = [], formData, onFormChange, onSubmit, submitLabel }) {
  const { t } = useUI();
  const {
    assetId,
    likelihood,
    impact,
    owner,
    dueDate,
    title,
    description,
    currentControls,
    treatmentStrategy,
    threat,
    vulnerability,
    riskArea,
    threatSource,
    residualImpact,
    residualLikelihood,
    treatmentControlType,
    startDate,
    actionPlan,
    assessor,
  } = formData;
  const label = submitLabel ?? t('risks.saveToRegister');

  const [riskUniqueId] = useState(() => `RISK-${Date.now()}`);

  // State for validation
  const [validationErrors, setValidationErrors] = useState({});
  const getRiskLevel = (score) => {
    const s = Number(score) || 0;
    if (s >= 21) return 'Catastrophic';
    if (s >= 16) return 'High';
    if (s >= 10) return 'Moderate';
    if (s >= 4) return 'Low';
    return 'Very Low';
  };

  // Validate form fields
  const validateForm = () => {
    const errors = {};

    // Mandatory fields
    if (!assetId) errors.assetId = 'Asset selection is required';
    if (!title || title.trim() === '') errors.title = 'Risk title is required';
    if (!likelihood) errors.likelihood = 'Likelihood is required';
    if (!impact) errors.impact = 'Impact is required';
    if (!owner || owner.trim() === '') errors.owner = 'Risk owner is required';

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Enhanced form submission with validation
  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit?.();
    }
  };

  // Check if form can be submitted (mandatory fields only)
  const canSubmit = assetId && title?.trim() && likelihood && impact && owner?.trim();

  const { result: inherentRisk } = useRiskCalculator({
    likelihood: likelihood ?? 3,
    impact: impact ?? 3,
  });

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700/50 dark:bg-slate-900/50"
      aria-labelledby="risk-form-heading"
    >
      <h2
        id="risk-form-heading"
        className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100"
      >
        {t('risks.addRisk')}
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Validation Error Summary */}
        {Object.keys(validationErrors).length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">
                Please complete all mandatory fields marked with *
              </span>
            </div>
          </div>
        )}

        {/* 1. Risk Identification Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-blue-700 dark:text-blue-300 border-b border-blue-200 dark:border-blue-800 pb-2">
            Risk Identification (تعريف الخطر) *
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Risk ID <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={riskUniqueId}
                disabled
                className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-slate-600 outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-slate-400"
                aria-label="Risk ID (Auto-generated)"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Asset <span className="text-red-500">*</span>
              </span>
              <select
                value={assetId}
                onChange={(e) => onFormChange({ ...formData, assetId: e.target.value })}
                className={`rounded-lg border px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ${
                  validationErrors.assetId ? 'border-red-500' : 'border-slate-300'
                }`}
                aria-label="Select Asset"
                required
              >
                <option value="">Select Asset</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {validationErrors.assetId && (
                <span className="text-xs text-red-500">{validationErrors.assetId}</span>
              )}
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Risk Title <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={title || ''}
                onChange={(e) => onFormChange({ ...formData, title: e.target.value })}
                placeholder="Enter risk title"
                className={`rounded-lg border px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                  validationErrors.title ? 'border-red-500' : 'border-slate-300'
                }`}
                aria-label="Risk Title"
                required
              />
              {validationErrors.title && (
                <span className="text-xs text-red-500">{validationErrors.title}</span>
              )}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Associated Threats
              </span>
              <input
                type="text"
                value={threat || ''}
                onChange={(e) => onFormChange({ ...formData, threat: e.target.value })}
                placeholder="Describe associated threats"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                aria-label="Associated Threats"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Associated Vulnerability
              </span>
              <input
                type="text"
                value={vulnerability || ''}
                onChange={(e) => onFormChange({ ...formData, vulnerability: e.target.value })}
                placeholder="Describe associated vulnerabilities"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                aria-label="Associated Vulnerability"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Risk Area
              </span>
              <select
                value={riskArea || ''}
                onChange={(e) => onFormChange({ ...formData, riskArea: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Risk Area"
              >
                <option value="">Select Risk Area</option>
                <option value="Technical">Technical</option>
                <option value="Operational">Operational</option>
                <option value="Strategic">Strategic</option>
                <option value="Compliance">Compliance</option>
                <option value="Financial">Financial</option>
                <option value="Reputational">Reputational</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Threat Source
              </span>
              <input
                type="text"
                value={threatSource || ''}
                onChange={(e) => onFormChange({ ...formData, threatSource: e.target.value })}
                placeholder="Identify threat source"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                aria-label="Threat Source"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Description/Risk Statement
            </span>
            <textarea
              value={description || ''}
              onChange={(e) => onFormChange({ ...formData, description: e.target.value })}
              placeholder="Provide detailed risk description"
              rows={3}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              aria-label="Risk Description"
            />
          </label>
        </div>

        {/* 2. Inherent Risk Analysis Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-orange-700 dark:text-orange-300 border-b border-orange-200 dark:border-orange-800 pb-2">
            Inherent Risk Analysis (التقييم المتأصل) *
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Impact <span className="text-red-500">*</span>
              </span>
              <select
                value={impact ?? 3}
                onChange={(e) => onFormChange({ ...formData, impact: Number(e.target.value) })}
                className={`rounded-lg border px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ${
                  validationErrors.impact ? 'border-red-500' : 'border-slate-300'
                }`}
                aria-label="Impact"
                required
              >
                {IMPACT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} -{' '}
                    {n === 1
                      ? 'Very Low'
                      : n === 2
                        ? 'Low'
                        : n === 3
                          ? 'Medium'
                          : n === 4
                            ? 'High'
                            : 'Severe'}
                  </option>
                ))}
              </select>
              {validationErrors.impact && (
                <span className="text-xs text-red-500">{validationErrors.impact}</span>
              )}
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Likelihood <span className="text-red-500">*</span>
              </span>
              <select
                value={likelihood ?? 3}
                onChange={(e) => onFormChange({ ...formData, likelihood: Number(e.target.value) })}
                className={`rounded-lg border px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ${
                  validationErrors.likelihood ? 'border-red-500' : 'border-slate-300'
                }`}
                aria-label="Likelihood"
                required
              >
                {LIKELIHOOD_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} -{' '}
                    {n === 1
                      ? 'Very Rare'
                      : n === 2
                        ? 'Rare'
                        : n === 3
                          ? 'Possible'
                          : n === 4
                            ? 'Likely'
                            : 'Almost Certain'}
                  </option>
                ))}
              </select>
              {validationErrors.likelihood && (
                <span className="text-xs text-red-500">{validationErrors.likelihood}</span>
              )}
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Inherent Score (Auto-calculated)
              </span>
              <div className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${getRiskBadgeClass(inherentRisk.level)}`}
                >
                  {inherentRisk.level} ({inherentRisk.score})
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Score Calculation: {Number(likelihood ?? 3)} × {Number(impact ?? 3)} ={' '}
            {inherentRisk.score}
          </div>
        </div>

        {/* 3. Current Control Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-green-700 dark:text-green-300 border-b border-green-200 dark:border-green-800 pb-2">
            Current Control (الضوابط الحالية)
          </h3>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Current Controls
            </span>
            <textarea
              value={currentControls || ''}
              onChange={(e) => onFormChange({ ...formData, currentControls: e.target.value })}
              placeholder="Describe existing controls and mitigations"
              rows={3}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              aria-label="Current Controls"
            />
          </label>
        </div>

        {/* 4. Residual Risk Analysis Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-purple-700 dark:text-purple-300 border-b border-purple-200 dark:border-purple-800 pb-2">
            Residual Risk Analysis (التقييم المتبقي)
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Residual Impact
              </span>
              <select
                value={residualImpact || impact}
                onChange={(e) =>
                  onFormChange({ ...formData, residualImpact: Number(e.target.value) })
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Residual Impact"
              >
                {IMPACT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} -{' '}
                    {n === 1
                      ? 'Very Low'
                      : n === 2
                        ? 'Low'
                        : n === 3
                          ? 'Medium'
                          : n === 4
                            ? 'High'
                            : 'Severe'}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Residual Likelihood
              </span>
              <select
                value={residualLikelihood || likelihood}
                onChange={(e) =>
                  onFormChange({ ...formData, residualLikelihood: Number(e.target.value) })
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Residual Likelihood"
              >
                {LIKELIHOOD_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} -{' '}
                    {n === 1
                      ? 'Very Rare'
                      : n === 2
                        ? 'Rare'
                        : n === 3
                          ? 'Possible'
                          : n === 4
                            ? 'Likely'
                            : 'Almost Certain'}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Residual Score (Auto-calculated)
              </span>
              <div className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${getRiskBadgeClass(getRiskLevel((residualImpact || impact) * (residualLikelihood || likelihood)))}`}
                >
                  {getRiskLevel((residualImpact || impact) * (residualLikelihood || likelihood))} (
                  {(residualImpact || impact) * (residualLikelihood || likelihood)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Treatment Plan Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-red-700 dark:text-red-300 border-b border-red-200 dark:border-red-800 pb-2">
            Treatment Plan (خطة المعالجة)
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Treatment Strategy
              </span>
              <select
                value={treatmentStrategy || 'Mitigate'}
                onChange={(e) => onFormChange({ ...formData, treatmentStrategy: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Treatment Strategy"
              >
                <option value="Mitigate">Mitigate</option>
                <option value="Transfer">Transfer</option>
                <option value="Avoid">Avoid</option>
                <option value="Accept">Accept</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Treatment Control Type
              </span>
              <select
                value={treatmentControlType || ''}
                onChange={(e) =>
                  onFormChange({ ...formData, treatmentControlType: e.target.value })
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Treatment Control Type"
              >
                <option value="">Select Control Type</option>
                <option value="Preventive">Preventive</option>
                <option value="Detective">Detective</option>
                <option value="Corrective">Corrective</option>
                <option value="Compensating">Compensating</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Start Date
              </span>
              <input
                type="date"
                value={startDate || ''}
                onChange={(e) => onFormChange({ ...formData, startDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Start Date"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Due Date
              </span>
              <input
                type="date"
                value={dueDate || ''}
                onChange={(e) => onFormChange({ ...formData, dueDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                aria-label="Due Date"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Action Plan
            </span>
            <textarea
              value={actionPlan || ''}
              onChange={(e) => onFormChange({ ...formData, actionPlan: e.target.value })}
              placeholder="Describe detailed action plan for risk treatment"
              rows={3}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              aria-label="Action Plan"
            />
          </label>
        </div>

        {/* 6. Ownership Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-indigo-700 dark:text-indigo-300 border-b border-indigo-200 dark:border-indigo-800 pb-2">
            Ownership (الملكية) *
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Risk Assessor
              </span>
              <input
                type="text"
                value={assessor || ''}
                onChange={(e) => onFormChange({ ...formData, assessor: e.target.value })}
                placeholder="Enter risk assessor name"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                aria-label="Risk Assessor"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Risk Owner <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={owner || ''}
                onChange={(e) => onFormChange({ ...formData, owner: e.target.value })}
                placeholder="Enter risk owner name"
                className={`rounded-lg border px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                  validationErrors.owner ? 'border-red-500' : 'border-slate-300'
                }`}
                aria-label="Risk Owner"
                required
              />
              {validationErrors.owner && (
                <span className="text-xs text-red-500">{validationErrors.owner}</span>
              )}
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden />
            {label}
          </button>
        </div>
      </form>
    </section>
  );
}

export default RiskForm;
