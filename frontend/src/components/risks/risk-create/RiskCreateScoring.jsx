import React from 'react';
import { TrendingUp, Shield, AlertTriangle } from 'lucide-react';
import { getRiskBadgeColor, getRiskLevel, calculateRiskScore } from '../riskHelpers';
import { useUI } from '../../../context/useUI';

export default function RiskCreateScoring({
  modalFormData,
  setModalFormData,
  likelihoods,
  impacts,
}) {
  const { t } = useUI();
  return (
    <>
      {/* Section B: Inherent Risk Analysis */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
          <TrendingUp className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.scoring.inherentTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.inherentLikelihood')}
            </label>
            <select
              value={modalFormData.likelihood || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, likelihood: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.scoring.selectPlaceholder')}</option>
              {likelihoods.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.inherentImpact')}
            </label>
            <select
              value={modalFormData.impact || ''}
              onChange={(e) => setModalFormData((prev) => ({ ...prev, impact: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.scoring.selectPlaceholder')}</option>
              {impacts.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.inherentScore')}
            </label>
            <div
              className={`px-3 py-2 rounded-lg border text-center font-semibold ${getRiskBadgeColor(calculateRiskScore(modalFormData.likelihood, modalFormData.impact))}`}
            >
              {calculateRiskScore(modalFormData.likelihood, modalFormData.impact)} -{' '}
              {
                getRiskLevel(calculateRiskScore(modalFormData.likelihood, modalFormData.impact))
                  .level
              }
            </div>
          </div>
        </div>
      </div>

      {/* Section C: Current Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
          <Shield className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.scoring.controlsTitle')}
          </h3>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.scoring.currentControls')}
          </label>
          <textarea
            value={modalFormData.currentControls || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({ ...prev, currentControls: e.target.value }))
            }
            rows={3}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Section D: Residual Risk Analysis */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
          <AlertTriangle className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.scoring.residualTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.residualLikelihood')}
            </label>
            <select
              value={modalFormData.residualLikelihood || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, residualLikelihood: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.scoring.selectPlaceholder')}</option>
              {likelihoods.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.residualImpact')}
            </label>
            <select
              value={modalFormData.residualImpact || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, residualImpact: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.scoring.selectPlaceholder')}</option>
              {impacts.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.scoring.residualScore')}
            </label>
            <div
              className={`px-3 py-2 rounded-lg border text-center font-semibold ${getRiskBadgeColor(calculateRiskScore(modalFormData.residualLikelihood, modalFormData.residualImpact))}`}
            >
              {calculateRiskScore(modalFormData.residualLikelihood, modalFormData.residualImpact)} -{' '}
              {
                getRiskLevel(
                  calculateRiskScore(modalFormData.residualLikelihood, modalFormData.residualImpact)
                ).level
              }
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
