import React from 'react';
import { X } from 'lucide-react';
import { bandForScore, getRiskBadgeClass, RISK_LEVELS } from '../../utils/riskConstants';
import { useUI } from '../../context/useUI';
import RiskTimelineStepper from './RiskTimelineStepper';

/**
 * Right-hand detail panel for the selected risk.
 * Shows risk ID, lifecycle stepper, asset/owner, description,
 * inherent/residual scores, status, due date, and treatment strategy.
 */
export default function RiskDetailPanel({
  selectedRisk,
  canPrev,
  canNext,
  selectPrev,
  selectNext,
  setSelectedRiskId,
  copyRiskId,
}) {
  const { t } = useUI();
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-slate-900 dark:text-white">
          {t('riskRegister.detail.details')}
        </div>

        {selectedRisk ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectPrev}
              disabled={!canPrev}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              {t('riskRegister.detail.prev')}
            </button>

            <button
              type="button"
              onClick={selectNext}
              disabled={!canNext}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              {t('riskRegister.detail.next')}
            </button>

            <button
              type="button"
              onClick={() => setSelectedRiskId(null)}
              className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('riskRegister.detail.closeDetails')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {!selectedRisk ? (
        <div className="mt-6 rounded-lg border border-dashed border-slate-200 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {t('riskRegister.detail.selectPrompt')}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {/* Risk ID + title */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('riskRegister.detail.riskLabel')}
            </div>

            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="font-mono text-sm text-sky-700 dark:text-sky-300">
                {selectedRisk.riskId || selectedRisk.id}
              </div>

              <button
                type="button"
                onClick={copyRiskId}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t('riskRegister.detail.copy')}
              </button>
            </div>

            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {selectedRisk.title || '—'}
            </div>
          </div>

          {/* Risk lifecycle stepper */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
            <RiskTimelineStepper status={selectedRisk.status} />
          </div>

          {/* Asset + Owner */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.asset')}
              </div>
              <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {selectedRisk.asset || '—'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.owner')}
              </div>
              <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {selectedRisk.riskOwner || '—'}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('riskRegister.detail.description')}
            </div>
            <div className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
              {selectedRisk.description || '—'}
            </div>
          </div>

          {/* Inherent + Residual scores */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.inherent')}
              </div>
              <div className="mt-1">
                {(() => {
                  const b = bandForScore(selectedRisk.inherentScore);
                  return (
                    <span className={getRiskBadgeClass(b.level)}>
                      {b.level}
                      {b.level !== RISK_LEVELS.NOT_ASSESSED &&
                        ` (${Number(selectedRisk.inherentScore || 0)})`}
                    </span>
                  );
                })()}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.residual')}
              </div>
              <div className="mt-1">
                {(() => {
                  const b = bandForScore(selectedRisk.residualScore);
                  return (
                    <span className={getRiskBadgeClass(b.level)}>
                      {b.level}
                      {b.level !== RISK_LEVELS.NOT_ASSESSED &&
                        ` (${Number(selectedRisk.residualScore || 0)})`}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Status + Due Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.status')}
              </div>
              <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {selectedRisk.status || '—'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('riskRegister.detail.dueDate')}
              </div>
              <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {selectedRisk.dueDate || '—'}
              </div>
            </div>
          </div>

          {/* Treatment */}
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('riskRegister.detail.treatment')}
            </div>
            <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {selectedRisk.treatmentStrategy || '—'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
