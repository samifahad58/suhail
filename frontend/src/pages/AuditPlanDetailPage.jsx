import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  RefreshCw,
  Plus,
  AlertTriangle,
  CheckCircle2,
  X,
  Calendar,
  User,
  Shield,
  ClipboardCheck,
  Loader2,
  Play,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import Button from '../components/ui/Button';
import EmptyState from '../components/common/EmptyState';
import AuditPlanForm from '../components/audit/AuditPlanForm';
import { auditAPI } from '../services/api';
import { userAPI } from '../services/systemAPI';

// ── Constants ──────────────────────────────────────────────────────────────────

const STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  planned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const STATUS_LABELS = {
  draft: 'مسودة',
  planned: 'مخطط',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

const STATUS_TRANSITIONS = {
  draft: ['planned', 'cancelled'],
  planned: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const SEVERITY_BADGE = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  major: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  minor: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  observation: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  opportunity: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function ProgressBar({ percentage }) {
  const pct = Math.min(Number(percentage) || 0, 100);
  const colorClass =
    pct >= 100
      ? 'bg-green-500'
      : pct >= 50
        ? 'bg-blue-500'
        : pct > 0
          ? 'bg-yellow-500'
          : 'bg-gray-300';
  return (
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
      <div
        className={`h-3 rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cls =
    toast.type === 'success'
      ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300'
      : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300';
  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border max-w-sm ${cls}`}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      )}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button onClick={onClose}>
        <X className="h-4 w-4 opacity-60 hover:opacity-100" />
      </button>
    </div>
  );
}

function AddFindingModal({ planId, users, onSave, onClose }) {
  const [form, setForm] = useState({ title: '', description: '', severity: 'major', owner: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.owner) {
      setError('يرجى تعبئة العنوان والوصف والمسؤول');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await auditAPI.createFinding({
        audit_plan: planId,
        title: form.title.trim(),
        description: form.description.trim(),
        severity: form.severity,
        owner: Number(form.owner),
      });
      onSave(saved);
    } catch (_err) {
      setError('فشل إنشاء الملاحظة');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            إضافة ملاحظة تدقيق
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              العنوان <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              الوصف <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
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
                <option value="critical">حرج</option>
                <option value="major">رئيسي</option>
                <option value="minor">ثانوي</option>
                <option value="observation">ملاحظة</option>
                <option value="opportunity">فرصة تحسين</option>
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
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin me-2" />}
              إضافة الملاحظة
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function AuditPlanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [plan, setPlan] = useState(null);
  const [findings, setFindings] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [showEditPlan, setShowEditPlan] = useState(false);
  const [showAddFinding, setShowAddFinding] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPlan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [planData, findingsData, executionsData, usersData] = await Promise.allSettled([
        auditAPI.getPlan(id),
        auditAPI.getFindings({ audit_plan: id }),
        auditAPI.getExecutions({ audit_plan: id }),
        userAPI.getUsers(),
      ]);
      if (planData.status === 'fulfilled') setPlan(planData.value);
      else setError('فشل تحميل بيانات الخطة');
      if (findingsData.status === 'fulfilled') {
        const d = findingsData.value;
        setFindings(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (executionsData.status === 'fulfilled') {
        const d = executionsData.value;
        setExecutions(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (usersData.status === 'fulfilled') {
        const d = usersData.value;
        setUsers(Array.isArray(d) ? d : (d?.results ?? []));
      }
    } catch {
      setError('فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await auditAPI.updatePlanStatus(id, newStatus);
      showToast(`تم تغيير الحالة إلى: ${STATUS_LABELS[newStatus]}`);
      fetchPlan();
    } catch {
      showToast('فشل تحديث الحالة', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStartExecution = async () => {
    try {
      if (executions.length > 0) {
        navigate(`/audit-execution/${executions[0].id}`);
      } else {
        const newExecution = await auditAPI.createExecution({ audit_plan: Number(id) });
        navigate(`/audit-execution/${newExecution.id}`);
      }
    } catch {
      showToast('فشل بدء التنفيذ', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 p-6" dir="rtl">
        <RefreshCw className="h-6 w-6 animate-spin text-blue-500 me-2" />
        <span className="text-slate-500">جارٍ التحميل...</span>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-4 p-6" dir="rtl">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <p className="text-red-600 dark:text-red-400">{error || 'لم يتم العثور على الخطة'}</p>
        <Button variant="outline" onClick={() => navigate('/audit-plans')}>
          <ArrowRight className="h-4 w-4 me-1" /> العودة للقائمة
        </Button>
      </div>
    );
  }

  const allowedNext = STATUS_TRANSITIONS[plan.status] || [];
  const progress = plan.execution_progress ?? 0;

  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Breadcrumb + Header */}
      <div className="space-y-3">
        <button
          onClick={() => navigate('/audit-plans')}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          <ArrowRight className="h-4 w-4" />
          تخطيط التدقيق
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{plan.title}</h1>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${STATUS_BADGE[plan.status] || STATUS_BADGE.draft}`}
              >
                {STATUS_LABELS[plan.status] ?? plan.status}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {plan.audit_type_display} — {plan.framework_name ?? 'بدون إطار'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={handleStartExecution}>
              <Play className="h-4 w-4 me-1" />
              {executions.length > 0 ? 'متابعة التنفيذ' : 'بدء التنفيذ'}
            </Button>
            <Button variant="outline" onClick={() => setShowEditPlan(true)}>
              تعديل الخطة
            </Button>
            {allowedNext.map((nextStatus) => (
              <Button
                key={nextStatus}
                variant={nextStatus === 'cancelled' ? 'danger' : 'primary'}
                disabled={updatingStatus}
                onClick={() => handleStatusChange(nextStatus)}
              >
                {updatingStatus && <Loader2 className="h-4 w-4 animate-spin me-1" />}
                {nextStatus === 'cancelled'
                  ? 'إلغاء الخطة'
                  : `تحويل إلى: ${STATUS_LABELS[nextStatus]}`}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Info */}
        <PageCard title="المعلومات الأساسية">
          <dl className="space-y-3">
            {[
              { icon: Shield, label: 'النطاق', value: plan.scope },
              { icon: Calendar, label: 'تاريخ البدء', value: plan.start_date },
              { icon: Calendar, label: 'تاريخ الانتهاء', value: plan.end_date },
              { icon: User, label: 'المدقق الرئيسي', value: plan.lead_auditor_name },
              { icon: ClipboardCheck, label: 'أنشئ بواسطة', value: plan.created_by_name },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-3">
                <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="text-sm font-medium text-slate-900 dark:text-white">
                    {value ?? '—'}
                  </dd>
                </div>
              </div>
            ))}
            {plan.objectives && (
              <div className="flex gap-3">
                <Shield className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">الأهداف</dt>
                  <dd className="text-sm text-slate-900 dark:text-white">{plan.objectives}</dd>
                </div>
              </div>
            )}
          </dl>
        </PageCard>

        {/* Progress */}
        <PageCard title="تقدم التنفيذ">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">نسبة الإكمال</span>
              <span className="font-bold text-lg text-slate-900 dark:text-white">{progress}%</span>
            </div>
            <ProgressBar percentage={progress} />
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4 text-center">
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {findings.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ملاحظات التدقيق
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4 text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {findings.filter((f) => f.severity === 'critical').length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ملاحظات حرجة
                </div>
              </div>
            </div>
          </div>
        </PageCard>
      </div>

      {/* Findings */}
      <PageCard
        title={`ملاحظات التدقيق (${findings.length})`}
        action={
          <Button variant="primary" size="sm" onClick={() => setShowAddFinding(true)}>
            <Plus className="h-4 w-4 me-1" /> إضافة ملاحظة
          </Button>
        }
      >
        {findings.length === 0 ? (
          <EmptyState
            title="لا توجد ملاحظات"
            message="لم يتم تسجيل أي ملاحظات تدقيق لهذه الخطة بعد."
            action={
              <Button variant="primary" size="sm" onClick={() => setShowAddFinding(true)}>
                <Plus className="h-4 w-4 me-1" /> إضافة ملاحظة
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto -mx-6 -mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  {['العنوان', 'الخطورة', 'الحالة', 'المسؤول', 'تاريخ الاستحقاق'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {findings.map((f) => (
                  <tr
                    key={f.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td
                      className="px-4 py-3 font-medium text-slate-900 dark:text-white max-w-[240px] truncate"
                      title={f.title}
                    >
                      {f.title}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[f.severity] || ''}`}
                      >
                        {f.severity_display ?? f.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {f.status_display ?? f.status}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {f.owner_name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {f.due_date ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* Modals */}
      {showEditPlan && (
        <AuditPlanForm
          plan={plan}
          onSave={() => {
            setShowEditPlan(false);
            showToast('تم تحديث الخطة');
            fetchPlan();
          }}
          onClose={() => setShowEditPlan(false)}
        />
      )}
      {showAddFinding && (
        <AddFindingModal
          planId={Number(id)}
          users={users}
          onSave={() => {
            setShowAddFinding(false);
            showToast('تمت إضافة الملاحظة');
            fetchPlan();
          }}
          onClose={() => setShowAddFinding(false)}
        />
      )}
    </div>
  );
}
