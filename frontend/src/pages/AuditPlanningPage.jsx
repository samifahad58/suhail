import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  RefreshCw,
  Trash2,
  Eye,
  Pencil,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import Button from '../components/ui/Button';
import EmptyState from '../components/common/EmptyState';
import AuditPlanForm from '../components/audit/AuditPlanForm';
import { TableInCardSkeleton } from '../components/common/PageSkeletons';
import { auditAPI } from '../services/api';

// ── Constants ──────────────────────────────────────────────────────────────────

const AUDIT_TYPE_OPTIONS = [
  { value: '', label: 'كل الأنواع' },
  { value: 'internal', label: 'تدقيق داخلي' },
  { value: 'external', label: 'تدقيق خارجي' },
  { value: 'compliance', label: 'تدقيق امتثال' },
  { value: 'risk_based', label: 'تدقيق مبني على المخاطر' },
  { value: 'follow_up', label: 'تدقيق متابعة' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'planned', label: 'مخطط' },
  { value: 'in_progress', label: 'قيد التنفيذ' },
  { value: 'completed', label: 'مكتمل' },
  { value: 'cancelled', label: 'ملغي' },
];

const STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  planned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatusBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[status] || STATUS_BADGE.draft}`}
    >
      {label}
    </span>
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

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function AuditPlanningPage() {
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [filters, setFilters] = useState({ status: '', audit_type: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.audit_type) params.audit_type = filters.audit_type;
      const data = await auditAPI.getPlans(params);
      setPlans(Array.isArray(data) ? data : (data?.results ?? []));
    } catch (err) {
      console.error(err);
      setError('فشل تحميل خطط التدقيق');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleSaved = (_saved) => {
    setShowForm(false);
    setEditing(null);
    showToast(editingPlan ? 'تم تحديث الخطة بنجاح' : 'تم إنشاء الخطة بنجاح');
    loadPlans();
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`هل أنت متأكد من حذف "${plan.title}"؟`)) return;
    setDeletingId(plan.id);
    try {
      await auditAPI.deletePlan(plan.id);
      showToast('تم حذف الخطة بنجاح');
      loadPlans();
    } catch {
      showToast('فشل حذف الخطة', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const statusLabel = (s) => STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s;

  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">تخطيط التدقيق</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            إدارة خطط التدقيق الداخلي والخارجي
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadPlans}
            className="rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="تحديث"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4 me-1" />
            إنشاء خطة جديدة
          </Button>
        </div>
      </div>

      {/* Filters */}
      <PageCard title="الفلاتر" className="">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              الحالة
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              نوع التدقيق
            </label>
            <select
              value={filters.audit_type}
              onChange={(e) => setFilters((f) => ({ ...f, audit_type: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {AUDIT_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {(filters.status || filters.audit_type) && (
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ status: '', audit_type: '' })}
                className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" /> مسح الفلاتر
              </button>
            </div>
          )}
        </div>
      </PageCard>

      {/* Table */}
      <PageCard
        title={`خطط التدقيق (${plans.length})`}
        subtitle="جميع خطط التدقيق المسجلة في النظام"
      >
        {loading ? (
          <TableInCardSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="flex items-center justify-center py-12 text-red-600 dark:text-red-400">
            <AlertTriangle className="h-5 w-5 me-2" />
            {error}
          </div>
        ) : plans.length === 0 ? (
          <EmptyState
            title="لا توجد خطط تدقيق"
            message="لم يتم إنشاء أي خطط تدقيق بعد. ابدأ بإنشاء خطة جديدة."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null);
                  setShowForm(true);
                }}
              >
                <Plus className="h-4 w-4 me-1" /> إنشاء خطة
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto -mx-6 -mb-6">
            <table className="w-full text-sm" aria-label="خطط التدقيق">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  {[
                    'العنوان',
                    'النوع',
                    'إطار الامتثال',
                    'المدقق',
                    'تاريخ البدء',
                    'تاريخ الانتهاء',
                    'الحالة',
                    'الملاحظات',
                    'الإجراءات',
                  ].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {plans.map((plan) => (
                  <tr
                    key={plan.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white max-w-[200px] truncate">
                      <button
                        onClick={() => navigate(`/audit-plans/${plan.id}`)}
                        className="hover:text-blue-600 dark:hover:text-blue-400 text-right truncate block w-full"
                        title={plan.title}
                      >
                        {plan.title}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {plan.audit_type_display ?? plan.audit_type}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {plan.framework_name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {plan.lead_auditor_name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {plan.start_date ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {plan.end_date ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={plan.status} label={statusLabel(plan.status)} />
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">
                      {plan.findings_count ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => navigate(`/audit-plans/${plan.id}`)}
                          className="rounded p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                          title="عرض"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditing(plan);
                            setShowForm(true);
                          }}
                          className="rounded p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                          title="تعديل"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(plan)}
                          disabled={deletingId === plan.id}
                          className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-40"
                          title="حذف"
                        >
                          {deletingId === plan.id ? (
                            <Clock className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* Form Modal */}
      {showForm && (
        <AuditPlanForm
          plan={editingPlan}
          onSave={handleSaved}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
