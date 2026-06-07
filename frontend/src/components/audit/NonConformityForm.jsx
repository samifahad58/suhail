import { useState, useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import { auditAPI } from '../../services/api';
import { userAPI } from '../../services/systemAPI';

const ROOT_CAUSE_METHODS = [
  { value: 'five_whys', label: '5 لماذا' },
  { value: 'fishbone', label: 'مخطط عظمة السمكة' },
  { value: 'pareto', label: 'تحليل باريتو' },
  { value: 'fault_tree', label: 'شجرة الأخطاء' },
  { value: 'other', label: 'أخرى' },
];

const NC_STATUS_OPTIONS = [
  { value: 'open', label: 'مفتوحة' },
  { value: 'in_progress', label: 'قيد المعالجة' },
  { value: 'closed', label: 'مغلقة' },
  { value: 'verified', label: 'تم التحقق' },
];

const EMPTY = {
  root_cause: '',
  root_cause_method: 'five_whys',
  corrective_action: '',
  preventive_action: '',
  responsible: '',
  target_date: '',
  status: 'open',
};

export default function NonConformityForm({ nc, findingId, onSave, onClose }) {
  const dialogRef = useRef(null);
  const isEdit = Boolean(nc?.id);

  useEffect(() => {
    const focusable = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable?.length) focusable[0].focus();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const [form, setForm] = useState(() =>
    isEdit
      ? {
          root_cause: nc.root_cause ?? '',
          root_cause_method: nc.root_cause_method ?? 'five_whys',
          corrective_action: nc.corrective_action ?? '',
          preventive_action: nc.preventive_action ?? '',
          responsible: nc.responsible ?? '',
          target_date: nc.target_date ?? '',
          status: nc.status ?? 'open',
        }
      : { ...EMPTY }
  );

  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    userAPI
      .getUsers()
      .then((d) => setUsers(Array.isArray(d) ? d : (d?.results ?? [])))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.root_cause.trim() || !form.corrective_action.trim() || !form.responsible) {
      setError('يرجى تعبئة الحقول المطلوبة: السبب الجذري، الإجراء التصحيحي، المسؤول');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        root_cause: form.root_cause.trim(),
        root_cause_method: form.root_cause_method,
        corrective_action: form.corrective_action.trim(),
        responsible: Number(form.responsible),
        status: form.status,
        ...(form.preventive_action ? { preventive_action: form.preventive_action.trim() } : {}),
        ...(form.target_date ? { target_date: form.target_date } : {}),
        ...(!isEdit ? { finding: findingId } : {}),
      };
      const saved = isEdit
        ? await auditAPI.updateNonConformity(nc.id, payload)
        : await auditAPI.createNonConformity(payload);
      onSave(saved);
    } catch (err) {
      const msg = err?.response?.data;
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg) || 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      aria-hidden="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nc-dialog-title"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto"
        aria-hidden="false"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 id="nc-dialog-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            {isEdit ? 'تعديل عدم المطابقة' : 'تسجيل عدم مطابقة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* السبب الجذري */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              السبب الجذري <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={form.root_cause}
              onChange={(e) => set('root_cause', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="وصف السبب الجذري لعدم المطابقة..."
            />
          </div>

          {/* طريقة تحليل السبب الجذري */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              طريقة تحليل السبب الجذري
            </label>
            <select
              value={form.root_cause_method}
              onChange={(e) => set('root_cause_method', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ROOT_CAUSE_METHODS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* الإجراء التصحيحي */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              الإجراء التصحيحي <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={form.corrective_action}
              onChange={(e) => set('corrective_action', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="الإجراء التصحيحي المتخذ..."
            />
          </div>

          {/* الإجراء الوقائي */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              الإجراء الوقائي
            </label>
            <textarea
              rows={2}
              value={form.preventive_action}
              onChange={(e) => set('preventive_action', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="الإجراء الوقائي المقترح (اختياري)..."
            />
          </div>

          {/* المسؤول + التاريخ المستهدف */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                المسؤول <span className="text-red-500">*</span>
              </label>
              <select
                value={form.responsible}
                onChange={(e) => set('responsible', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— اختر —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name || u.username}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                التاريخ المستهدف
              </label>
              <input
                type="date"
                value={form.target_date}
                onChange={(e) => set('target_date', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* الحالة (edit only) */}
          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                الحالة
              </label>
              <select
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {NC_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin me-2" />}
              {isEdit ? 'حفظ التعديلات' : 'تسجيل عدم المطابقة'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
