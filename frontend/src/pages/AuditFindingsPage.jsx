import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Download,
  GitMerge,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { PageCard } from '../components/ui/PageCard';
import FindingForm from '../components/audit/FindingForm';
import { auditAPI } from '../services/api';
import { TableInCardSkeleton } from '../components/common/PageSkeletons';

// ── Severity helpers ──────────────────────────────────────────────────────────
const SEVERITY_BADGE = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  major: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  minor: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  observation: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  opportunity: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

const STATUS_BADGE = {
  open: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  resolved: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  verified: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  closed: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const SEVERITY_OPTIONS = [
  { value: '', label: 'كل الخطورة' },
  { value: 'critical', label: 'حرج' },
  { value: 'major', label: 'رئيسي' },
  { value: 'minor', label: 'ثانوي' },
  { value: 'observation', label: 'ملاحظة' },
  { value: 'opportunity', label: 'فرصة تحسين' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'كل الحالات' },
  { value: 'open', label: 'مفتوح' },
  { value: 'in_progress', label: 'قيد المعالجة' },
  { value: 'resolved', label: 'تم الحل' },
  { value: 'verified', label: 'تم التحقق' },
  { value: 'closed', label: 'مغلق' },
];

function isOverdue(due_date, status) {
  if (!due_date || status === 'closed' || status === 'verified') return false;
  return new Date(due_date) < new Date();
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div
      className={`fixed bottom-6 end-6 z-[9999] flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
    >
      {message}
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex items-center gap-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AuditFindingsPage() {
  const navigate = useNavigate();
  const [findings, setFindings] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [severityFilter, setSeverity] = useState('');
  const [statusFilter, setStatus] = useState('');
  const [planFilter, setPlan] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const [_deleteId, _setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirm] = useState(null);
  const [converting, setConverting] = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (severityFilter) params.severity = severityFilter;
      if (statusFilter) params.status = statusFilter;
      if (planFilter) params.audit_plan = planFilter;

      const [fRes, pRes] = await Promise.allSettled([
        auditAPI.getFindings(params),
        auditAPI.getPlans(),
      ]);
      if (fRes.status === 'fulfilled') {
        const d = fRes.value;
        setFindings(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (pRes.status === 'fulfilled') {
        const d = pRes.value;
        setPlans(Array.isArray(d) ? d : (d?.results ?? []));
      }
    } finally {
      setLoading(false);
    }
  }, [severityFilter, statusFilter, planFilter]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Stats ──
  const total = findings.length;
  const openCount = findings.filter((f) => f.status === 'open').length;
  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const overdueCount = findings.filter((f) => isOverdue(f.due_date, f.status)).length;

  const overdueFindings = findings.filter((f) => isOverdue(f.due_date, f.status));

  // ── Handlers ──
  const handleSave = (_saved) => {
    setFormOpen(false);
    setEditTarget(null);
    showToast(editTarget ? 'تم تعديل الملاحظة' : 'تم تسجيل الملاحظة');
    load();
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await auditAPI.deleteFinding(confirmDelete);
      showToast('تم حذف الملاحظة');
      setFindings((prev) => prev.filter((f) => f.id !== confirmDelete));
    } catch {
      showToast('فشل الحذف', 'error');
    } finally {
      setDeleting(false);
      setConfirm(null);
    }
  };

  const handleConvertToRisk = useCallback(async (findingId) => {
    setConverting(findingId);
    try {
      const result = await auditAPI.convertToRisk(findingId);
      showToast(`تم إنشاء الخطر رقم ${result.risk_id} بنجاح`);
      setFindings((prev) =>
        prev.map((f) =>
          f.id === findingId ? { ...f, converted_risk_id: result.risk_id, is_converted: true } : f
        )
      );
    } catch (err) {
      const msg = err?.response?.data?.detail || 'فشل تحويل الملاحظة إلى خطر';
      showToast(msg, 'error');
    } finally {
      setConverting(null);
    }
  }, []);

  const planMap = Object.fromEntries(plans.map((p) => [p.id, p.title]));

  const handleExportExcel = useCallback(async () => {
    try {
      // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
      const { utils, writeFile } = await import('xlsx');
      const data = findings.map((f) => ({
        العنوان: f.title || '',
        الخطورة: f.severity || '',
        الحالة: f.status || '',
        'خطة التدقيق': planMap[f.audit_plan] || '',
        المسؤول: f.owner_name || f.assigned_to_name || '',
        'الموعد النهائي': f.due_date || '',
        الوصف: f.description || '',
      }));
      const ws = utils.json_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Audit Findings');
      ws['!cols'] = [
        { wch: 30 },
        { wch: 12 },
        { wch: 12 },
        { wch: 25 },
        { wch: 20 },
        { wch: 15 },
        { wch: 40 },
      ];
      writeFile(wb, `audit-findings-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, [findings, planMap]);

  return (
    <div className="flex flex-col gap-6 p-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">ملاحظات التدقيق</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            إدارة ومتابعة ملاحظات ونتائج التدقيق
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            aria-label="تصدير Excel"
          >
            <Download className="h-4 w-4" />
            <span>تصدير Excel</span>
          </button>
          <Button
            variant="primary"
            onClick={() => {
              setEditTarget(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4 me-1" />
            تسجيل ملاحظة
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="إجمالي الملاحظات"
          value={total}
          icon={AlertCircle}
          color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
        />
        <StatCard
          label="مفتوح"
          value={openCount}
          icon={AlertTriangle}
          color="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400"
        />
        <StatCard
          label="حرج"
          value={criticalCount}
          icon={AlertCircle}
          color="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
        />
        <StatCard
          label="متأخر"
          value={overdueCount}
          icon={Clock}
          color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
        />
      </div>

      {/* Overdue banner */}
      {overdueFindings.length > 0 && (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
              {overdueFindings.length} ملاحظة متأخرة عن الموعد المحدد
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
              {overdueFindings
                .slice(0, 3)
                .map((f) => f.title)
                .join(' · ')}
              {overdueFindings.length > 3 && ` · وأخرى`}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <PageCard>
        <div className="flex flex-wrap gap-3">
          {/* Plan filter */}
          <select
            value={planFilter}
            onChange={(e) => setPlan(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">كل الخطط</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          {/* Severity filter */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {SEVERITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <TableInCardSkeleton rows={6} columns={5} />
          ) : findings.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>لا توجد ملاحظات تدقيق</p>
            </div>
          ) : (
            <table className="w-full text-sm" aria-label="ملاحظات التدقيق">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs">
                  <th scope="col" className="pb-2 text-start font-medium">
                    العنوان
                  </th>
                  <th scope="col" className="pb-2 text-start font-medium">
                    خطة التدقيق
                  </th>
                  <th scope="col" className="pb-2 text-center font-medium">
                    الخطورة
                  </th>
                  <th scope="col" className="pb-2 text-center font-medium">
                    الحالة
                  </th>
                  <th scope="col" className="pb-2 text-start font-medium">
                    المسؤول
                  </th>
                  <th scope="col" className="pb-2 text-start font-medium">
                    الاستحقاق
                  </th>
                  <th scope="col" className="pb-2 text-end font-medium">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {findings.map((f) => {
                  const overdue = isOverdue(f.due_date, f.status);
                  return (
                    <tr
                      key={f.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 pe-4">
                        <button
                          onClick={() => navigate(`/audit-findings/${f.id}`)}
                          className="font-medium text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-start"
                        >
                          {f.title}
                        </button>
                      </td>
                      <td className="py-3 pe-4 text-slate-500 dark:text-slate-400">
                        {planMap[f.audit_plan] ?? `خطة #${f.audit_plan}`}
                      </td>
                      <td className="py-3 pe-4 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${SEVERITY_BADGE[f.severity] ?? ''}`}
                        >
                          {f.severity_display ?? f.severity}
                        </span>
                      </td>
                      <td className="py-3 pe-4 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[f.status] ?? ''}`}
                        >
                          {f.status_display ?? f.status}
                        </span>
                      </td>
                      <td className="py-3 pe-4 text-slate-600 dark:text-slate-300">
                        {f.owner_name ?? '—'}
                      </td>
                      <td
                        className={`py-3 pe-4 ${overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}
                      >
                        {f.due_date ?? '—'}
                        {overdue && <span className="ms-1 text-xs">(متأخر)</span>}
                      </td>
                      <td className="py-3 text-end">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/audit-findings/${f.id}`)}
                            className="rounded p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditTarget(f);
                              setFormOpen(true);
                            }}
                            className="rounded p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          {f.is_converted ? (
                            <span
                              title={`تم التحويل — خطر #${f.converted_risk_id}`}
                              className="rounded p-1.5 text-emerald-500 cursor-default"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </span>
                          ) : (
                            <button
                              onClick={() => handleConvertToRisk(f.id)}
                              disabled={converting === f.id}
                              title="تحويل إلى خطر"
                              className="rounded p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition disabled:opacity-50"
                            >
                              {converting === f.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <GitMerge className="h-4 w-4" />
                              )}
                            </button>
                          )}
                          <button
                            onClick={() => setConfirm(f.id)}
                            className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </PageCard>

      {/* Finding form modal */}
      {formOpen && (
        <FindingForm
          finding={editTarget}
          onSave={handleSave}
          onClose={() => {
            setFormOpen(false);
            setEditTarget(null);
          }}
        />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 shadow-2xl p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
              تأكيد الحذف
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              هل تريد حذف هذه الملاحظة؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirm(null)}>
                إلغاء
              </Button>
              <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleting}>
                {deleting && <Loader2 className="h-4 w-4 animate-spin me-2" />}
                حذف
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
