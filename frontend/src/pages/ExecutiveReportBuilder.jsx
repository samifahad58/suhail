import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { FileText, Download, Loader2, AlertTriangle } from 'lucide-react';
import { useUI } from '../context/useUI';
import { useBranding } from '../context/BrandingContext';
import { useAuth } from '../context/AuthContext';
import { executiveReportAPI, departmentAPI } from '../services/api';
import { PageCard } from '../components/ui';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  TextBlock,
  ChartBlock,
  theme as reportTheme,
} from '../services/pdfReport';
import { drawPieCanvas, drawBarCanvas } from './export-utils/charts';

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Local helpers                                                            */
/* ═══════════════════════════════════════════════════════════════════════════ */

const pctColor = (v) =>
  v >= 75
    ? reportTheme.colors.status.success
    : v >= 50
      ? reportTheme.colors.status.warning
      : reportTheme.colors.status.danger;

const overallGrcStatus = (es) => {
  if (!es) return 'amber';
  const { critical_risks: c, compliance_score_pct: cs, treatment_completion_pct: ts } = es;
  if (c > 3 || cs < 50 || ts < 20) return 'red';
  if (c === 0 && cs >= 80 && ts >= 70) return 'green';
  return 'amber';
};

const heatColor = (l, i) => {
  const s = l * i;
  if (s >= 20) return '#991b1b';
  if (s >= 15) return '#dc2626';
  if (s >= 10) return '#f59e0b';
  if (s >= 5) return '#16a34a';
  return '#22c55e';
};

const formatDomain = (n) =>
  (n || '')
    .replace(/_/g, ' ')
    .replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

const formatRole = (role) => {
  const overrides = { grc_manager: 'GRC Manager', it_admin: 'IT Admin', ciso: 'CISO' };
  return (
    overrides[role] ||
    (role || '')
      .replace(/_/g, ' ')
      .replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
  );
};

const STATUS_LABEL = { green: 'Green', amber: 'Amber', red: 'Red' };
const STATUS_FG = { green: '#15803d', amber: '#b45309', red: '#b91c1c' };
const STATUS_BG = { green: '#dcfce7', amber: '#fef3c7', red: '#fee2e2' };

/**
 * "High (16)" when both are present, "N/A" when the score is missing
 * (level comes back as "N/A" from the backend in that case — we don't
 * want "N/A (null)" rendered).
 */
const formatLevelScore = (level, score) => {
  const safeLevel = level || 'N/A';
  return score != null ? `${safeLevel} (${score})` : safeLevel;
};

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Page                                                                     */
/* ═══════════════════════════════════════════════════════════════════════════ */
export default function ExecutiveReportBuilder() {
  const { t } = useUI();
  const { branding } = useBranding();
  useAuth();
  const reportRef = useRef(null);

  const [config, setConfig] = useState({ report_type: 'all', period: 'quarterly' });
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState([]);

  const { exportPDF, isExporting } = useReportPDFExport();

  useEffect(() => {
    departmentAPI
      .getAll()
      .then((res) => setDepartments(Array.isArray(res) ? res : (res.results ?? [])))
      .catch(() => {});
  }, []);

  /* ── Generate ────────────────────────────────────────────────────────── */
  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { ...config };
      if (department) params.department = department;
      const data = await executiveReportAPI.generate(params);
      setReportData(data);
    } catch (err) {
      console.error(err);
      setError(t('execReport.generateError'));
    } finally {
      setLoading(false);
    }
  }, [config, department, t]);

  /* ── Export PDF — delegates to unified shell ─────────────────────────── */
  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current || !reportData) return;
    const periodLabel = reportData.meta?.period_label || config.period;
    const today = new Date().toISOString().slice(0, 10);
    try {
      await exportPDF(reportRef.current, {
        fileName: `GRC_Executive_Report_${periodLabel}_${today}.pdf`,
        orgName: branding?.organization_name || 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      setError(t('execReport.exportError'));
    }
  }, [reportData, config, branding, exportPDF, t]);

  /* ── Pre-render charts (Canvas → PNG data URLs) ──────────────────────── */
  const charts = useMemo(() => {
    if (!reportData) return {};
    const es = reportData.executive_summary;
    const cs = reportData.compliance_section;

    const pieSlices = es
      ? [
          { color: '#dc2626', value: es.critical_risks || 0 },
          { color: '#f97316', value: es.high_risks || 0 },
          { color: '#eab308', value: es.medium_risks || 0 },
          { color: '#22c55e', value: es.low_risks || 0 },
        ].filter((s) => s.value > 0)
      : [];
    const riskPieSrc = pieSlices.length ? drawPieCanvas(pieSlices, 360, 280) : null;

    let complianceBarSrc = null;
    if (cs?.frameworks?.length) {
      const labels = cs.frameworks.map((f) => (f.name || '').slice(0, 14));
      const values = cs.frameworks.map((f) => f.compliance_pct || 0);
      const colors = cs.frameworks.map((f) => pctColor(f.compliance_pct || 0));
      complianceBarSrc = drawBarCanvas(labels, values, colors, 720, 260);
    }

    return { riskPieSrc, complianceBarSrc };
  }, [reportData]);

  /* ── Render ──────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="h-6 w-6 text-sky-500" />
          {t('execReport.title')}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t('execReport.subtitle')}
        </p>
      </div>

      {/* Config Form */}
      <PageCard>
        <div className="flex flex-wrap items-end gap-4">
          {/* Report Type */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              {t('execReport.reportType')}
            </label>
            <select
              value={config.report_type}
              onChange={(e) => setConfig((p) => ({ ...p, report_type: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-sky-500"
            >
              {['all', 'risk', 'compliance', 'audit', 'governance'].map((k) => (
                <option key={k} value={k}>
                  {t(`execReport.types.${k}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Period */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              {t('execReport.period')}
            </label>
            <select
              value={config.period}
              onChange={(e) => setConfig((p) => ({ ...p, period: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-sky-500"
            >
              {['monthly', 'quarterly', 'annual'].map((k) => (
                <option key={k} value={k}>
                  {t(`execReport.periods.${k}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              {t('execReport.department')}
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-sky-500"
            >
              <option value="">{t('execReport.allDepartments')}</option>
              {departments.map((dep) => (
                <option key={dep.id} value={dep.id}>
                  {dep.name}
                </option>
              ))}
            </select>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-sky-700 disabled:opacity-50 transition"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {loading ? t('execReport.generating') : t('execReport.generate')}
          </button>

          {/* Export PDF Button */}
          <button
            onClick={handleExportPDF}
            disabled={!reportData || isExporting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting ? t('execReport.exporting') : t('execReport.exportPdf')}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300">
            <AlertTriangle className="h-4 w-4" /> {error}
          </div>
        )}
      </PageCard>

      {/* ── Report Preview ──────────────────────────────────────────────── */}
      {!reportData && !loading && (
        <PageCard>
          <div className="text-center py-16 text-slate-400 dark:text-slate-500">
            <FileText className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p>{t('execReport.noData')}</p>
          </div>
        </PageCard>
      )}

      {reportData && (
        <PageCard>
          {/* Single ref serves both on-screen preview AND export source —
              the ReportShell renders at fixed 794px (A4 width). We wrap
              it in an overflow-auto container so the preview is scrollable
              on smaller screens but byte-identical to the exported PDF. */}
          <div className="overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white">
            <ExecutiveReportShell
              ref={reportRef}
              data={reportData}
              charts={charts}
              branding={branding}
            />
          </div>
        </PageCard>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  The actual report — wraps services/pdfReport's ReportShell with the      */
/*  Executive Report's section composition                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */
const ExecutiveReportShell = React.forwardRef(function ExecutiveReportShell(
  { data, charts, branding },
  ref
) {
  const es = data?.executive_summary;
  const rs = data?.risk_section;
  const cs = data?.compliance_section;
  const aus = data?.audit_section;
  const gs = data?.governance_section;

  const grcStatus = overallGrcStatus(es);
  const orgName = branding?.organization_name || 'Suhail';
  const periodLabel = data?.meta?.period_label || '—';
  const generatedAt = data?.meta?.generated_at
    ? new Date(data.meta.generated_at).toLocaleString('en-CA', {
        hour12: false,
      })
    : '—';

  const infoRows = [
    ['Report Type', formatDomain(data?.meta?.report_type || 'all')],
    ['Period', periodLabel],
    [
      'Department',
      data?.meta?.department_name || data?.meta?.department_id
        ? data?.meta?.department_name || `#${data?.meta?.department_id}`
        : 'All departments',
    ],
    ['Generated At', generatedAt],
    ['Generated By', data?.meta?.generated_by || '—'],
    ['Overall GRC Status', STATUS_LABEL[grcStatus]],
    ['Classification', 'Confidential — Board / Risk Committee'],
  ];

  return (
    <ReportShell
      ref={ref}
      orgName={orgName}
      confidentialLabel="CONFIDENTIAL — BOARD / RISK COMMITTEE"
      cover={{
        title: 'Executive GRC Report',
        titleAr: 'التقرير التنفيذي للحوكمة وإدارة المخاطر',
        subtitle: periodLabel,
        reportDetailsLabel: 'Report Details',
        infoRows,
      }}
    >
      {/* ═══ Executive Summary ═══ */}
      {es && (
        <>
          <SectionHeader title="Executive Summary" subtitle="Overall GRC posture for the period" />

          {/* GRC status banner */}
          <TextBlock
            variant={grcStatus === 'green' ? 'info' : grcStatus === 'red' ? 'warning' : 'warning'}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: reportTheme.colors.brand.navy }}>
                  Overall GRC Status:{' '}
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '2px 12px',
                      borderRadius: 10,
                      background: STATUS_BG[grcStatus],
                      color: STATUS_FG[grcStatus],
                      fontWeight: 700,
                    }}
                  >
                    {STATUS_LABEL[grcStatus]}
                  </span>
                </div>
                {data?.executive_summary_text?.en && (
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: reportTheme.type.small.size,
                      color: reportTheme.colors.text.body,
                      lineHeight: 1.6,
                    }}
                  >
                    {data.executive_summary_text.en}
                  </div>
                )}
              </div>
            </div>
          </TextBlock>

          <KpiGrid
            columns={3}
            items={[
              {
                label: 'Total Risks',
                value: es.total_risks,
                color: reportTheme.colors.brand.navy,
              },
              {
                label: 'Critical & High',
                value: (es.critical_risks || 0) + (es.high_risks || 0),
                color: reportTheme.colors.status.danger,
                bg: reportTheme.colors.status.dangerBg,
              },
              {
                label: 'Compliance',
                value: `${es.compliance_score_pct}%`,
                color: pctColor(es.compliance_score_pct),
              },
              {
                label: 'Treatment Completion',
                value: `${es.treatment_completion_pct}%`,
                color: pctColor(es.treatment_completion_pct),
              },
              {
                label: 'Overdue',
                value: es.overdue_risks,
                color:
                  es.overdue_risks > 0
                    ? reportTheme.colors.status.danger
                    : reportTheme.colors.status.success,
                bg:
                  es.overdue_risks > 0
                    ? reportTheme.colors.status.dangerBg
                    : reportTheme.colors.status.successBg,
              },
              {
                label: 'Risk Reduction',
                value: `${es.overall_risk_reduction_pct}%`,
                color: reportTheme.colors.status.success,
                bg: reportTheme.colors.status.successBg,
              },
              {
                label: 'Active Policies',
                value: es.active_policies,
                color: reportTheme.colors.brand.navy,
              },
              {
                label: 'Created in Period',
                value: es.risks_created_in_period,
                color: reportTheme.colors.status.warning,
                bg: reportTheme.colors.status.warningBg,
              },
              {
                label: 'Closed in Period',
                value: es.risks_closed_in_period,
                color: reportTheme.colors.status.success,
                bg: reportTheme.colors.status.successBg,
              },
            ]}
          />
        </>
      )}

      {/* ═══ Risk Section ═══ */}
      {rs && (
        <>
          <SectionHeader
            title="Risk Overview"
            subtitle="Distribution, heatmap, and top exposures"
          />

          {/* Risk distribution pie */}
          {charts.riskPieSrc && (
            <ChartBlock
              src={charts.riskPieSrc}
              caption="Risk Distribution by Severity"
              alt="Pie chart showing risk count by severity (Critical/High/Medium/Low)"
              height={260}
            />
          )}

          {/* Heatmap as a coloured grid (no library — pure inline cells) */}
          {rs.heatmap_data?.length > 0 && (
            <div
              style={{
                margin: '10px 0 16px',
                fontFamily: reportTheme.fontFamily,
                breakInside: 'avoid',
              }}
            >
              <div
                style={{
                  fontSize: reportTheme.type.subheader.size,
                  fontWeight: 600,
                  color: reportTheme.colors.brand.navy,
                  marginBottom: 8,
                }}
              >
                Risk Heat Matrix
              </div>
              <table
                style={{
                  borderCollapse: 'collapse',
                  margin: '0 auto',
                  fontFamily: reportTheme.fontFamily,
                }}
              >
                <thead>
                  <tr>
                    <th style={{ padding: 6, fontSize: 9, color: reportTheme.colors.text.muted }} />
                    {[1, 2, 3, 4, 5].map((i) => (
                      <th
                        key={i}
                        style={{
                          padding: 6,
                          fontSize: 9,
                          color: reportTheme.colors.text.muted,
                          width: 70,
                          textAlign: 'center',
                        }}
                      >
                        I{i}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((li) => (
                    <tr key={li}>
                      <td
                        style={{
                          padding: 6,
                          fontSize: 9,
                          color: reportTheme.colors.text.muted,
                          fontWeight: 700,
                          textAlign: 'right',
                        }}
                      >
                        L{li}
                      </td>
                      {[1, 2, 3, 4, 5].map((im) => {
                        const cell = rs.heatmap_data.find(
                          (h) => h.likelihood === li && h.impact === im
                        );
                        const cnt = cell?.count || 0;
                        return (
                          <td
                            key={im}
                            style={{
                              background: heatColor(li, im),
                              color: '#fff',
                              fontWeight: 700,
                              fontSize: 11,
                              textAlign: 'center',
                              padding: 10,
                              border: '2px solid #fff',
                              width: 64,
                              height: 44,
                            }}
                          >
                            {cnt > 0 ? cnt : ''}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 18,
                  marginTop: 6,
                  fontSize: 9,
                  color: reportTheme.colors.text.muted,
                  fontWeight: 600,
                }}
              >
                <span>I = Impact →</span>
                <span>L = Likelihood ↑</span>
              </div>
            </div>
          )}

          {/* Top 5 risks */}
          {rs.top_5_risks?.length > 0 && (
            <DataTable
              caption="Top 5 Critical Risks"
              headers={[
                { label: '#', width: 30, align: 'center' },
                { label: 'Risk ID', width: 90 },
                { label: 'Title' },
                { label: 'Inherent', align: 'center', width: 70 },
                { label: 'Residual', align: 'center', width: 70 },
                { label: 'Owner' },
                { label: 'Status', width: 90 },
              ]}
              rows={rs.top_5_risks.map((r, i) => [
                { value: i + 1, align: 'center' },
                { value: r.risk_id, color: reportTheme.colors.brand.navy },
                r.risk_title,
                { value: formatLevelScore(r.inherent_level, r.inherent_score), align: 'center' },
                { value: formatLevelScore(r.residual_level, r.residual_score), align: 'center' },
                r.owner_name,
                r.status,
              ])}
            />
          )}

          {/* Treatment summary */}
          {rs.treatment_summary && (
            <KpiGrid
              columns={4}
              items={[
                {
                  label: 'Completed',
                  value: rs.treatment_summary.completed || 0,
                  color: reportTheme.colors.status.success,
                  bg: reportTheme.colors.status.successBg,
                },
                {
                  label: 'In Progress',
                  value: rs.treatment_summary.in_progress || 0,
                  color: reportTheme.colors.brand.blue,
                  bg: reportTheme.colors.status.infoBg,
                },
                {
                  label: 'Pending',
                  value: rs.treatment_summary.pending || 0,
                  color: reportTheme.colors.text.muted,
                },
                {
                  label: 'Overdue',
                  value: rs.treatment_summary.overdue || 0,
                  color: reportTheme.colors.status.danger,
                  bg: reportTheme.colors.status.dangerBg,
                  sub: `${rs.treatment_summary.completion_rate_pct || 0}% completion rate`,
                },
              ]}
            />
          )}
        </>
      )}

      {/* ═══ Compliance Section ═══ */}
      {cs && (
        <>
          <SectionHeader
            title="Compliance Scorecard"
            subtitle="Per-framework and per-domain breakdown"
          />

          {charts.complianceBarSrc && (
            <ChartBlock
              src={charts.complianceBarSrc}
              caption="Compliance % by Framework"
              alt="Bar chart of compliance percentage per framework"
              height={300}
            />
          )}

          {cs.frameworks?.length > 0 && (
            <DataTable
              caption="Framework Detail"
              headers={[
                { label: 'Framework' },
                { label: 'Total', align: 'center', width: 60 },
                { label: 'Implemented', align: 'center', width: 90 },
                { label: 'Partial', align: 'center', width: 70 },
                { label: 'Planned', align: 'center', width: 70 },
                { label: 'Compliance', align: 'center', width: 100 },
              ]}
              rows={cs.frameworks.map((fw) => [
                { value: fw.name, color: reportTheme.colors.brand.navy },
                { value: fw.total_controls, align: 'center' },
                { value: fw.implemented, align: 'center' },
                { value: fw.partial, align: 'center' },
                { value: fw.planned, align: 'center' },
                {
                  value: `${fw.compliance_pct}%`,
                  badge: true,
                  bg: pctColor(fw.compliance_pct) + '22',
                  color: pctColor(fw.compliance_pct),
                },
              ])}
            />
          )}

          {cs.by_domain?.length > 0 && (
            <DataTable
              caption="Compliance by Domain"
              headers={[
                { label: 'Domain' },
                { label: 'Total', align: 'center', width: 60 },
                { label: 'Implemented', align: 'center', width: 90 },
                { label: 'Compliance', align: 'center', width: 100 },
                { label: 'Gap', align: 'center', width: 70 },
              ]}
              rows={cs.by_domain.map((dom) => [
                formatDomain(dom.domain),
                { value: dom.total, align: 'center' },
                { value: dom.implemented, align: 'center' },
                {
                  value: `${dom.compliance_pct}%`,
                  badge: true,
                  bg: pctColor(dom.compliance_pct) + '22',
                  color: pctColor(dom.compliance_pct),
                },
                {
                  value: `${(100 - dom.compliance_pct).toFixed(1)}%`,
                  align: 'center',
                  color: pctColor(dom.compliance_pct),
                },
              ])}
            />
          )}
        </>
      )}

      {/* ═══ Audit Section ═══ */}
      {aus && (
        <>
          <SectionHeader title="Audit Summary" subtitle="Activity volume and action breakdown" />

          <KpiGrid
            columns={2}
            items={[
              {
                label: 'Total Audit Events',
                value: aus.total_audit_events,
                color: reportTheme.colors.brand.navy,
              },
              {
                label: 'Events in Period',
                value: aus.events_in_period,
                color: reportTheme.colors.brand.blue,
                bg: reportTheme.colors.status.infoBg,
              },
            ]}
          />

          {aus.by_action_type && Object.keys(aus.by_action_type).length > 0 && (
            <DataTable
              caption="By Action Type"
              headers={[
                { label: 'Action Type' },
                { label: 'Count', align: 'center', width: 80 },
                { label: '% of Total', align: 'center', width: 90 },
              ]}
              rows={Object.entries(aus.by_action_type)
                .sort((a, b) => b[1] - a[1])
                .map(([key, val]) => [
                  { value: key, color: reportTheme.colors.brand.navy },
                  { value: val, align: 'center' },
                  {
                    value: `${aus.total_audit_events ? Math.round((val / aus.total_audit_events) * 100) : 0}%`,
                    align: 'center',
                  },
                ])}
            />
          )}
        </>
      )}

      {/* ═══ Governance / Policy Section ═══ */}
      {gs && (
        <>
          <SectionHeader title="Policy Status" subtitle="Lifecycle and review coverage" />

          {gs.policies && (
            <KpiGrid
              columns={5}
              items={[
                {
                  label: 'Active',
                  value: gs.policies.active_count || 0,
                  color: reportTheme.colors.status.success,
                  bg: reportTheme.colors.status.successBg,
                },
                {
                  label: 'Expired',
                  value: gs.policies.expired_count || 0,
                  color: reportTheme.colors.status.danger,
                  bg: reportTheme.colors.status.dangerBg,
                },
                {
                  label: 'Under Review',
                  value: gs.policies.under_review_count || 0,
                  color: reportTheme.colors.status.warning,
                  bg: reportTheme.colors.status.warningBg,
                },
                {
                  label: 'Draft',
                  value: gs.policies.by_status?.draft || 0,
                  color: reportTheme.colors.text.muted,
                },
                {
                  label: 'Total',
                  value: gs.policies.total || 0,
                  color: reportTheme.colors.brand.navy,
                },
              ]}
            />
          )}

          {gs.policies?.list?.length > 0 && (
            <DataTable
              caption="Policy Detail"
              headers={[
                { label: 'Title' },
                { label: 'Type', width: 90 },
                { label: 'Status', align: 'center', width: 90 },
                { label: 'Priority', align: 'center', width: 80 },
                { label: 'Score', align: 'center', width: 70 },
                { label: 'Next Review', align: 'center', width: 100 },
              ]}
              rows={gs.policies.list.map((p) => [
                { value: p.title, color: reportTheme.colors.brand.navy },
                formatDomain(p.policy_type),
                {
                  value: p.status,
                  badge: true,
                  bg:
                    p.status === 'published'
                      ? reportTheme.colors.status.successBg
                      : p.status === 'review'
                        ? reportTheme.colors.status.warningBg
                        : reportTheme.colors.surface.borderSoft,
                  color:
                    p.status === 'published'
                      ? reportTheme.colors.status.successFg
                      : p.status === 'review'
                        ? reportTheme.colors.status.warningFg
                        : reportTheme.colors.text.muted,
                },
                {
                  value: p.priority,
                  badge: true,
                  bg:
                    p.priority === 'critical'
                      ? reportTheme.colors.status.dangerBg
                      : p.priority === 'high'
                        ? '#ffedd5'
                        : reportTheme.colors.status.successBg,
                  color:
                    p.priority === 'critical'
                      ? reportTheme.colors.status.dangerFg
                      : p.priority === 'high'
                        ? '#9a3412'
                        : reportTheme.colors.status.successFg,
                },
                {
                  value: p.compliance_score != null ? `${p.compliance_score}%` : '—',
                  align: 'center',
                },
                { value: p.next_review_date || '—', align: 'center' },
              ])}
            />
          )}

          {gs.org_summary && (
            <>
              <SectionHeader
                title="Organisational Summary"
                subtitle="Departments + role distribution"
              />
              <KpiGrid
                columns={2}
                items={[
                  {
                    label: 'Departments',
                    value: gs.org_summary.total_departments || 0,
                    color: reportTheme.colors.brand.navy,
                  },
                  {
                    label: 'Active Users',
                    value: gs.org_summary.total_active_users || 0,
                    color: reportTheme.colors.brand.blue,
                    bg: reportTheme.colors.status.infoBg,
                  },
                ]}
              />
              {gs.org_summary.users_by_role && (
                <DataTable
                  caption="Users by Role"
                  headers={[{ label: 'Role' }, { label: 'Headcount', align: 'center', width: 120 }]}
                  rows={Object.entries(gs.org_summary.users_by_role).map(([role, count]) => [
                    formatRole(role),
                    { value: count, align: 'center' },
                  ])}
                />
              )}
            </>
          )}
        </>
      )}
    </ReportShell>
  );
});
