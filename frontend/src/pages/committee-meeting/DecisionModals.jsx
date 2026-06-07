/**
 * Modal sub-components for CommitteeMeetingDetailPage:
 *   - DecisionModal  (add / edit a decision)
 *   - StatusUpdateModal (update a decision's status)
 */

import { useState } from 'react';
import { X, Save, Loader2, Check, ListChecks, Users, Calendar } from 'lucide-react';
import { useUI } from '../../context/useUI';

// ── DecisionModal ──────────────────────────────────────────────────────────────

export function DecisionModal({ mode, obj, meetingId, users, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({
    decision_number: obj?.decision_number ?? '',
    title: obj?.title ?? '',
    description: obj?.description ?? '',
    assigned_to: obj?.assigned_to ?? '',
    priority: obj?.priority ?? 'medium',
    due_date: obj?.due_date ?? '',
  });
  const [errors, setErrors] = useState({});
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.decision_number.trim())
      errs.decision_number = t('meetingDetail.errDecisionNumberRequired');
    if (!form.title.trim()) errs.title = t('meetingDetail.errDecisionTitleRequired');
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave({
      meeting: meetingId,
      decision_number: form.decision_number.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      assigned_to: form.assigned_to || null,
      priority: form.priority,
      due_date: form.due_date || null,
    });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg p-6 border dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <ListChecks size={18} className="text-sky-500" />
            {mode === 'add' ? t('meetingDetail.addDecision') : t('meetingDetail.editDecision')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('meetingDetail.decisionNumber')} *
              </label>
              <input
                value={form.decision_number}
                onChange={(e) => set('decision_number', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.decision_number ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
              />
              {errors.decision_number && (
                <p className="text-xs text-red-500 mt-0.5">{errors.decision_number}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('meetingDetail.priority')}
              </label>
              <select
                value={form.priority}
                onChange={(e) => set('priority', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="high">{t('meetingDetail.priorityHigh')}</option>
                <option value="medium">{t('meetingDetail.priorityMedium')}</option>
                <option value="low">{t('meetingDetail.priorityLow')}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('meetingDetail.decisionTitle')} *
            </label>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.title ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
            />
            {errors.title && <p className="text-xs text-red-500 mt-0.5">{errors.title}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('meetingDetail.description')}
            </label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('meetingDetail.assignedTo')}
              </label>
              <select
                value={form.assigned_to ?? ''}
                onChange={(e) => set('assigned_to', e.target.value || null)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="">{t('meetingDetail.noAssignee')}</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('meetingDetail.dueDate')}
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => set('due_date', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              />
            </div>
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

// ── StatusUpdateModal ──────────────────────────────────────────────────────────

export function StatusUpdateModal({ decision, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [status, setStatus] = useState(decision.status);
  const [notes, setNotes] = useState(decision.notes ?? '');

  const STATUS_OPTIONS = [
    { value: 'pending', label: t('meetingDetail.statusPending') },
    { value: 'in_progress', label: t('meetingDetail.statusInProgress') },
    { value: 'completed', label: t('meetingDetail.statusCompleted') },
    { value: 'cancelled', label: t('meetingDetail.statusCancelled') },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-2xl"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            {t('meetingDetail.updateStatus')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3 truncate">{decision.title}</p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('meetingDetail.newStatus')}
            </label>
            <div className="flex flex-col gap-1.5">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setStatus(o.value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left border transition ${
                    status === o.value
                      ? 'bg-sky-50 border-sky-400 dark:bg-sky-900/30 dark:border-sky-600 text-sky-700 dark:text-sky-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {status === o.value && <Check size={13} />}
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('meetingDetail.notes')}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={() => onSave(status, notes)}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            {t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
