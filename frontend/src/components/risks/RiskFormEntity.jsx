import React, { useMemo } from 'react';
import { Save } from 'lucide-react';
import { getRiskBadgeClass, RISK_STATUS } from '../../utils/riskConstants';
import { useRiskCalculator } from '../../hooks/useRiskCalculator';
import { useUI } from '../../context/useUI';
import {
  RISK_TAXONOMY,
  THREAT_SOURCES,
  TREATMENT_STRATEGIES,
  IMPACT_CATEGORIES,
  ASSET_DEPARTMENTS,
} from '../../data/mockData';

/**
 * Entity RiskFormEntity – Add/Edit risk with Asset-First calculation
 * ----------------------------------------------------------------
 * Uses Enterprise Risk Framework taxonomy and real data from uploaded files
 * Asset-First: Inherent Risk = Likelihood * Max(CIA)
 * Supports full Enterprise data structure including taxonomy, threat sources, and treatment strategies
 */
const CIA_OPTIONS = [1, 2, 3, 4, 5];

const CIA_LEVEL_KEYS = {
  1: 'riskForm.ciaLevels.veryLow',
  2: 'riskForm.ciaLevels.low',
  3: 'riskForm.ciaLevels.medium',
  4: 'riskForm.ciaLevels.high',
  5: 'riskForm.ciaLevels.severe',
};

const LIKELIHOOD_LEVEL_KEYS = {
  1: 'riskForm.likelihoodLevels.veryRare',
  2: 'riskForm.likelihoodLevels.rare',
  3: 'riskForm.likelihoodLevels.possible',
  4: 'riskForm.likelihoodLevels.likely',
  5: 'riskForm.likelihoodLevels.almostCertain',
};

function RiskFormEntity({
  assets = [],
  library = [],
  formData,
  onFormChange,
  onSubmit,
  submitLabel,
}) {
  const { t } = useUI();
  const {
    assetId,
    libId,
    likelihood = 3,
    ciaConfidentiality = 3,
    ciaIntegrity = 3,
    ciaAvailability = 3,
    threatSource,
    impactCategory,
    riskTaxonomyL1,
    riskTaxonomyL2,
    tacticalRisk,
    treatmentStrategy,
    owner,
    dueDate,
    status,
  } = formData;

  const label = submitLabel ?? t('risks.saveToRegister');

  // Asset-First calculation: Inherent Risk = Likelihood * Max(CIA)
  const maxCIA = Math.max(ciaConfidentiality, ciaIntegrity, ciaAvailability);
  const { result: inherentRiskResult } = useRiskCalculator({ likelihood, impact: maxCIA });
  const inherentRisk = { ...inherentRiskResult, maxCIA };

  const likelihoodOptions = useMemo(
    () => [1, 2, 3, 4, 5].map((v) => ({ value: v, label: t(LIKELIHOOD_LEVEL_KEYS[v]) })),
    [t]
  );

  // Get taxonomy options based on selection
  const getTaxonomyL2Options = (l1) => {
    if (!l1 || !RISK_TAXONOMY.LEVEL_1[l1]) return [];
    return Object.keys(RISK_TAXONOMY.LEVEL_1[l1]);
  };

  const getTacticalRiskOptions = (l1, l2) => {
    if (!l1 || !l2 || !RISK_TAXONOMY.LEVEL_1[l1]?.[l2]) return [];
    return RISK_TAXONOMY.LEVEL_1[l1][l2];
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.();
  };

  const canSubmit = assetId && libId && riskTaxonomyL1 && riskTaxonomyL2 && tacticalRisk;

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
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Asset Selection */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskRegister.identification.assetLabel')} *
            </span>
            <select
              value={assetId || ''}
              onChange={(e) => onFormChange('assetId', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              <option value="">{t('riskRegister.identification.assetPlaceholder')}</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name} ({asset.category} - {asset.criticality})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.library')} *
            </span>
            <select
              value={libId || ''}
              onChange={(e) => onFormChange('libId', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              <option value="">{t('riskForm.fields.libraryPlaceholder')}</option>
              {library.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.threat} ({item.category})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskRegister.identification.threatSource')} *
            </span>
            <select
              value={threatSource || ''}
              onChange={(e) => onFormChange('threatSource', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              <option value="">{t('riskForm.fields.threatSourcePlaceholder')}</option>
              {THREAT_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.impactCategory')} *
            </span>
            <select
              value={impactCategory || ''}
              onChange={(e) => onFormChange('impactCategory', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              <option value="">{t('riskForm.fields.impactCategoryPlaceholder')}</option>
              {IMPACT_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Entity Risk Taxonomy */}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.taxonomyL1')} *
            </span>
            <select
              value={riskTaxonomyL1 || ''}
              onChange={(e) => onFormChange('riskTaxonomyL1', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              <option value="">{t('riskForm.fields.taxonomyL1Placeholder')}</option>
              {Object.keys(RISK_TAXONOMY.LEVEL_1).map((l1) => (
                <option key={l1} value={l1}>
                  {l1}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.taxonomyL2')} *
            </span>
            <select
              value={riskTaxonomyL2 || ''}
              onChange={(e) => onFormChange('riskTaxonomyL2', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
              disabled={!riskTaxonomyL1}
            >
              <option value="">{t('riskForm.fields.taxonomyL2Placeholder')}</option>
              {getTaxonomyL2Options(riskTaxonomyL1).map((l2) => (
                <option key={l2} value={l2}>
                  {l2}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.tacticalRisk')} *
            </span>
            <select
              value={tacticalRisk || ''}
              onChange={(e) => onFormChange('tacticalRisk', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
              disabled={!riskTaxonomyL1 || !riskTaxonomyL2}
            >
              <option value="">{t('riskForm.fields.tacticalRiskPlaceholder')}</option>
              {getTacticalRiskOptions(riskTaxonomyL1, riskTaxonomyL2).map((tactical) => (
                <option key={tactical} value={tactical}>
                  {tactical}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Asset CIA Values */}
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.confidentiality')} *
            </span>
            <select
              value={ciaConfidentiality || ''}
              onChange={(e) => onFormChange('ciaConfidentiality', Number(e.target.value))}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              {CIA_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} - {t(CIA_LEVEL_KEYS[value])}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.integrity')} *
            </span>
            <select
              value={ciaIntegrity || ''}
              onChange={(e) => onFormChange('ciaIntegrity', Number(e.target.value))}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              {CIA_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} - {t(CIA_LEVEL_KEYS[value])}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.availability')} *
            </span>
            <select
              value={ciaAvailability || ''}
              onChange={(e) => onFormChange('ciaAvailability', Number(e.target.value))}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              {CIA_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} - {t(CIA_LEVEL_KEYS[value])}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.likelihood')} *
            </span>
            <select
              value={likelihood || ''}
              onChange={(e) => onFormChange('likelihood', Number(e.target.value))}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              {likelihoodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskForm.fields.treatmentStrategy')} *
            </span>
            <select
              value={treatmentStrategy || ''}
              onChange={(e) => onFormChange('treatmentStrategy', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
              required
            >
              {TREATMENT_STRATEGIES.map((strategy) => (
                <option key={strategy.value} value={strategy.value}>
                  {strategy.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Risk Calculation Display */}
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            {t('riskForm.calculation.title')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">
                {t('riskForm.calculation.maxCia')}
              </span>
              <span className="font-bold text-slate-900 dark:text-white">
                {inherentRisk.maxCIA}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">
                {t('riskForm.calculation.likelihood')}
              </span>
              <span className="font-bold text-slate-900 dark:text-white">{likelihood}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">
                {t('riskForm.calculation.inherentScore')}
              </span>
              <span
                className={`font-bold px-2 py-1 rounded ${getRiskBadgeClass(inherentRisk.level)}`}
              >
                {inherentRisk.score} - {inherentRisk.severity}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {t('riskForm.calculation.formula')}
          </div>
        </div>

        {/* Additional Fields */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskRegister.detail.owner')}
            </span>
            <input
              type="text"
              value={owner || ''}
              onChange={(e) => onFormChange('owner', e.target.value)}
              placeholder={t('riskForm.fields.ownerPlaceholder')}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('riskRegister.treatment.dueDate')}
            </span>
            <input
              type="date"
              value={dueDate || ''}
              onChange={(e) => onFormChange('dueDate', e.target.value)}
              className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
            />
          </label>
        </div>

        {/* Status */}
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('riskRegister.detail.status')}
          </span>
          <select
            value={status || RISK_STATUS.DRAFT}
            onChange={(e) => onFormChange('status', e.target.value)}
            className="mt-1 block w-full rounded-md border-slate-300 shadow-sm px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
          >
            <option value={RISK_STATUS.DRAFT}>{t('riskRegister.bulkStatuses.draft')}</option>
            <option value={RISK_STATUS.ASSESSED}>{t('riskRegister.bulkStatuses.assessed')}</option>
            <option value={RISK_STATUS.TREATED}>{t('riskForm.statuses.treated')}</option>
            <option value={RISK_STATUS.CLOSED}>{t('riskRegister.bulkStatuses.closed')}</option>
          </select>
        </label>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Save className="h-4 w-4" />
            {label}
          </button>
        </div>
      </form>
    </section>
  );
}

export default RiskFormEntity;
