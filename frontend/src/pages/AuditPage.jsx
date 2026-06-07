import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, AlertTriangle, CheckCircle2, Clock, ChevronLeft, Plus } from 'lucide-react';
import { PageCard, StatCard } from '../components/ui';
import EmptyState from '../components/common/EmptyState';
import { AuditOverviewSkeleton } from '../components/common/PageSkeletons';
import { auditAPI } from '../services/api';
import { useUI } from '../context/useUI';

// ── Badge styles (mirrored from AuditPlanningPage / AuditFindingsPage) ─────────

const PLAN_STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  planned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const FINDING_SEVERITY_BADGE = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  major: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  minor: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  observation: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  opportunity: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

// ── Helpers ─────────────────────────────────────────────────────────────────────

function extractList(response) {
  if (Array.isArray(response)) return response;
  if (response && Array.isArray(response.results)) return response.results;
  return [];
}

function PlanStatusBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${PLAN_STATUS_BADGE[status] || PLAN_STATUS_BADGE.draft}`}
    >
      {label || status}
    </span>
  );
}

function FindingSeverityBadge({ severity, label }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${FINDING_SEVERITY_BADGE[severity] || ''}`}
    >
      {label || severity}
    </span>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────────

export default function AuditPage() {
  const { t } = useUI();

  const [plans, setPlans] = useState([]);
  const [findings, setFindings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [plansRes, findingsRes, dashRes] = await Promise.allSettled([
          auditAPI.getPlans(),
          auditAPI.getFindings({ status: 'open' }),
          auditAPI.getDashboard(),
        ]);

        if (plansRes.status === 'fulfilled') setPlans(extractList(plansRes.value));
        if (findingsRes.status === 'fulfilled') setFindings(extractList(findingsRes.value));
        if (dashRes.status === 'fulfilled') setStats(dashRes.value);
      } catch {
        setError(t('auditPage.loadError') || 'فشل تحميل بيانات التدقيق');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [t]);

  if (loading) return <AuditOverviewSkeleton />;

  if (error)
    return (
      <div className="space-y-6">
        <PageHeader t={t} />
        <div className="rounded-2xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-500" />
          <p className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 text-xs text-red-500 underline hover:text-red-700"
          >
            {t('common.retry') || 'إعادة المحاولة'}
          </button>
        </div>
      </div>
    );

  const recentPlans = plans.slice(0, 5);
  const openFindings = findings.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader t={t} />
        <Link
          to="/audit-plans"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {t('auditPage.newPlan') || 'إنشاء خطة تدقيق'}
        </Link>
      </div>

      {/* ── Stats cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label={t('auditPage.stats.totalPlans') || 'إجمالي الخطط'}
          value={stats?.total_plans ?? plans.length}
          icon={ClipboardList}
        />
        <StatCard
          label={t('auditPage.stats.activePlans') || 'خطط قيد التنفيذ'}
          value={stats?.active_plans_count ?? 0}
          icon={Clock}
          variant="primary"
        />
        <StatCard
          label={t('auditPage.stats.totalFindings') || 'إجمالي الملاحظات'}
          value={stats?.total_findings ?? 0}
          icon={AlertTriangle}
          variant="warning"
        />
        <StatCard
          label={t('auditPage.stats.overdueFindings') || 'ملاحظات متأخرة'}
          value={stats?.overdue_findings ?? 0}
          icon={AlertTriangle}
          variant="danger"
        />
      </div>

      {/* ── Audit plans ─────────────────────────────────────────────────────── */}
      <PageCard title={t('auditPage.cardTitle')} subtitle={t('auditPage.cardSubtitle')}>
        {recentPlans.length === 0 ? (
          <EmptyState
            title={t('auditPage.noPlans') || 'لا توجد خطط تدقيق'}
            message={t('auditPage.noPlansMsg') || 'ابدأ بإنشاء خطة تدقيق جديدة'}
            action={
              <Link
                to="/audit-plans"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                {t('auditPage.newPlan') || 'إنشاء خطة'}
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {recentPlans.map((plan) => (
              <Link
                key={plan.id}
                to={`/audit-plans/${plan.id}`}
                className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-right shadow-sm shadow-slate-200/60 hover:border-blue-300 hover:shadow-md dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-black/10 transition-all"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    #{plan.id}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {plan.title}
                  </h3>
                  <span className="ms-auto">
                    <PlanStatusBadge status={plan.status} label={plan.status_display} />
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-500 dark:text-slate-400">
                  {plan.audit_type_display && <span>{plan.audit_type_display}</span>}
                  {plan.lead_auditor_name && (
                    <span>
                      {t('auditPage.leadAuditor') || 'المدقق الرئيسي'}: {plan.lead_auditor_name}
                    </span>
                  )}
                  {plan.start_date && (
                    <span>
                      {plan.start_date} → {plan.end_date || '—'}
                    </span>
                  )}
                  {plan.findings_count != null && (
                    <span className="font-medium">
                      {t('auditPage.openFindings')} {plan.findings_count}
                    </span>
                  )}
                </div>
              </Link>
            ))}

            {plans.length > 5 && (
              <div className="pt-1 text-center">
                <Link
                  to="/audit-plans"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 font-medium"
                >
                  {t('auditPage.viewAllPlans') || `عرض كل الخطط (${plans.length})`}
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        )}
      </PageCard>

      {/* ── Open findings ────────────────────────────────────────────────────── */}
      <PageCard
        title={t('auditPage.openFindingsTitle') || 'الملاحظات المفتوحة'}
        subtitle={
          t('auditPage.openFindingsSubtitle') || 'أحدث الملاحظات المفتوحة التي تستدعي المتابعة'
        }
      >
        {openFindings.length === 0 ? (
          <EmptyState
            title={t('auditPage.noFindings') || 'لا توجد ملاحظات مفتوحة'}
            message={t('auditPage.noFindingsMsg') || 'جميع الملاحظات مغلقة أو لا توجد ملاحظات بعد'}
          />
        ) : (
          <div className="space-y-3">
            {openFindings.map((f) => (
              <Link
                key={f.id}
                to={`/audit-findings/${f.id}`}
                className="flex flex-col gap-1.5 rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-right shadow-sm shadow-slate-200/60 hover:border-orange-300 hover:shadow-md dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-black/10 transition-all"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="flex-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {f.title}
                  </h3>
                  <FindingSeverityBadge severity={f.severity} label={f.severity_display} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-500 dark:text-slate-400">
                  {f.owner_name && (
                    <span>
                      {t('auditPage.owner') || 'المالك'}: {f.owner_name}
                    </span>
                  )}
                  {f.due_date && (
                    <span>
                      {t('auditPage.dueDate') || 'الموعد النهائي'}: {f.due_date}
                    </span>
                  )}
                </div>
              </Link>
            ))}

            <div className="pt-1 text-center">
              <Link
                to="/audit-findings"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 font-medium"
              >
                {t('auditPage.viewAllFindings') || 'عرض كل الملاحظات'}
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </PageCard>

      {/* ── Quick links ─────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        <Link
          to="/audit-plans"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
        >
          <ClipboardList className="h-4 w-4" />
          {t('auditPage.allPlans') || 'كل خطط التدقيق'}
        </Link>
        <Link
          to="/audit-findings"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-orange-400 transition-colors"
        >
          <AlertTriangle className="h-4 w-4" />
          {t('auditPage.allFindings') || 'كل الملاحظات'}
        </Link>
      </div>
    </div>
  );
}

function PageHeader({ t }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auditPage.title')}</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('auditPage.subtitle')}</p>
    </div>
  );
}
