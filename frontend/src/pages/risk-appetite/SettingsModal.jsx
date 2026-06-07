import { useState } from 'react';
import { Settings, X, Save } from 'lucide-react';

const ENFORCEMENT_OPTIONS = ['warn', 'block', 'notify'];

const DEFAULT_FORM = {
  max_acceptable_score: 9,
  max_residual_score: 6,
  critical_threshold: 20,
  high_threshold: 15,
  medium_threshold: 8,
  max_open_critical: 3,
  max_open_high: 10,
  max_total_open: 50,
  enforcement: 'warn',
  appetite_statement: '',
  appetite_statement_en: '',
  approved_date: '',
  review_date: '',
};

export default function SettingsModal({ appetite, onSave, onClose, t }) {
  const [form, setForm] = useState(() => ({
    ...DEFAULT_FORM,
    ...(appetite
      ? {
          max_acceptable_score: appetite.max_acceptable_score,
          max_residual_score: appetite.max_residual_score,
          critical_threshold: appetite.critical_threshold,
          high_threshold: appetite.high_threshold,
          medium_threshold: appetite.medium_threshold,
          max_open_critical: appetite.max_open_critical,
          max_open_high: appetite.max_open_high,
          max_total_open: appetite.max_total_open,
          enforcement: appetite.enforcement,
          appetite_statement: appetite.appetite_statement || '',
          appetite_statement_en: appetite.appetite_statement_en || '',
          approved_date: appetite.approved_date || '',
          review_date: appetite.review_date || '',
        }
      : {}),
  }));
  const [saving, setSaving] = useState(false);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      alert(err?.response?.data?.detail || JSON.stringify(err?.response?.data) || 'Error saving');
    } finally {
      setSaving(false);
    }
  };

  const ic =
    'w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500';
  const lc = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            {t('appetite.settings')}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Score limits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={lc}>
                {t('appetite.maxAcceptable')}: <strong>{form.max_acceptable_score}</strong>
              </label>
              <input
                type="range"
                min={1}
                max={25}
                value={form.max_acceptable_score}
                onChange={(e) => set('max_acceptable_score', +e.target.value)}
                className="w-full accent-emerald-600"
              />
            </div>
            <div>
              <label className={lc}>
                {t('appetite.maxResidual')}: <strong>{form.max_residual_score}</strong>
              </label>
              <input
                type="range"
                min={1}
                max={25}
                value={form.max_residual_score}
                onChange={(e) => set('max_residual_score', +e.target.value)}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          {/* Level thresholds */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={lc}>{t('appetite.criticalThreshold')}</label>
              <input
                type="number"
                min={1}
                max={25}
                value={form.critical_threshold}
                onChange={(e) => set('critical_threshold', +e.target.value)}
                className={ic}
              />
            </div>
            <div>
              <label className={lc}>{t('appetite.highThreshold')}</label>
              <input
                type="number"
                min={1}
                max={25}
                value={form.high_threshold}
                onChange={(e) => set('high_threshold', +e.target.value)}
                className={ic}
              />
            </div>
            <div>
              <label className={lc}>{t('appetite.mediumThreshold')}</label>
              <input
                type="number"
                min={1}
                max={25}
                value={form.medium_threshold}
                onChange={(e) => set('medium_threshold', +e.target.value)}
                className={ic}
              />
            </div>
          </div>

          {/* Count limits */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={lc}>{t('appetite.maxCritical')}</label>
              <input
                type="number"
                min={0}
                value={form.max_open_critical}
                onChange={(e) => set('max_open_critical', +e.target.value)}
                className={ic}
              />
            </div>
            <div>
              <label className={lc}>{t('appetite.maxHigh')}</label>
              <input
                type="number"
                min={0}
                value={form.max_open_high}
                onChange={(e) => set('max_open_high', +e.target.value)}
                className={ic}
              />
            </div>
            <div>
              <label className={lc}>{t('appetite.maxTotal')}</label>
              <input
                type="number"
                min={0}
                value={form.max_total_open}
                onChange={(e) => set('max_total_open', +e.target.value)}
                className={ic}
              />
            </div>
          </div>

          {/* Enforcement */}
          <div>
            <label className={lc}>{t('appetite.enforcement')}</label>
            <select
              value={form.enforcement}
              onChange={(e) => set('enforcement', e.target.value)}
              className={ic}
            >
              {ENFORCEMENT_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {t(`appetite.${o}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Statements */}
          <div>
            <label className={lc}>{t('appetite.statement')} (AR)</label>
            <textarea
              rows={4}
              value={form.appetite_statement}
              onChange={(e) => set('appetite_statement', e.target.value)}
              className={ic}
              placeholder={t('appetite.noStatement')}
            />
          </div>
          <div>
            <label className={lc}>{t('appetite.statement')} (EN)</label>
            <textarea
              rows={3}
              value={form.appetite_statement_en}
              onChange={(e) => set('appetite_statement_en', e.target.value)}
              className={`${ic} font-mono text-xs`}
              dir="ltr"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lc}>
                {t('appetite.approvedBy')} — {t('common.date') || 'Date'}
              </label>
              <input
                type="date"
                value={form.approved_date}
                onChange={(e) => set('approved_date', e.target.value)}
                className={ic}
              />
            </div>
            <div>
              <label className={lc}>{t('appetite.reviewDate')}</label>
              <input
                type="date"
                value={form.review_date}
                onChange={(e) => set('review_date', e.target.value)}
                className={ic}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {t('common.cancel') || 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? t('common.saving') || 'Saving...' : t('appetite.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
