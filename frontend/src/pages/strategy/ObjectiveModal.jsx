// ObjectiveModal for StrategyPage
import { useState } from 'react';
import { Target, Plus, Loader2, X, Save } from 'lucide-react';
import { useUI } from '../../context/useUI';

export function ObjectiveModal({ mode, obj, users, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';

  const [form, setForm] = useState({
    title: obj?.title ?? '',
    title_en: obj?.title_en ?? '',
    description: obj?.description ?? '',
    status: obj?.status ?? 'on_track',
    priority: obj?.priority ?? 'medium',
    progress: obj?.progress ?? 0,
    target_date: obj?.target_date ?? '',
    owner: obj?.owner ?? '',
    kpis: Array.isArray(obj?.kpis) ? obj.kpis : [],
    order: obj?.order ?? 0,
  });
  const [kpiInput, setKpiInput] = useState('');
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = t('strategyPage.errTitleRequired');
    return errs;
  };

  const addKpi = () => {
    const kpi = kpiInput.trim();
    if (kpi && !form.kpis.includes(kpi)) {
      set('kpis', [...form.kpis, kpi]);
    }
    setKpiInput('');
  };

  const removeKpi = (idx) => {
    set(
      'kpis',
      form.kpis.filter((_, i) => i !== idx)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave({
      title: form.title.trim(),
      title_en: form.title_en.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      progress: Number(form.progress),
      target_date: form.target_date || null,
      owner: form.owner || null,
      kpis: form.kpis,
      order: Number(form.order),
    });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-xl p-6 border dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Target size={18} className="text-sky-500" />
            {mode === 'add' ? t('strategyPage.addObjective') : t('strategyPage.editObjective')}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('strategyPage.titleField')} *
            </label>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.title ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
            />
            {errors.title && <p className="text-xs text-red-500 mt-0.5">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('strategyPage.titleEnField')}
            </label>
            <input
              value={form.title_en}
              onChange={(e) => set('title_en', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('strategyPage.descriptionField')}
            </label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {t('strategyPage.priorityField')}
              </label>
              <select
                value={form.priority}
                onChange={(e) => set('priority', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="high">{t('strategyPage.priorityHigh')}</option>
                <option value="medium">{t('strategyPage.priorityMedium')}</option>
                <option value="low">{t('strategyPage.priorityLow')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {t('strategyPage.statusField')}
              </label>
              <select
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="on_track">{t('strategyPage.statusOnTrack')}</option>
                <option value="at_risk">{t('strategyPage.statusAtRisk')}</option>
                <option value="behind">{t('strategyPage.statusBehind')}</option>
                <option value="completed">{t('strategyPage.statusCompleted')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('strategyPage.progressField')}:{' '}
              <span className="text-sky-600 font-bold">{form.progress}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={form.progress}
              onChange={(e) => set('progress', e.target.value)}
              className="w-full accent-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {t('strategyPage.targetDateField')}
              </label>
              <input
                type="date"
                value={form.target_date}
                onChange={(e) => set('target_date', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {t('strategyPage.ownerField')}
              </label>
              <select
                value={form.owner ?? ''}
                onChange={(e) => set('owner', e.target.value || null)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="">{t('strategyPage.noOwner')}</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('strategyPage.kpisField')}
            </label>
            <div className="flex gap-2">
              <input
                value={kpiInput}
                onChange={(e) => setKpiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addKpi();
                  }
                }}
                placeholder={t('strategyPage.kpiPlaceholder')}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              />
              <button
                type="button"
                onClick={addKpi}
                className="px-3 py-2 text-sm bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 rounded-lg hover:bg-sky-200"
              >
                <Plus size={14} />
              </button>
            </div>
            {form.kpis.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.kpis.map((kpi, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full bg-sky-100 dark:bg-sky-900/30 px-2.5 py-0.5 text-xs text-sky-700 dark:text-sky-300"
                  >
                    {kpi}
                    <button
                      type="button"
                      onClick={() => removeKpi(i)}
                      className="ml-0.5 hover:text-red-500"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
