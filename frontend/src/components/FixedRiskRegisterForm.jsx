import React, { useState } from 'react';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';

const FixedRiskRegisterForm = ({ initialData = null, onSubmit, onCancel }) => {
  const { assets, users } = useApp();
  const { isRtl } = useUI();

  // Form state following EXACT Excel field order
  const [formData, setFormData] = useState(
    () =>
      initialData || {
        // 1. Risk Identification
        assets: [],
        associated_threats: '',
        associated_vulnerability: '',
        risk_title: '',
        risk_area: '',
        tactical_risk: '',
        description: '',
        threat_source: '',

        // 2. Inherent Risk Analysis
        inherent_impact: '',
        inherent_likelihood: '',
        inherent_score: null, // read-only, computed
        inherent_evaluation_status: '',

        // 3. Current Control
        current_control_description: '',
        current_control_type: '',
        control_effectiveness: '',

        // 4. Residual Risk Analysis
        residual_impact: '',
        residual_likelihood: '',
        residual_score: null, // read-only, computed
        residual_evaluation_status: '',

        // 5. Risk Assessor
        assessed_by_primary: '',
        assessed_by_secondary: '',

        // 6. Risk Owner
        owner_primary: '',
        owner_secondary: '',

        // 7. Treatment Plan
        action_plan: '',
        treatment_strategy: '',
        treatment_control_type: '',
        start_date: '',

        // 8. Metadata
        risk_unique_id: '',
        due_date: '',
        implementation_status: '',
      }
  );

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleanData = { ...(formData || {}) };
    delete cleanData.inherent_score;
    delete cleanData.residual_score;
    delete cleanData.inherent_level;
    delete cleanData.residual_level;

    try {
      // Call parent's submit handler with clean data
      await onSubmit(cleanData);
    } catch (error) {
      console.error(error);
    }
  };

  // NFCRM Risk Level Badge Colors
  const getRiskLevelBadge = (level) => {
    const levelColors = {
      VL: { bg: 'bg-green-100', text: 'text-green-800', label: 'Very Low' },
      L: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Low' },
      M: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Medium' },
      H: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'High' },
      VH: { bg: 'bg-red-100', text: 'text-red-800', label: 'Very High' },
      EH: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Extreme High' },
      C: { bg: 'bg-red-600', text: 'text-white', label: 'Critical' },
    };

    if (!level) return null;
    return levelColors[level] || null;
  };

  const renderSection = (title, fields) => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2 mb-4">
        {title}
      </h3>
      {fields}
    </div>
  );

  const renderFormField = (
    label,
    name,
    type = 'text',
    required = false,
    options = null,
    multiple = false
  ) => {
    const baseClasses =
      'w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

    return (
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {type === 'select' ? (
          <select
            value={formData[name] || ''}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className={baseClasses}
            required={required}
            multiple={multiple}
          >
            <option value="">Select...</option>
            {options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea
            value={formData[name] || ''}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className={baseClasses}
            rows={3}
            required={required}
          />
        ) : type === 'date' ? (
          <input
            type="date"
            value={formData[name] || ''}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className={baseClasses}
            required={required}
          />
        ) : type === 'number' ? (
          <input
            type="number"
            value={formData[name] || ''}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className={baseClasses}
            required={required}
            min="0"
            max="100"
            step="0.1"
          />
        ) : (
          <input
            type="text"
            value={formData[name] || ''}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className={baseClasses}
            required={required}
          />
        )}
      </div>
    );
  };

  const renderComputedScore = (label, score, level) => {
    const badge = getRiskLevelBadge(level);
    return (
      <div className="bg-slate-100 dark:bg-slate-700 px-3 py-2 rounded-lg">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          {label}
        </label>
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold text-slate-900 dark:text-white">
            {score || 'Not calculated'}
          </div>
          {badge && (
            <span
              className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}
            >
              {badge.label}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${isRtl ? 'rtl' : 'ltr'}`}>
      {/* 1. Risk Identification */}
      {renderSection(
        '1. Risk Identification',
        <>
          {renderFormField(
            'Assets',
            'assets',
            'select',
            false,
            assets?.map((a) => ({ value: a.id, label: a.name })),
            true
          )}
          {renderFormField('Associated Threats', 'associated_threats', 'textarea')}
          {renderFormField('Associated Vulnerability', 'associated_vulnerability', 'textarea')}
          {renderFormField('Risk Title', 'risk_title', 'text', true)}
          {renderFormField('Risk Area', 'risk_area', 'text')}
          {renderFormField('Tactical Risk', 'tactical_risk', 'text')}
          {renderFormField('Description', 'description', 'textarea')}
          {renderFormField('Threat Source', 'threat_source', 'text')}
        </>
      )}

      {/* 2. Inherent Risk Analysis */}
      {renderSection(
        '2. Inherent Risk Analysis',
        <>
          {renderFormField('Inherent Impact', 'inherent_impact', 'select', false, [
            { value: 1, label: '1 - Very Low' },
            { value: 2, label: '2 - Low' },
            { value: 3, label: '3 - Medium' },
            { value: 4, label: '4 - High' },
            { value: 5, label: '5 - Very High' },
          ])}
          {renderFormField('Inherent Likelihood', 'inherent_likelihood', 'select', false, [
            { value: 1, label: '1 - Very Rare' },
            { value: 2, label: '2 - Rare' },
            { value: 3, label: '3 - Possible' },
            { value: 4, label: '4 - Likely' },
            { value: 5, label: '5 - Very Likely' },
          ])}
          {renderComputedScore(
            'Inherent Score (NFCRM Computed)',
            formData.inherent_score,
            formData.inherent_level
          )}
          {renderFormField('Inherent Evaluation Status', 'inherent_evaluation_status', 'text')}
        </>
      )}

      {/* 3. Current Control */}
      {renderSection(
        '3. Current Control',
        <>
          {renderFormField(
            'Current Control Description',
            'current_control_description',
            'textarea'
          )}
          {renderFormField('Current Control Type', 'current_control_type', 'text')}
          {renderFormField('Control Effectiveness (0-100)', 'control_effectiveness', 'number')}
        </>
      )}

      {/* 4. Residual Risk Analysis */}
      {renderSection(
        '4. Residual Risk Analysis',
        <>
          {renderFormField('Residual Impact', 'residual_impact', 'select', false, [
            { value: 1, label: '1 - Very Low' },
            { value: 2, label: '2 - Low' },
            { value: 3, label: '3 - Medium' },
            { value: 4, label: '4 - High' },
            { value: 5, label: '5 - Very High' },
          ])}
          {renderFormField('Residual Likelihood', 'residual_likelihood', 'select', false, [
            { value: 1, label: '1 - Very Rare' },
            { value: 2, label: '2 - Rare' },
            { value: 3, label: '3 - Possible' },
            { value: 4, label: '4 - Likely' },
            { value: 5, label: '5 - Very Likely' },
          ])}
          {renderComputedScore(
            'Residual Score (NFCRM Computed)',
            formData.residual_score,
            formData.residual_level
          )}
          {renderFormField('Residual Evaluation Status', 'residual_evaluation_status', 'text')}
        </>
      )}

      {/* 5. Risk Assessor */}
      {renderSection(
        '5. Risk Assessor',
        <>
          {renderFormField(
            'Assessed By (Primary)',
            'assessed_by_primary',
            'select',
            false,
            users?.map((u) => ({ value: u.id, label: u.full_name }))
          )}
          {renderFormField(
            'Assessed By (Secondary)',
            'assessed_by_secondary',
            'select',
            false,
            users?.map((u) => ({ value: u.id, label: u.full_name }))
          )}
        </>
      )}

      {/* 6. Risk Owner */}
      {renderSection(
        '6. Risk Owner',
        <>
          {renderFormField(
            'Owner (Primary)',
            'owner_primary',
            'select',
            false,
            users?.map((u) => ({ value: u.id, label: u.full_name }))
          )}
          {renderFormField(
            'Owner (Secondary)',
            'owner_secondary',
            'select',
            false,
            users?.map((u) => ({ value: u.id, label: u.full_name }))
          )}
        </>
      )}

      {/* 7. Treatment Plan */}
      {renderSection(
        '7. Treatment Plan',
        <>
          {renderFormField('Action Plan', 'action_plan', 'textarea')}
          {renderFormField('Treatment Strategy', 'treatment_strategy', 'select', false, [
            { value: 'Mitigate', label: 'Mitigate' },
            { value: 'Accept', label: 'Accept' },
            { value: 'Avoid', label: 'Avoid' },
            { value: 'Transfer', label: 'Transfer' },
          ])}
          {renderFormField('Treatment Control Type', 'treatment_control_type', 'text')}
          {renderFormField('Start Date', 'start_date', 'date')}
        </>
      )}

      {/* 8. Metadata */}
      {renderSection(
        '8. Metadata',
        <>
          {renderFormField('Risk ID', 'risk_unique_id', 'text')}
          {renderFormField('Due Date', 'due_date', 'date')}
          {renderFormField('Implementation Status', 'implementation_status', 'text')}
        </>
      )}

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-6 border-t border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Save NFCRM Risk
        </button>
      </div>
    </form>
  );
};

export default FixedRiskRegisterForm;
