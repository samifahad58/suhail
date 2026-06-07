// Modals for CommitteesPage: CommitteeModal, MeetingModal, DeleteConfirm
import { useState } from 'react';
import { Users, Calendar, Plus, Loader2, X, Save, Trash2 } from 'lucide-react';
import { useUI } from '../../context/useUI';

// ── CommitteeModal ─────────────────────────────────────────────────────────────

export function CommitteeModal({ mode, obj, users, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({
    name: obj?.name ?? '',
    name_en: obj?.name_en ?? '',
    description: obj?.description ?? '',
    chair: obj?.chair ?? '',
    secretary: obj?.secretary ?? '',
    members: obj?.members ?? [],
    frequency: obj?.frequency ?? 'quarterly',
    responsibilities: Array.isArray(obj?.responsibilities) ? obj.responsibilities : [],
    is_active: obj?.is_active ?? true,
  });
  const [respInput, setRespInput] = useState('');
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleMember = (id) => {
    set(
      'members',
      form.members.includes(id) ? form.members.filter((m) => m !== id) : [...form.members, id]
    );
  };

  const addResp = () => {
    const r = respInput.trim();
    if (r && !form.responsibilities.includes(r))
      set('responsibilities', [...form.responsibilities, r]);
    setRespInput('');
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = t('committees.errNameRequired');
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave({
      name: form.name.trim(),
      name_en: form.name_en.trim(),
      description: form.description.trim(),
      chair: form.chair || null,
      secretary: form.secretary || null,
      members: form.members,
      frequency: form.frequency,
      responsibilities: form.responsibilities,
      is_active: form.is_active,
    });
  };

  const FREQ_OPTIONS = [
    { value: 'weekly', label: t('committees.freqWeekly') },
    { value: 'biweekly', label: t('committees.freqBiweekly') },
    { value: 'monthly', label: t('committees.freqMonthly') },
    { value: 'quarterly', label: t('committees.freqQuarterly') },
    { value: 'biannual', label: t('committees.freqBiannual') },
    { value: 'annual', label: t('committees.freqAnnual') },
    { value: 'as_needed', label: t('committees.freqAsNeeded') },
  ];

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
            <Users size={18} className="text-sky-500" />
            {mode === 'add' ? t('committees.addCommittee') : t('committees.editCommittee')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('committees.nameAr')} *
              </label>
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.name ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-0.5">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('committees.nameEn')}
              </label>
              <input
                value={form.name_en}
                onChange={(e) => set('name_en', e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.description')}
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
                {t('committees.chair')}
              </label>
              <select
                value={form.chair ?? ''}
                onChange={(e) => set('chair', e.target.value || null)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="">{t('committees.noChair')}</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('committees.secretary')}
              </label>
              <select
                value={form.secretary ?? ''}
                onChange={(e) => set('secretary', e.target.value || null)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value="">{t('committees.noSecretary')}</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.frequency')}
            </label>
            <select
              value={form.frequency}
              onChange={(e) => set('frequency', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
            >
              {FREQ_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {/* Members */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.members')}
            </label>
            <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-2">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggleMember(u.id)}
                  className={`rounded-full px-2.5 py-0.5 text-xs transition ${form.members.includes(u.id) ? 'bg-sky-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'}`}
                >
                  {u.full_name}
                </button>
              ))}
            </div>
            {form.members.length > 0 && (
              <p className="text-xs text-slate-400 mt-1">
                {form.members.length} {t('committees.selected')}
              </p>
            )}
          </div>
          {/* Responsibilities */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.responsibilities')}
            </label>
            <div className="flex gap-2 mb-1">
              <input
                value={respInput}
                onChange={(e) => setRespInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addResp();
                  }
                }}
                placeholder={t('committees.respPlaceholder')}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              />
              <button
                type="button"
                onClick={addResp}
                className="px-3 py-2 text-sm bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 rounded-lg hover:bg-sky-200"
              >
                <Plus size={14} />
              </button>
            </div>
            {form.responsibilities.length > 0 && (
              <ul className="space-y-1">
                {form.responsibilities.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500 flex-shrink-0" />
                    <span className="flex-1">{r}</span>
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          'responsibilities',
                          form.responsibilities.filter((_, j) => j !== i)
                        )
                      }
                      className="text-red-400 hover:text-red-600"
                    >
                      <X size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={form.is_active}
              onChange={(e) => set('is_active', e.target.checked)}
              className="accent-sky-500 h-4 w-4"
            />
            <label htmlFor="is_active" className="text-sm text-slate-700 dark:text-slate-300">
              {t('committees.isActive')}
            </label>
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

// ── MeetingModal ──────────────────────────────────────────────────────────────

export function MeetingModal({ committeeId, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({
    title: '',
    date: '',
    duration_minutes: 60,
    location: '',
    agenda: '',
  });
  const [errors, setErrors] = useState({});
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = t('committees.errMeetingTitleRequired');
    if (!form.date) errs.date = t('committees.errMeetingDateRequired');
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave({
      committee: committeeId,
      title: form.title.trim(),
      date: form.date,
      duration_minutes: Number(form.duration_minutes),
      location: form.location.trim(),
      agenda: form.agenda.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar size={16} className="text-sky-500" />
            {t('committees.scheduleMeeting')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.meetingTitle')} *
            </label>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.title ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
            />
            {errors.title && <p className="text-xs text-red-500 mt-0.5">{errors.title}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('committees.meetingDate')} *
              </label>
              <input
                type="datetime-local"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 ${errors.date ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
              />
              {errors.date && <p className="text-xs text-red-500 mt-0.5">{errors.date}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t('committees.duration')}
              </label>
              <select
                value={form.duration_minutes}
                onChange={(e) => set('duration_minutes', e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
              >
                <option value={30}>30 {t('committees.minutes')}</option>
                <option value={60}>60 {t('committees.minutes')}</option>
                <option value={90}>90 {t('committees.minutes')}</option>
                <option value={120}>120 {t('committees.minutes')}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.location')}
            </label>
            <input
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('committees.agenda')}
            </label>
            <textarea
              value={form.agenda}
              onChange={(e) => set('agenda', e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-1">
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

// ── DeleteConfirm ─────────────────────────────────────────────────────────────

export function DeleteConfirm({ name, onConfirm, onClose, deleting }) {
  const { t } = useUI();
  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="h-5 w-5 text-red-500" />
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {t('committees.confirmDelete')}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          {t('committees.confirmDeleteMsg').replace('{name}', name)}
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  );
}
