import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronRight,
  AlertTriangle,
  Loader2,
  Edit2,
  Plus,
  CheckCircle2,
  Clock,
  Paperclip,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { PageCard } from '../components/ui/PageCard';
import FindingForm from '../components/audit/FindingForm';
import NonConformityForm from '../components/audit/NonConformityForm';
import EvidenceUpload from '../components/audit/EvidenceUpload';
import { auditAPI } from '../services/api';

// ── Constants ─────────────────────────────────────────────────────────────────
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

const NC_STATUS_BADGE = {
  open: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  closed: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  verified: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

// next allowed statuses
const FINDING_STATUS_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved', 'open'],
  resolved: ['verified', 'in_progress'],
  verified: ['closed'],
  closed: [],
};

const STATUS_LABELS = {
  open: 'مفتوح',
  in_progress: 'قيد المعالجة',
  resolved: 'تم الحل',
  verified: 'تم التحقق',
  closed: 'مغلق',
};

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

// ── Info row ─────────────────────────────────────────────────────────────────
function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-sm text-slate-900 dark:text-white">{children ?? '—'}</span>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AuditFindingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [finding, setFinding] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const [nc, setNc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [transitioning, setTrans] = useState(false);

  const [editFinding, setEditFinding] = useState(false);
  const [ncFormOpen, setNcFormOpen] = useState(false);
  const [editNc, setEditNc] = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, evRes] = await Promise.allSettled([
        auditAPI.getFinding(id),
        auditAPI.getEvidence({ finding: id }),
      ]);
      if (fRes.status === 'fulfilled') {
        const f = fRes.value;
        setFinding(f);
        setNc(f.non_conformity ?? null);
      }
      if (evRes.status === 'fulfilled') {
        const d = evRes.value;
        setEvidences(Array.isArray(d) ? d : (d?.results ?? []));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Status transition ──
  const handleTransition = async (newStatus) => {
    setTrans(true);
    try {
      const updated = await auditAPI.updateFinding(finding.id, { status: newStatus });
      setFinding(updated);
      showToast(`تم تغيير الحالة إلى ${STATUS_LABELS[newStatus]}`);
    } catch {
      showToast('فشل تغيير الحالة', 'error');
    } finally {
      setTrans(false);
    }
  };

  // ── Evidence handlers ──
  const handleEvidenceUploaded = (saved) => {
    setEvidences((prev) => [...prev, saved]);
    showToast('تم رفع الملف');
  };
  const handleEvidenceDeleted = (deletedId) => {
    setEvidences((prev) => prev.filter((e) => e.id !== deletedId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!finding) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-500 dark:text-slate-400">
        <AlertTriangle className="h-10 w-10 opacity-40" />
        <p>لم يتم العثور على الملاحظة</p>
        <Button variant="outline" onClick={() => navigate('/audit-findings')}>
          العودة للقائمة
        </Button>
      </div>
    );
  }

  const nextStatuses = FINDING_STATUS_TRANSITIONS[finding.status] ?? [];

  return (
    <div className="flex flex-col gap-6 p-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/audit-findings" className="hover:text-slate-700 dark:hover:text-slate-200">
          ملاحظات التدقيق
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-slate-900 dark:text-white font-medium truncate max-w-xs">
          {finding.title}
        </span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[finding.severity] ?? ''}`}
            >
              {finding.severity_display ?? finding.severity}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[finding.status] ?? ''}`}
            >
              {finding.status_display ?? finding.status}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">{finding.title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" onClick={() => setEditFinding(true)}>
            <Edit2 className="h-4 w-4 me-1" />
            تعديل
          </Button>
        </div>
      </div>

      {/* Status transitions */}
      {nextStatuses.length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-slate-500 dark:text-slate-400">انتقال الحالة:</span>
          {nextStatuses.map((s) => (
            <Button
              key={s}
              variant="outline"
              onClick={() => handleTransition(s)}
              disabled={transitioning}
            >
              {transitioning && <Loader2 className="h-3.5 w-3.5 animate-spin me-1" />}
              {STATUS_LABELS[s]}
            </Button>
          ))}
        </div>
      )}

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: details */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Description */}
          <PageCard>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">الوصف</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {finding.description}
            </p>
            {finding.recommendation && (
              <>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-4 mb-1">
                  التوصية
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-line">
                  {finding.recommendation}
                </p>
              </>
            )}
          </PageCard>

          {/* Non-Conformity */}
          <PageCard>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                عدم المطابقة
              </h2>
              {!nc && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditNc(null);
                    setNcFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 me-1" />
                  إضافة
                </Button>
              )}
            </div>
            {nc ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${NC_STATUS_BADGE[nc.status] ?? ''}`}
                  >
                    {nc.status_display ?? nc.status}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditNc(nc);
                      setNcFormOpen(true);
                    }}
                  >
                    <Edit2 className="h-3.5 w-3.5 me-1" />
                    تعديل
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <InfoRow label="السبب الجذري">{nc.root_cause}</InfoRow>
                  <InfoRow label="طريقة التحليل">{nc.root_cause_method}</InfoRow>
                  <InfoRow label="الإجراء التصحيحي">{nc.corrective_action}</InfoRow>
                  {nc.preventive_action && (
                    <InfoRow label="الإجراء الوقائي">{nc.preventive_action}</InfoRow>
                  )}
                  <InfoRow label="المسؤول">{nc.responsible_name}</InfoRow>
                  {nc.target_date && <InfoRow label="التاريخ المستهدف">{nc.target_date}</InfoRow>}
                  {nc.verification_date && (
                    <InfoRow label="تاريخ التحقق">{nc.verification_date}</InfoRow>
                  )}
                  {nc.verified_by_name && (
                    <InfoRow label="تم التحقق بواسطة">{nc.verified_by_name}</InfoRow>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">
                لا يوجد سجل لعدم المطابقة
              </p>
            )}
          </PageCard>

          {/* Evidence */}
          <PageCard>
            <div className="flex items-center gap-2 mb-4">
              <Paperclip className="h-4 w-4 text-slate-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                الأدلة والمرفقات
                {evidences.length > 0 && (
                  <span className="ms-2 text-sm font-normal text-slate-500">
                    ({evidences.length})
                  </span>
                )}
              </h2>
            </div>
            <EvidenceUpload
              findingId={finding.id}
              evidences={evidences}
              onUploaded={handleEvidenceUploaded}
              onDeleted={handleEvidenceDeleted}
            />
          </PageCard>
        </div>

        {/* Right: metadata */}
        <div className="flex flex-col gap-6">
          <PageCard>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
              معلومات الملاحظة
            </h2>
            <div className="space-y-3">
              <InfoRow label="خطة التدقيق">
                <Link
                  to={`/audit-plans/${finding.audit_plan}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  خطة #{finding.audit_plan}
                </Link>
              </InfoRow>
              <InfoRow label="المسؤول">{finding.owner_name}</InfoRow>
              <InfoRow label="مرجع الضابط">{finding.control_label}</InfoRow>
              <InfoRow label="تاريخ الاستحقاق">
                {finding.due_date ? (
                  <span
                    className={
                      new Date(finding.due_date) < new Date() &&
                      finding.status !== 'closed' &&
                      finding.status !== 'verified'
                        ? 'text-red-600 dark:text-red-400 font-medium'
                        : ''
                    }
                  >
                    {finding.due_date}
                  </span>
                ) : (
                  '—'
                )}
              </InfoRow>
              <InfoRow label="أنشئ بواسطة">{finding.created_by_name}</InfoRow>
              <InfoRow label="تاريخ الإنشاء">
                {finding.created_at
                  ? new Date(finding.created_at).toLocaleDateString('ar-SA')
                  : '—'}
              </InfoRow>
            </div>
          </PageCard>
        </div>
      </div>

      {/* Edit finding modal */}
      {editFinding && (
        <FindingForm
          finding={finding}
          onSave={(saved) => {
            setFinding(saved);
            setEditFinding(false);
            showToast('تم تعديل الملاحظة');
          }}
          onClose={() => setEditFinding(false)}
        />
      )}

      {/* NC form modal */}
      {ncFormOpen && (
        <NonConformityForm
          nc={editNc}
          findingId={finding.id}
          onSave={(saved) => {
            setNc(saved);
            setNcFormOpen(false);
            setEditNc(null);
            showToast(editNc ? 'تم تعديل عدم المطابقة' : 'تم تسجيل عدم المطابقة');
          }}
          onClose={() => {
            setNcFormOpen(false);
            setEditNc(null);
          }}
        />
      )}
    </div>
  );
}
