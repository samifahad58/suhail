import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Shield,
  RefreshCw,
  Activity,
  Archive,
  TrendingDown,
  CheckSquare,
  Plus,
  ClipboardList,
  BarChart3,
  FileCheck,
  ExternalLink,
  Loader2,
  Download,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/useApp';
import { complianceAPI, dashboardAPI } from '../services/api';
import { riskAppetiteAPI } from '../services/riskAPI';
import { useUI } from '../context/useUI';
import ErrorState from '../components/common/ErrorState';
import {
  KpiCard,
  RiskDistChart,
  WorkflowChart,
  TaskStatusChart,
  HeatmapSection,
  RecentActivitySection,
  AppetiteViolations,
  PolicyReviewAlerts,
  DIST_COLORS,
  SEVERITY_I18N,
} from './dashboard/DashboardWidgets';
import TPRMWidget from './dashboard/TPRMWidget';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  ChartBlock,
  theme as reportTheme,
} from '../services/pdfReport';
import { drawPieCanvas, drawBarCanvas } from './export-utils/charts';

// ── Module-level constants ────────────────────────────────────────────────────
const WORKFLOW_STAGES_DASH = [
  'Draft',
  'Open',
  'In Progress',
  'Assessed',
  'Treated',
  'Accepted',
  'Closed',
];
const SEVERITY_KEYS = ['Very Low', 'Low', 'Moderate', 'High', 'Catastrophic'];
const TASK_STATUS_KEYS = ['Pending', 'In Progress', 'Completed'];

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'dashboard.goodMorning';
  if (hour < 18) return 'dashboard.goodAfternoon';
  return 'dashboard.goodEvening';
}

export default function DashboardPage() {
  const { risks, loading, error, fetchInitialData } = useApp();
  const { t, lang } = useUI();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reviewAlerts, setReviewAlerts] = useState(null);
  const [appetiteViolations, setAppetiteViolations] = useState([]);

  const [dashData, setDashData] = useState(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [dashError, setDashError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setDashLoading(true);
    setDashError(null);
    try {
      const res = await dashboardAPI.getSummary();
      setDashData(res.data);
    } catch (err) {
      setDashError(err?.message || 'Failed to load dashboard');
    } finally {
      setDashLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    complianceAPI
      .getReviewAlerts()
      .then((data) => setReviewAlerts(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    riskAppetiteAPI
      .getViolations()
      .then((res) => setAppetiteViolations(res.violations || []))
      .catch(() => {});
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([fetchInitialData(), fetchDashboard()]);
    } catch {
      // silently ignore
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchInitialData, fetchDashboard]);

  const kpis = useMemo(() => {
    if (!dashData) {
      return {
        totalRisks: 0,
        totalAssets: 0,
        highRisks: 0,
        moderateRisks: 0,
        lowRisks: 0,
        complianceRate: 0,
        pendingTasks: 0,
        overdueCount: 0,
        treatedRisks: 0,
        avgReduction: 0,
      };
    }
    return {
      totalRisks: dashData.risks.total,
      totalAssets: dashData.assets.total,
      highRisks: dashData.risks.high_risks,
      moderateRisks: dashData.risks.moderate_risks,
      lowRisks: dashData.risks.low_risks,
      // Compliance rate from ComplianceControl (canonical, framework-based).
      // Was previously reading risks.compliance_rate which is treatment rate
      // — see backend payload `compliance.compliance_pct` (CC) vs
      // `risks.treatment_rate` (treated/total risks).
      complianceRate: dashData.compliance?.compliance_pct ?? 0,
      pendingTasks: dashData.treatments.pending_tasks,
      overdueCount: dashData.risks.overdue_count,
      treatedRisks: dashData.risks.treated_risks,
      avgReduction: dashData.risks.avg_reduction,
    };
  }, [dashData]);

  const riskDistribution = useMemo(() => {
    const br = dashData?.risks?.by_residual || {};
    const levels = {
      'Very Low': br.very_low || 0,
      Low: br.low || 0,
      Moderate: br.moderate || 0,
      High: br.high || 0,
      Catastrophic: br.catastrophic || 0,
    };
    return SEVERITY_KEYS.map((key) => ({
      name: t(`dashboard.severity.${SEVERITY_I18N[key]}`),
      value: levels[key],
      fill: DIST_COLORS[key],
    }));
  }, [dashData, t]);

  const workflowData = useMemo(() => {
    const bw = dashData?.risks?.by_workflow || {};
    return WORKFLOW_STAGES_DASH.map((stage) => ({
      stage: t(`dashboard.stages.${stage}`),
      count: bw[stage] || 0,
    }));
  }, [dashData, t]);

  const taskStatusData = useMemo(() => {
    const tr = dashData?.treatments || {};
    const counts = {
      Pending: tr.pending || 0,
      'In Progress': tr.in_progress || 0,
      Completed: tr.completed || 0,
    };
    return TASK_STATUS_KEYS.map((key) => ({
      name: t(`dashboard.taskStatuses.${key}`),
      value: counts[key],
      _key: key,
    }));
  }, [dashData, t]);

  const recentActivity = useMemo(() => {
    if (!dashData?.recent_activity) return [];
    return dashData.recent_activity.map((item) => {
      let label;
      if (item.type === 'risk') {
        label = `${t('dashboard.riskLabel')} ${item.title || item.label || '—'}`;
      } else if (item.type === 'treatment') {
        label = `${t('dashboard.taskLabel')} ${item.label || '—'}`;
      } else {
        label = `${t('dashboard.assetLabel')} ${item.label || '—'}`;
      }
      return { type: item.type, label, time: item.time };
    });
  }, [dashData, t]);

  const greetingKey = getGreetingKey();
  const displayName = user?.full_name || user?.username || '';
  const todayLabel = new Date().toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // ── PDF export — unified pdfReport service ────────────────────────────────
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();
  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current) return;
    try {
      await exportPDF(reportRef.current, {
        fileName: `dashboard-summary-${new Date().toISOString().split('T')[0]}.pdf`,
        orgName: 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('Dashboard PDF export failed:', err);
    }
  }, [exportPDF]);

  return (
    <div className="space-y-6">
      {/* ── Welcome Banner ───────────────────────────────────────────────── */}
      <div className="rounded-lg border border-slate-200 bg-white px-6 py-5 dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {todayLabel}
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t(greetingKey)}
              {displayName ? `, ${displayName}` : ''}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {t('dashboard.welcomeSubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => navigate('/risks/register', { state: { openCreate: true } })}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('dashboard.quickAddRisk')}
            </button>
            <button
              onClick={() => navigate('/risks/register')}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              {t('dashboard.quickRiskRegister')}
            </button>
            <button
              onClick={() => navigate('/compliance/frameworks')}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FileCheck className="h-3.5 w-3.5" />
              {t('dashboard.quickCompliance')}
            </button>
            <button
              onClick={() => navigate('/reports')}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {t('dashboard.quickReports')}
            </button>
          </div>
        </div>
      </div>

      {/* ── Error banner ────────────────────────────────────────────────── */}
      {(error || dashError) && <ErrorState message={error || dashError} onRetry={handleRefresh} />}

      {/* ── Risk Appetite Violations ─────────────────────────────────────── */}
      <AppetiteViolations appetiteViolations={appetiteViolations} t={t} />

      {/* ── Policy Review Alerts ─────────────────────────────────────────── */}
      <PolicyReviewAlerts reviewAlerts={reviewAlerts} />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('dashboard.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('dashboard.subtitle')}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            disabled={isExporting || dashLoading || !dashData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition"
            aria-label={t('exportButton.exportDashboard')}
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{isExporting ? t('common.exporting') : t('exportButton.exportDashboard')}</span>
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            <Clock className="h-3.5 w-3.5" />
            <span>{new Date().toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing || dashLoading}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? t('dashboard.refreshing') : t('dashboard.refresh')}
          </button>
        </div>
      </div>

      {/* ── KPI Cards ───────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          label={t('dashboard.totalRisks')}
          value={kpis.totalRisks}
          icon={AlertTriangle}
          variant="primary"
          onClick={() => navigate('/risks/register')}
          trend={kpis.totalRisks > 15 ? 'up' : 'stable'}
          trendLabel={kpis.totalRisks > 15 ? t('dashboard.aboveAverage') : t('dashboard.stable')}
          trendGood={false}
          isLoading={dashLoading}
        />
        <KpiCard
          label={t('dashboard.highRisks')}
          value={kpis.highRisks}
          icon={AlertTriangle}
          variant="danger"
          onClick={() => navigate('/risks/register?level=high')}
          trend={kpis.highRisks > 0 ? 'up' : 'stable'}
          trendLabel={
            kpis.highRisks > 0
              ? `${kpis.highRisks} ${t('dashboard.requiresTreatment')}`
              : t('dashboard.noHighRisks')
          }
          trendGood={false}
          isLoading={dashLoading}
          isEmpty={!dashLoading && kpis.highRisks === 0}
          emptyLabel={t('dashboard.envSafe')}
        />
        <KpiCard
          label={t('dashboard.totalAssets')}
          value={kpis.totalAssets}
          icon={Archive}
          variant="default"
          onClick={() => navigate('/assets')}
          trend="stable"
          trendLabel={t('dashboard.upToDate')}
          isLoading={dashLoading}
        />
        <KpiCard
          label={t('dashboard.complianceRate')}
          value={`${kpis.complianceRate}%`}
          icon={Shield}
          variant="success"
          trend={kpis.complianceRate >= 70 ? 'up' : kpis.complianceRate >= 40 ? 'stable' : 'down'}
          trendLabel={
            kpis.complianceRate >= 70
              ? t('dashboard.good')
              : kpis.complianceRate >= 40
                ? t('dashboard.acceptable')
                : t('dashboard.needsImprovement')
          }
          trendGood={true}
          isLoading={dashLoading}
        />
        <KpiCard
          label={t('dashboard.openTasks')}
          value={kpis.pendingTasks}
          icon={Activity}
          variant="warning"
          onClick={() => navigate('/tasks?filter=open')}
          trend={kpis.pendingTasks > 5 ? 'up' : 'stable'}
          trendLabel={
            kpis.pendingTasks > 5 ? t('dashboard.needsFollowUp') : t('dashboard.underControl')
          }
          trendGood={false}
          isLoading={dashLoading}
          isEmpty={!dashLoading && kpis.pendingTasks === 0}
          emptyLabel={t('dashboard.allTasksDone')}
        />
        <KpiCard
          label={t('dashboard.reductionRate')}
          // When no risks have been treated yet, the inherent→residual delta
          // is not meaningful — render an em-dash rather than a misleading 0%
          // (or worse, a non-zero value computed against untreated risks).
          value={kpis.treatedRisks > 0 ? `${kpis.avgReduction}%` : '—'}
          icon={TrendingDown}
          variant="success"
          trend={
            kpis.treatedRisks === 0
              ? 'stable'
              : kpis.avgReduction >= 30
                ? 'down'
                : kpis.avgReduction >= 10
                  ? 'stable'
                  : 'up'
          }
          trendLabel={
            kpis.treatedRisks === 0
              ? t('dashboard.noTreatedYet')
              : kpis.avgReduction >= 30
                ? t('dashboard.goodReduction')
                : kpis.avgReduction >= 10
                  ? t('dashboard.moderateReduction')
                  : t('dashboard.needsImprovement')
          }
          trendGood={true}
          isLoading={dashLoading}
        />
        <KpiCard
          label={t('dashboard.treatedClosed')}
          value={kpis.treatedRisks}
          icon={CheckSquare}
          variant="success"
          onClick={() => navigate('/risks/register')}
          trend={kpis.treatedRisks > 0 ? 'up' : 'stable'}
          trendLabel={
            kpis.totalRisks > 0
              ? `${Math.round((kpis.treatedRisks / kpis.totalRisks) * 100)}% ${t('dashboard.ofTotal')}`
              : t('dashboard.none')
          }
          trendGood={true}
          isLoading={dashLoading}
        />
      </div>

      {/* ── Charts Row ──────────────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <RiskDistChart dashLoading={dashLoading} riskDistribution={riskDistribution} t={t} />
        <WorkflowChart dashLoading={dashLoading} workflowData={workflowData} t={t} />
        <TaskStatusChart dashLoading={dashLoading} taskStatusData={taskStatusData} t={t} />
      </div>

      {/* ── Heatmap + Recent Activity ────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <HeatmapSection loading={loading} risks={risks} t={t} />
        <RecentActivitySection
          dashLoading={dashLoading}
          recentActivity={recentActivity}
          t={t}
          lang={lang}
        />
      </div>

      {/* ── TPRM Widget ───────────────────────────────────────────────────── */}
      <TPRMWidget />

      {/* ── Overdue Alert ────────────────────────────────────────────────── */}
      {!dashLoading && kpis.overdueCount > 0 && (
        <div
          className="flex cursor-pointer items-center gap-4 rounded-lg border border-amber-300 bg-amber-50 p-4 transition-all hover:shadow-md dark:border-amber-500/30 dark:bg-amber-500/10"
          onClick={() => navigate('/tasks?filter=overdue')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/tasks?filter=overdue')}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
            <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-amber-800 dark:text-amber-400">
              {t('dashboard.overdueAlert')}
            </h4>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {t('dashboard.youHave')} <strong>{kpis.overdueCount}</strong>{' '}
              {t('dashboard.overdueAlertDesc')}
            </p>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-amber-400" />
        </div>
      )}

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {dashData && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <DashboardReportShell
            ref={reportRef}
            kpis={kpis}
            dashData={dashData}
            riskDistribution={riskDistribution}
            todayLabel={todayLabel}
          />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Dashboard report                                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */

// Mirror DashboardWidgets.DIST_COLORS into hex (charts.js draws on Canvas
// so it can't read CSS variables). Keeps the on-screen pie and the PDF
// pie reading identically.
const PDF_DIST_HEX = {
  'Very Low': '#94a3b8',
  Low: '#22c55e',
  Moderate: '#0ea5e9',
  High: '#f59e0b',
  Catastrophic: '#dc2626',
};

const PDF_WORKFLOW_HEX = '#0F2440'; // brand navy

// Format an ISO datetime as "YYYY-MM-DD HH:MM" for the report activity
// table. The backend ships full microsecond precision + timezone; the on-
// screen widget renders relative time ("3 hours ago") via a formatter
// component, but in the PDF we need an absolute, locale-neutral stamp
// the user can scan at a glance.
const fmtReportTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const DashboardReportShell = React.forwardRef(function DashboardReportShell(
  { kpis, dashData, riskDistribution, todayLabel },
  ref
) {
  const today = new Date().toISOString().slice(0, 10);

  // Pie chart — risk distribution by RESIDUAL band (matches on-screen card)
  const distPng = React.useMemo(() => {
    const slices = (riskDistribution || [])
      .filter((s) => (s.value ?? 0) > 0)
      .map((s, idx) => ({
        label: s.name,
        value: s.value,
        // riskDistribution uses CSS oklch fills; map back through the level key
        color: PDF_DIST_HEX[Object.keys(PDF_DIST_HEX)[idx]] || '#64748b',
      }));
    if (!slices.length) return null;
    return drawPieCanvas(slices, 360, 280);
  }, [riskDistribution]);

  // Bar chart — risks per workflow stage. Use the RAW English stage names
  // straight from dashData.risks.by_workflow (the on-screen `workflowData`
  // we previously passed in went through t('dashboard.stages.*') which
  // produced Arabic labels that drawBarCanvas truncates at 9 chars — leaving
  // mid-letter cuts like "...قيد الآن" instead of "قيد التنفيذ"). English
  // stage names ("Open", "In Progress", "Completed") all fit cleanly.
  const byWorkflowRaw = dashData?.risks?.by_workflow || {};
  const workflowPng = React.useMemo(() => {
    const rows = Object.entries(byWorkflowRaw)
      .filter(([, count]) => (count ?? 0) > 0)
      .map(([stage, count]) => ({ stage, count }));
    if (!rows.length) return null;
    return drawBarCanvas(
      rows.map((r) => r.stage),
      rows.map((r) => r.count),
      rows.map(() => PDF_WORKFLOW_HEX),
      520,
      220
    );
  }, [byWorkflowRaw]);

  // Recent activity — read the RAW backend payload rather than the
  // on-screen `recentActivity` array. The on-screen version prefixes each
  // row with an Arabic localised type label ("مهمة:", "مخاطرة:") which
  // is redundant with the report's TYPE column AND was rendering corrupted
  // in the PDF cell ("مهمة:" came out as "معه:") due to bidi reshaping
  // of the mixed Arabic-Latin string inside an LTR table cell.
  const recentActivityRaw = dashData?.recent_activity || [];

  // Bar chart — treatment plan completion by status
  const treatments = dashData?.treatments || {};
  const treatmentPng = React.useMemo(() => {
    const data = [
      { label: 'Pending', value: treatments.pending ?? 0, color: '#94a3b8' },
      { label: 'In Progress', value: treatments.in_progress ?? 0, color: '#3B7DD8' },
      { label: 'Completed', value: treatments.completed ?? 0, color: '#059669' },
    ].filter((d) => d.value > 0);
    if (!data.length) return null;
    return drawBarCanvas(
      data.map((d) => d.label),
      data.map((d) => d.value),
      data.map((d) => d.color),
      360,
      200
    );
  }, [treatments]);

  // Residual band breakdown — pulled from dashData.risks.by_residual for the
  // info table so the cover and the chart pie tell the same story.
  const byRes = dashData?.risks?.by_residual || {};
  const aboveAcceptable = (byRes.moderate || 0) + (byRes.high || 0) + (byRes.catastrophic || 0);

  return (
    <ReportShell
      ref={ref}
      orgName="Suhail"
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'GRC Dashboard Summary',
        titleAr: 'ملخص لوحة تحكم الحوكمة والمخاطر',
        subtitle: `${kpis.totalRisks} risks · ${aboveAcceptable} above acceptable threshold`,
        infoRows: [
          ['Total Risks', String(kpis.totalRisks)],
          ['Above Acceptable (≥10)', String(aboveAcceptable)],
          ['Critical (residual ≥16)', String((byRes.high || 0) + (byRes.catastrophic || 0))],
          ['Treated Risks', String(kpis.treatedRisks ?? 0)],
          ['Compliance Rate', `${kpis.complianceRate}%`],
          ['Pending Tasks', String(kpis.pendingTasks)],
          ['Total Assets', String(kpis.totalAssets)],
          ['Reporting Date', todayLabel],
          ['Generated At', today],
          ['Classification', 'Confidential'],
        ],
      }}
    >
      <SectionHeader title="Headline Metrics" subtitle="Current posture after controls" />
      <KpiGrid
        columns={4}
        items={[
          {
            label: 'Total Risks',
            value: kpis.totalRisks,
            color: reportTheme.colors.brand.navy,
          },
          {
            label: 'Above Acceptable',
            value: aboveAcceptable,
            sub: 'residual score ≥ 10',
            color:
              aboveAcceptable > 0
                ? reportTheme.colors.status.danger
                : reportTheme.colors.status.success,
            bg:
              aboveAcceptable > 0
                ? reportTheme.colors.status.dangerBg
                : reportTheme.colors.status.successBg,
          },
          {
            label: 'Compliance Rate',
            value: `${kpis.complianceRate}%`,
            color:
              kpis.complianceRate >= 70
                ? reportTheme.colors.status.success
                : kpis.complianceRate >= 40
                  ? reportTheme.colors.status.warning
                  : reportTheme.colors.status.danger,
          },
          {
            label: 'Pending Tasks',
            value: kpis.pendingTasks,
            sub: kpis.overdueCount ? `${kpis.overdueCount} overdue` : '',
            color:
              kpis.overdueCount > 0
                ? reportTheme.colors.status.warning
                : reportTheme.colors.brand.navy,
          },
        ]}
      />

      <SectionHeader title="Risk Distribution" subtitle="By residual band" />
      {distPng ? (
        <ChartBlock src={distPng} alt="Risk distribution by residual band" height={240} />
      ) : (
        <DataTable
          headers={[{ label: 'Band' }, { label: 'Count', align: 'center', width: 100 }]}
          rows={[
            ['Very Low', { value: byRes.very_low ?? 0, align: 'center' }],
            ['Low', { value: byRes.low ?? 0, align: 'center' }],
            ['Moderate', { value: byRes.moderate ?? 0, align: 'center' }],
            ['High', { value: byRes.high ?? 0, align: 'center' }],
            ['Catastrophic', { value: byRes.catastrophic ?? 0, align: 'center' }],
          ]}
        />
      )}

      <SectionHeader title="Workflow Stage" subtitle="Risks per stage of the GRC lifecycle" />
      {workflowPng ? (
        <ChartBlock src={workflowPng} alt="Risks per workflow stage" height={240} />
      ) : (
        <DataTable
          headers={[{ label: 'Stage' }, { label: 'Count', align: 'center', width: 100 }]}
          rows={Object.entries(byWorkflowRaw)
            .filter(([, count]) => (count ?? 0) > 0)
            .map(([stage, count]) => [stage, { value: count, align: 'center' }])}
        />
      )}

      <SectionHeader title="Treatment Plans" subtitle="Status mix across all active plans" />
      <KpiGrid
        columns={4}
        items={[
          { label: 'Total', value: treatments.total ?? 0, color: reportTheme.colors.brand.navy },
          {
            label: 'Pending',
            value: treatments.pending ?? 0,
            color: reportTheme.colors.text.muted,
          },
          {
            label: 'In Progress',
            value: treatments.in_progress ?? 0,
            color: reportTheme.colors.brand.blue,
          },
          {
            label: 'Completed',
            value: treatments.completed ?? 0,
            color: reportTheme.colors.status.success,
          },
        ]}
      />
      {treatmentPng && (
        <ChartBlock src={treatmentPng} alt="Treatment plans by status" height={240} />
      )}

      {recentActivityRaw.length > 0 && (
        <>
          <SectionHeader
            title="Recent Activity"
            subtitle={`Last ${Math.min(recentActivityRaw.length, 10)} events`}
          />
          <DataTable
            headers={[
              { label: 'Type', width: 100 },
              { label: 'Detail' },
              { label: 'When', width: 140, align: 'center' },
            ]}
            rows={recentActivityRaw.slice(0, 10).map((item) => [
              {
                value: (item.type || 'event').toUpperCase(),
                badge: true,
                bg:
                  item.type === 'risk'
                    ? reportTheme.colors.status.dangerBg
                    : item.type === 'treatment'
                      ? reportTheme.colors.status.infoBg
                      : reportTheme.colors.surface.borderSoft,
                color:
                  item.type === 'risk'
                    ? reportTheme.colors.status.dangerFg
                    : item.type === 'treatment'
                      ? reportTheme.colors.status.infoFg
                      : reportTheme.colors.text.body,
              },
              {
                value: item.title || item.label || '—',
                color: reportTheme.colors.brand.navy,
              },
              {
                value: fmtReportTime(item.time),
                align: 'center',
                color: reportTheme.colors.text.muted,
              },
            ])}
          />
        </>
      )}
    </ReportShell>
  );
});
