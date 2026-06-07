import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Minus,
  Search,
  RefreshCw,
  Loader2,
  Download,
  ChevronLeft,
  Shield,
  FileText,
} from 'lucide-react';
import { auditAPI, auditChecklistAPI, evidenceRequestAPI, departmentAPI } from '../services/api';
import { userAPI } from '../services/systemAPI';
import { useUI } from '../context/useUI';
import { Toast, StatCard, ProgressBar, DomainProgress } from './audit-execution/AuditHelpers';
import ChecklistTable from './audit-execution/ChecklistTable';
import EvidenceRequestsTable from './audit-execution/EvidenceRequestsTable';
import EvidenceRequestModal from './audit-execution/EvidenceRequestModal';

/* ── Status config (shared with ChecklistTable via STATUS_CFG there) ── */
const STATUS_CFG = {
  not_assessed: { label: 'لم يُقيَّم' },
  compliant: { label: 'مطابق' },
  non_compliant: { label: 'غير مطابق' },
  partially_compliant: { label: 'مطابق جزئياً' },
  observation: { label: 'ملاحظة' },
  not_applicable: { label: 'لا ينطبق' },
};

/* ════════════════════════════════════════════════════════════════════
   MAIN PAGE
   ════════════════════════════════════════════════════════════════════ */
export default function AuditExecutionPage() {
  const { executionId } = useParams();
  const navigate = useNavigate();
  useUI();

  const [execution, setExecution] = useState(null);
  const [plan, setPlan] = useState(null);
  const [items, setItems] = useState([]);
  const [progress, setProgress] = useState(null);
  const [evidenceReqs, setEvidenceReqs] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal
  const [modalItem, setModalItem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Debounce for notes
  const [pendingNotes, setPendingNotes] = useState({});

  const showToast = (message, type = 'success') => setToast({ message, type });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [execRes, itemsRes, progressRes, erRes] = await Promise.allSettled([
        auditAPI.getExecutions({ audit_plan: '' }),
        auditChecklistAPI.getItems(executionId),
        auditChecklistAPI.getProgress(executionId),
        evidenceRequestAPI.getAll({ execution: executionId }),
      ]);

      let exec = null;
      if (execRes.status === 'fulfilled') {
        const execs = Array.isArray(execRes.value) ? execRes.value : execRes.value?.results || [];
        exec = execs.find((e) => String(e.id) === String(executionId));
        setExecution(exec || null);
        if (exec?.audit_plan) {
          try {
            const planData = await auditAPI.getPlan(exec.audit_plan);
            setPlan(planData);
          } catch {
            /* ok */
          }
        }
      }

      if (itemsRes.status === 'fulfilled') {
        const list = Array.isArray(itemsRes.value) ? itemsRes.value : itemsRes.value?.results || [];
        setItems(list);
      }
      if (progressRes.status === 'fulfilled') setProgress(progressRes.value);
      if (erRes.status === 'fulfilled') {
        const list = Array.isArray(erRes.value) ? erRes.value : erRes.value?.results || [];
        setEvidenceReqs(list);
      }

      try {
        const [uRes, dRes] = await Promise.allSettled([userAPI.getUsers(), departmentAPI.getAll()]);
        if (uRes.status === 'fulfilled') {
          setUsers(Array.isArray(uRes.value) ? uRes.value : uRes.value?.results || []);
        }
        if (dRes.status === 'fulfilled') {
          setDepartments(Array.isArray(dRes.value) ? dRes.value : dRes.value?.results || []);
        }
      } catch {
        /* ok */
      }
    } catch (err) {
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  }, [executionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerateChecklist = async () => {
    if (!plan?.framework) {
      showToast('الخطة غير مرتبطة بإطار عمل', 'error');
      return;
    }
    try {
      const res = await auditChecklistAPI.generateFromFramework(executionId, plan.framework);
      showToast(res.message || `تم توليد ${res.count} بند`);
      loadData();
    } catch (err) {
      showToast(err?.response?.data?.error || 'فشل التوليد', 'error');
    }
  };

  const handleStatusChange = useCallback(
    async (itemId, newStatus) => {
      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, status: newStatus } : i)));
      try {
        await auditChecklistAPI.updateItem(itemId, { status: newStatus });
        const p = await auditChecklistAPI.getProgress(executionId);
        setProgress(p);
      } catch {
        showToast('فشل الحفظ', 'error');
      }
    },
    [executionId]
  );

  const handleNotesChange = useCallback((itemId, value) => {
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, notes: value } : i)));
    setPendingNotes((prev) => ({ ...prev, [itemId]: value }));
  }, []);

  const handleNotesBlur = useCallback(
    async (itemId) => {
      const notes = pendingNotes[itemId];
      if (notes === undefined) return;
      try {
        await auditChecklistAPI.updateItem(itemId, { notes });
        setPendingNotes((prev) => {
          const n = { ...prev };
          delete n[itemId];
          return n;
        });
      } catch {
        showToast('فشل حفظ الملاحظات', 'error');
      }
    },
    [pendingNotes]
  );

  const handleRespondER = useCallback(
    async (reqId, newStatus) => {
      try {
        await evidenceRequestAPI.respond(reqId, { status: newStatus });
        showToast('تم التحديث');
        const erRes = await evidenceRequestAPI.getAll({ execution: executionId });
        const list = Array.isArray(erRes) ? erRes : erRes?.results || [];
        setEvidenceReqs(list);
      } catch {
        showToast('فشل التحديث', 'error');
      }
    },
    [executionId]
  );

  const handleExportExcel = useCallback(async () => {
    try {
      // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
      const { utils, writeFile } = await import('xlsx');
      const data = items.map((i) => ({
        'كود الضابط': i.control_ref || '',
        'اسم الضابط': i.control_name || '',
        المجال: i.domain || '',
        الحالة: STATUS_CFG[i.status]?.label || i.status,
        الملاحظات: i.notes || '',
      }));
      const ws = utils.json_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Checklist');
      ws['!cols'] = [{ wch: 15 }, { wch: 40 }, { wch: 20 }, { wch: 15 }, { wch: 40 }];
      writeFile(wb, `audit-checklist-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, [items]);

  /* ── Derived ── */
  const domains = useMemo(() => {
    const set = new Set(items.map((i) => i.domain).filter(Boolean));
    return [...set].sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    let f = items;
    if (domainFilter) f = f.filter((i) => i.domain === domainFilter);
    if (statusFilter) f = f.filter((i) => i.status === statusFilter);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      f = f.filter(
        (i) =>
          (i.control_ref || '').toLowerCase().includes(q) ||
          (i.control_name || '').toLowerCase().includes(q)
      );
    }
    return f;
  }, [items, domainFilter, statusFilter, searchTerm]);

  const stats = useMemo(() => {
    const s = {
      total: items.length,
      assessed: 0,
      compliant: 0,
      non_compliant: 0,
      observation: 0,
      not_applicable: 0,
    };
    items.forEach((i) => {
      if (i.status !== 'not_assessed') s.assessed++;
      if (i.status === 'compliant') s.compliant++;
      if (i.status === 'non_compliant') s.non_compliant++;
      if (i.status === 'observation' || i.status === 'partially_compliant') s.observation++;
      if (i.status === 'not_applicable') s.not_applicable++;
    });
    return s;
  }, [items]);

  /* ── Render ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="mr-3 text-slate-600 dark:text-slate-300">جاري التحميل...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              تنفيذ التدقيق {plan ? `— ${plan.title}` : ''}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {plan?.framework_name && `الإطار: ${plan.framework_name}`}
              {execution?.status && ` · الحالة: ${execution.status}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {items.length === 0 && plan?.framework && (
            <button
              onClick={handleGenerateChecklist}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
            >
              <Shield className="h-4 w-4" />
              توليد Checklist من الإطار
            </button>
          )}
          <button
            onClick={handleExportExcel}
            disabled={items.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
            aria-label="تصدير Excel"
          >
            <Download className="h-4 w-4" />
            تصدير Excel
          </button>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            تحديث
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {progress && progress.total > 0 && <ProgressBar progress={progress} />}

      {/* Stats */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            label="إجمالي البنود"
            value={stats.total}
            icon={FileText}
            color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          <StatCard
            label="تم تقييمه"
            value={stats.assessed}
            icon={CheckCircle2}
            color="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400"
          />
          <StatCard
            label="مطابق"
            value={stats.compliant}
            icon={CheckCircle2}
            color="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <StatCard
            label="غير مطابق"
            value={stats.non_compliant}
            icon={XCircle}
            color="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
          />
          <StatCard
            label="ملاحظة / جزئي"
            value={stats.observation}
            icon={AlertTriangle}
            color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
          />
          <StatCard
            label="لا ينطبق"
            value={stats.not_applicable}
            icon={Minus}
            color="bg-gray-100 text-gray-600 dark:bg-gray-700/30 dark:text-gray-400"
          />
        </div>
      )}

      {/* Domain Progress */}
      {progress?.by_domain?.length > 0 && <DomainProgress domains={progress.by_domain} />}

      {/* Filters */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="بحث بالكود أو الاسم..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-2 border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
          >
            <option value="">كل المجالات</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
          >
            <option value="">كل الحالات</option>
            {Object.entries(STATUS_CFG).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Checklist Table */}
      <ChecklistTable
        items={items}
        filteredItems={filteredItems}
        handleStatusChange={handleStatusChange}
        handleNotesChange={handleNotesChange}
        handleNotesBlur={handleNotesBlur}
        onRequestEvidence={(item) => {
          setModalItem(item);
          setModalOpen(true);
        }}
      />

      {/* Evidence Requests Table */}
      <EvidenceRequestsTable evidenceReqs={evidenceReqs} handleRespondER={handleRespondER} />

      {/* Evidence Request Modal */}
      <EvidenceRequestModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setModalItem(null);
        }}
        item={modalItem}
        executionId={executionId}
        users={users}
        departments={departments}
        onCreated={() => {
          showToast('تم إرسال طلب الدليل');
          evidenceRequestAPI.getAll({ execution: executionId }).then((res) => {
            const list = Array.isArray(res) ? res : res?.results || [];
            setEvidenceReqs(list);
          });
        }}
      />
    </div>
  );
}
