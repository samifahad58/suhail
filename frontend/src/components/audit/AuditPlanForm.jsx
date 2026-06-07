import { useState, useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import { auditAPI, complianceAPI } from '../../services/api';
import { userAPI } from '../../services/systemAPI';

const AUDIT_TYPE_OPTIONS = [
  { value: 'internal', label: 'تدقيق داخلي' },
  { value: 'external', label: 'تدقيق خارجي' },
  { value: 'compliance', label: 'تدقيق امتثال' },
  { value: 'risk_based', label: 'تدقيق مبني على المخاطر' },
  { value: 'follow_up', label: 'تدقيق متابعة' },
];

const EMPTY_FORM = {
  title: '',
  audit_type: 'internal',
  framework: '',
  scope: '',
  objectives: '',
  start_date: '',
  end_date: '',
  lead_auditor: '',
  status: 'draft',
};

export default function AuditPlanForm({ plan, onSave, onClose }) {
  const dialogRef = useRef(null);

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

  const [form, setForm] = useState(
    plan
      ? {
          title: plan.title ?? '',
          audit_type: plan.audit_type ?? 'internal',
          framework: plan.framework ?? '',
          scope: plan.scope ?? '',
          objectives: plan.objectives ?? '',
          start_date: plan.start_date ?? '',
          end_date: plan.end_date ?? '',
          lead_auditor: plan.lead_auditor ?? '',
          status: plan.status ?? 'draft',
        }
      : { ...EMPTY_FORM }
  );

  const [frameworks, setFrameworks] = useState([]);
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.allSettled([complianceAPI.getFrameworks(), userAPI.getUsers()]).then(
      ([frRes, usersRes]) => {
        if (frRes.status === 'fulfilled') {
          const data = frRes.value;
          setFrameworks(Array.isArray(data) ? data : (data?.results ?? []));
        }
        if (usersRes.status === 'fulfilled') {
          const data = usersRes.value;
          setUsers(Array.isArray(data) ? data : (data?.results ?? []));
        }
      }
    );
  }, []);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.title.trim() ||
      !form.scope.trim() ||
      !form.start_date ||
      !form.end_date ||
      !form.lead_auditor
    ) {
      setError('يرجى تعبئة الحقول المطلوبة: العنوان، النطاق، التواريخ، المدقق الرئيسي');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        audit_type: form.audit_type,
        scope: form.scope.trim(),
        objectives: form.objectives.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        lead_auditor: Number(form.lead_auditor),
        status: form.status,
        ...(form.framework ? { framework: Number(form.framework) } : {}),
      };
      let saved;
      if (plan?.id) {
        saved = await auditAPI.updatePlan(plan.id, payload);
      } else {
        saved = await auditAPI.createPlan(payload);
      }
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
        aria-labelledby="audit-plan-dialog-title"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto"
        aria-hidden="false"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2
            id="audit-plan-dialog-title"
            className="text-lg font-semibold text-slate-900 dark:text-white"
          >
            {plan ? 'تعديل خطة التدقيق' : 'إنشاء خطة تدقيق جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
              placeholder="عنوان خطة التدقيق"
            />
          </div>

          {/* نوع التدقيق */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                نوع التدقيق
              </label>
              <select
                value={form.audit_type}
                onChange={(e) => set('audit_type', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {AUDIT_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* إطار الامتثال */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                إطار الامتثال
              </label>
              <select
                value={form.framework}
                onChange={(e) => set('framework', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— بدون —</option>
                {frameworks.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* النطاق */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              نطاق التدقيق <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              value={form.scope}
              onChange={(e) => set('scope', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="حدد نطاق التدقيق..."
            />
          </div>

          {/* الأهداف */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              الأهداف
            </label>
            <textarea
              rows={2}
              value={form.objectives}
              onChange={(e) => set('objectives', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="أهداف التدقيق..."
            />
          </div>

          {/* التواريخ */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                تاريخ البدء <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => set('start_date', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                تاريخ الانتهاء <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => set('end_date', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* المدقق الرئيسي */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              المدقق الرئيسي <span className="text-red-500">*</span>
            </label>
            <select
              value={form.lead_auditor}
              onChange={(e) => set('lead_auditor', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— اختر مدققاً —</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || u.username}
                </option>
              ))}
            </select>
          </div>

          {/* الأزرار */}
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin me-2" />}
              {plan ? 'حفظ التعديلات' : 'إنشاء الخطة'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
