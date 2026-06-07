import { useState, useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import { auditAPI, complianceAPI } from '../../services/api';
import { userAPI } from '../../services/systemAPI';

const SEVERITY_OPTIONS = [
  { value: 'critical', label: 'حرج' },
  { value: 'major', label: 'رئيسي' },
  { value: 'minor', label: 'ثانوي' },
  { value: 'observation', label: 'ملاحظة' },
  { value: 'opportunity', label: 'فرصة تحسين' },
];

const EMPTY = {
  audit_plan: '',
  title: '',
  description: '',
  severity: 'major',
  owner: '',
  due_date: '',
  control_ref_cc: '',
  recommendation: '',
};

export default function FindingForm({ finding, initialPlanId, onSave, onClose }) {
  const dialogRef = useRef(null);
  const isEdit = Boolean(finding?.id);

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
          audit_plan: finding.audit_plan ?? '',
          title: finding.title ?? '',
          description: finding.description ?? '',
          severity: finding.severity ?? 'major',
          owner: finding.owner ?? '',
          due_date: finding.due_date ?? '',
          control_ref_cc: finding.control_ref_cc ?? '',
          recommendation: finding.recommendation ?? '',
        }
      : { ...EMPTY, audit_plan: initialPlanId ?? '' }
  );

  const [plans, setPlans] = useState([]);
  const [users, setUsers] = useState([]);
  const [controls, setControls] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    Promise.allSettled([
      auditAPI.getPlans(),
      userAPI.getUsers(),
      complianceAPI.getECCControls(),
    ]).then(([plRes, usRes, ctRes]) => {
      if (plRes.status === 'fulfilled') {
        const d = plRes.value;
        setPlans(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (usRes.status === 'fulfilled') {
        const d = usRes.value;
        setUsers(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (ctRes.status === 'fulfilled') {
        const d = ctRes.value;
        setControls(Array.isArray(d) ? d : (d?.results ?? []));
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.audit_plan || !form.owner) {
      setError('يرجى تعبئة الحقول المطلوبة: خطة التدقيق، العنوان، الوصف، المسؤول');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        audit_plan: Number(form.audit_plan),
        title: form.title.trim(),
        description: form.description.trim(),
        severity: form.severity,
        owner: Number(form.owner),
        ...(form.due_date ? { due_date: form.due_date } : {}),
        ...(form.control_ref_cc ? { control_ref_cc: Number(form.control_ref_cc) } : {}),
        ...(form.recommendation ? { recommendation: form.recommendation.trim() } : {}),
      };
      const saved = isEdit
        ? await auditAPI.updateFinding(finding.id, payload)
        : await auditAPI.createFinding(payload);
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
        aria-labelledby="finding-dialog-title"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto"
        aria-hidden="false"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2
            id="finding-dialog-title"
            className="text-lg font-semibold text-slate-900 dark:text-white"
          >
            {isEdit ? 'تعديل الملاحظة' : 'تسجيل ملاحظة جديدة'}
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

          {/* خطة التدقيق */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              خطة التدقيق <span className="text-red-500">*</span>
            </label>
            <select
              value={form.audit_plan}
              onChange={(e) => set('audit_plan', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— اختر خطة —</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* العنوان */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              العنوان <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="عنوان الملاحظة"
            />
          </div>

          {/* الوصف */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              الوصف <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="وصف تفصيلي للملاحظة..."
            />
          </div>

          {/* الخطورة + المسؤول */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                الخطورة
              </label>
              <select
                value={form.severity}
                onChange={(e) => set('severity', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SEVERITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                المسؤول <span className="text-red-500">*</span>
              </label>
              <select
                value={form.owner}
                onChange={(e) => set('owner', e.target.value)}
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
          </div>

          {/* تاريخ الاستحقاق + مرجع الضابط */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                تاريخ الاستحقاق
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => set('due_date', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                مرجع الضابط
              </label>
              <select
                value={form.control_ref_cc}
                onChange={(e) => set('control_ref_cc', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— اختياري —</option>
                {controls.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name_en || c.name_ar || ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* التوصية */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              التوصية
            </label>
            <textarea
              rows={2}
              value={form.recommendation}
              onChange={(e) => set('recommendation', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="التوصية المقترحة..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin me-2" />}
              {isEdit ? 'حفظ التعديلات' : 'تسجيل الملاحظة'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
