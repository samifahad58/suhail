import React from 'react';
import { useUI } from '../../context/useUI';
import { mapRuleFieldLabel, mapRuleOpLabel } from './riskHelpers';

/**
 * Advanced filter rule builder panel.
 * Shown/hidden by the "Advanced" toggle in RiskFilterBar.
 */
export default function RiskAdvancedFilters({
  filterCombinator,
  setFilterCombinator,
  filterRules,
  statusOptions,
  safeAssets,
  ownerOptions,
  addFilterRule,
  clearRules,
  updateRule,
  removeRule,
}) {
  const { t } = useUI();

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
      {/* Rule logic + add/clear actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('riskRegister.advanced.ruleLogic')}
          </div>
          <select
            value={filterCombinator}
            onChange={(e) => setFilterCombinator(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="and">{t('riskRegister.advanced.and')}</option>
            <option value="or">{t('riskRegister.advanced.or')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addFilterRule}
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500"
          >
            {t('riskRegister.advanced.addRule')}
          </button>
          <button
            type="button"
            onClick={clearRules}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('riskRegister.advanced.clearRules')}
          </button>
        </div>
      </div>

      {/* Rule rows */}
      <div className="mt-3 space-y-2">
        {!filterRules.length ? (
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {t('riskRegister.advanced.noRules')}
          </div>
        ) : (
          filterRules.map((rule) => (
            <div
              key={rule.id}
              className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900 sm:grid-cols-[170px_140px_1fr_60px]"
            >
              {/* Field */}
              <select
                value={rule.field}
                onChange={(e) => updateRule(rule.id, { field: e.target.value, value: '' })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="status">{t('riskRegister.advanced.fields.status')}</option>
                <option value="asset">{t('riskRegister.advanced.fields.asset')}</option>
                <option value="owner">{t('riskRegister.advanced.fields.owner')}</option>
                <option value="level">{t('riskRegister.advanced.fields.level')}</option>
                <option value="score">{t('riskRegister.advanced.fields.score')}</option>
                <option value="title">{t('riskRegister.advanced.fields.title')}</option>
                <option value="due">{t('riskRegister.advanced.fields.due')}</option>
              </select>

              {/* Operator */}
              <select
                value={rule.op}
                onChange={(e) => updateRule(rule.id, { op: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {rule.field === 'score' ? (
                  <>
                    <option value="gte">{t('riskRegister.advanced.ops.gte')}</option>
                    <option value="lte">{t('riskRegister.advanced.ops.lte')}</option>
                    <option value="eq">{t('riskRegister.advanced.ops.eq')}</option>
                    <option value="neq">{t('riskRegister.advanced.ops.neq')}</option>
                  </>
                ) : rule.field === 'due' ? (
                  <>
                    <option value="before">{t('riskRegister.advanced.ops.before')}</option>
                    <option value="after">{t('riskRegister.advanced.ops.after')}</option>
                    <option value="eq">{t('riskRegister.advanced.ops.eq')}</option>
                    <option value="neq">{t('riskRegister.advanced.ops.neq')}</option>
                  </>
                ) : rule.field === 'title' ? (
                  <>
                    <option value="contains">{t('riskRegister.advanced.ops.contains')}</option>
                    <option value="eq">{t('riskRegister.advanced.ops.eq')}</option>
                    <option value="neq">{t('riskRegister.advanced.ops.neq')}</option>
                  </>
                ) : (
                  <>
                    <option value="eq">{t('riskRegister.advanced.ops.eq')}</option>
                    <option value="neq">{t('riskRegister.advanced.ops.neq')}</option>
                    <option value="contains">{t('riskRegister.advanced.ops.contains')}</option>
                  </>
                )}
              </select>

              {/* Value */}
              {rule.field === 'status' ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value="">{t('riskRegister.advanced.any')}</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : rule.field === 'asset' ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value="">{t('riskRegister.advanced.any')}</option>
                  {safeAssets.map((a) => (
                    <option key={a.id} value={a.name || String(a.id)}>
                      {a.name}
                    </option>
                  ))}
                </select>
              ) : rule.field === 'owner' ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value="">{t('riskRegister.advanced.any')}</option>
                  {ownerOptions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : rule.field === 'level' ? (
                <select
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value="">{t('riskRegister.advanced.any')}</option>
                  {[
                    ['Very Low', t('riskRegister.levels.veryLow')],
                    ['Low', t('riskRegister.levels.low')],
                    ['Medium', t('riskRegister.levels.medium')],
                    ['High', t('riskRegister.levels.high')],
                    ['Severe', t('riskRegister.levels.severe')],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  type={rule.field === 'score' ? 'number' : rule.field === 'due' ? 'date' : 'text'}
                  placeholder={t('riskRegister.advanced.value')}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              )}

              {/* Remove */}
              <button
                type="button"
                onClick={() => removeRule(rule.id)}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"
              >
                X
              </button>
            </div>
          ))
        )}
      </div>

      {/* Active-rule chip strip */}
      {filterRules.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {filterRules
            .filter((r) => r?.field && r?.op)
            .map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => removeRule(r.id)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                title={t('riskRegister.advanced.removeRule')}
              >
                <span>
                  {mapRuleFieldLabel(r.field, t)} {mapRuleOpLabel(r.op, t)}{' '}
                  {String(r.value || t('riskRegister.advanced.any'))}
                </span>
                <span className="text-slate-400">×</span>
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );
}
