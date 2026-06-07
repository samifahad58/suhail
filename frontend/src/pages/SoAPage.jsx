import { useState, useEffect, useCallback, useRef } from 'react';
import { FileDown, RefreshCw, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { complianceAPI } from '../services/complianceAPI';
import { useUI } from '../context/useUI';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  sortByCode,
  theme as reportTheme,
} from '../services/pdfReport';

// ── Status badge ─────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  IMPLEMENTED: {
    bg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    dot: '#22c55e',
  },
  PARTIAL: {
    bg: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    dot: '#eab308',
  },
  PLANNED: {
    bg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    dot: '#3b82f6',
  },
  NOT_APPLICABLE: {
    bg: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
    dot: '#94a3b8',
  },
};

const STATUS_LABEL = {
  IMPLEMENTED: 'Implemented',
  PARTIAL: 'Partial',
  PLANNED: 'Planned',
  NOT_APPLICABLE: 'N/A',
};

function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] || STATUS_COLORS.NOT_APPLICABLE;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cls.bg}`}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: cls.dot }} />
      {STATUS_LABEL[status] || status}
    </span>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = 'slate' }) {
  const colors = {
    emerald: 'border-emerald-200 bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-900/20',
    yellow: 'border-yellow-200 bg-yellow-50 dark:border-yellow-800/50 dark:bg-yellow-900/20',
    blue: 'border-blue-200 bg-blue-50 dark:border-blue-800/50 dark:bg-blue-900/20',
    red: 'border-red-200 bg-red-50 dark:border-red-800/50 dark:bg-red-900/20',
    slate: 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800',
  };
  const textColors = {
    emerald: 'text-emerald-700 dark:text-emerald-400',
    yellow: 'text-yellow-700 dark:text-yellow-400',
    blue: 'text-blue-700 dark:text-blue-400',
    red: 'text-red-700 dark:text-red-400',
    slate: 'text-slate-700 dark:text-slate-300',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${textColors[color]}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

// ── Collapsible domain section ────────────────────────────────────────────────
function DomainSection({ domain, t }) {
  const [open, setOpen] = useState(true);
  const implRate =
    domain.applicable > 0 ? Math.round((domain.implemented / domain.applicable) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Domain header */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <div className="flex items-center gap-3">
          {open ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
          <span className="font-semibold text-slate-800 dark:text-slate-200">{domain.name}</span>
          <span className="text-xs text-slate-500">
            {domain.total} {t('soa.controls') || 'controls'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${implRate}%` }}
            />
          </div>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 w-10 text-right">
            {implRate}%
          </span>
        </div>
      </button>

      {/* Controls table */}
      {open && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <th className="py-2 px-3 text-start font-medium text-slate-500 dark:text-slate-400 w-28">
                  {t('soa.controlId')}
                </th>
                <th className="py-2 px-3 text-start font-medium text-slate-500 dark:text-slate-400">
                  {t('soa.controlName')}
                </th>
                <th className="py-2 px-3 text-center font-medium text-slate-500 dark:text-slate-400 w-24">
                  {t('soa.applicable')}
                </th>
                <th className="py-2 px-3 text-center font-medium text-slate-500 dark:text-slate-400 w-32">
                  {t('soa.status')}
                </th>
                <th className="py-2 px-3 text-start font-medium text-slate-500 dark:text-slate-400">
                  {t('soa.justification')}
                </th>
                <th className="py-2 px-3 text-center font-medium text-slate-500 dark:text-slate-400 w-20">
                  {t('soa.evidence')}
                </th>
              </tr>
            </thead>
            <tbody>
              {domain.controls.map((ctrl, idx) => (
                <tr
                  key={ctrl.id}
                  className={`border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                    !ctrl.is_applicable ? 'opacity-60' : ''
                  } ${idx % 2 === 0 ? '' : 'bg-slate-50/40 dark:bg-slate-800/20'}`}
                >
                  <td className="py-2 px-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {ctrl.control_id}
                  </td>
                  <td className="py-2 px-3 text-slate-800 dark:text-slate-200 max-w-xs">
                    <p className="font-medium truncate" title={ctrl.name}>
                      {ctrl.name}
                    </p>
                    {ctrl.name_ar && (
                      <p className="text-xs text-slate-500 truncate" title={ctrl.name_ar}>
                        {ctrl.name_ar}
                      </p>
                    )}
                  </td>
                  <td className="py-2 px-3 text-center">
                    {ctrl.is_applicable ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400 mx-auto" />
                    )}
                  </td>
                  <td className="py-2 px-3 text-center">
                    <StatusBadge status={ctrl.implementation_status} />
                  </td>
                  <td className="py-2 px-3 text-slate-600 dark:text-slate-400 max-w-xs">
                    <span className="truncate block" title={ctrl.justification || ''}>
                      {ctrl.justification || <span className="text-slate-400">—</span>}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center">
                    {ctrl.evidence_count > 0 ? (
                      <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded-full text-xs font-medium">
                        {ctrl.evidence_count}
                      </span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SoAPage() {
  const { t } = useUI();
  const [frameworks, setFrameworks] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [soaData, setSoaData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load framework list on mount
  useEffect(() => {
    complianceAPI
      .getFrameworks()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setFrameworks(list);
        if (list.length > 0) setSelectedId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  const loadSoA = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setSoaData(null);
    try {
      // Sourced from ComplianceControl (the unified table that backs all
      // 11 frameworks).
      const data = await complianceAPI.getSoACC(id);
      setSoaData(data);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || 'Failed to load SoA');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadSoA(selectedId);
  }, [selectedId, loadSoA]);

  // ── Export Excel ────────────────────────────────────────────────────────────
  const handleExportExcel = async () => {
    if (!soaData) return;
    // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
    const { utils, writeFile } = await import('xlsx');

    const rows = [];
    soaData.domains.forEach((domain) => {
      domain.controls.forEach((ctrl) => {
        rows.push({
          [t('soa.domain')]: domain.name,
          [t('soa.controlId')]: ctrl.control_id,
          [t('soa.controlName')]: ctrl.name,
          'Name (AR)': ctrl.name_ar,
          [t('soa.description')]: ctrl.description,
          [t('soa.applicable')]: ctrl.is_applicable
            ? t('common.yes') || 'Yes'
            : t('common.no') || 'No',
          [t('soa.status')]: ctrl.implementation_status,
          [t('soa.justification')]: ctrl.justification,
          [t('soa.evidence')]: ctrl.evidence_count,
        });
      });
    });

    const ws = utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 25 },
      { wch: 15 },
      { wch: 40 },
      { wch: 40 },
      { wch: 50 },
      { wch: 12 },
      { wch: 22 },
      { wch: 40 },
      { wch: 10 },
    ];

    const summaryRows = [
      { Item: t('soa.framework') || 'Framework', Value: soaData.framework.name },
      { Item: 'Version', Value: soaData.framework.version },
      { Item: t('soa.total'), Value: soaData.summary.total },
      { Item: t('soa.applicableCount'), Value: soaData.summary.applicable },
      { Item: t('soa.notApplicable'), Value: soaData.summary.not_applicable },
      { Item: t('soa.implemented'), Value: soaData.summary.implemented },
      { Item: t('soa.partial'), Value: soaData.summary.partially_implemented },
      { Item: t('soa.planned') || 'Planned', Value: soaData.summary.planned },
      { Item: t('soa.implementationRate'), Value: `${soaData.summary.implementation_rate}%` },
      { Item: t('soa.generatedAt'), Value: soaData.generated_at },
      { Item: t('soa.generatedBy'), Value: soaData.generated_by },
    ];
    const ws2 = utils.json_to_sheet(summaryRows);
    ws2['!cols'] = [{ wch: 30 }, { wch: 40 }];

    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws2, 'Summary');
    utils.book_append_sheet(wb, ws, 'SoA Controls');

    writeFile(wb, `SoA-${soaData.framework.name}-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // ── Export PDF — unified pdfReport service ──────────────────────────────────
  // The shell renders offscreen (see JSX below) and the hook does
  // html-to-image → jsPDF → footer stamping. Phase 1 of the unified-
  // report effort; see services/pdfReport for the building blocks.
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();

  const handleExportPDF = async () => {
    if (!soaData || !reportRef.current) return;
    const today = new Date().toISOString().split('T')[0];
    await exportPDF(reportRef.current, {
      fileName: `SoA-${soaData.framework.name}-${today}.pdf`,
      orgName: 'Suhail',
      confidentialLabel: 'CONFIDENTIAL',
    });
  };

  // ── Pie chart data ──────────────────────────────────────────────────────────
  const pieData = soaData
    ? [
        { name: t('soa.implemented'), value: soaData.summary.implemented, color: '#22c55e' },
        { name: t('soa.partial'), value: soaData.summary.partially_implemented, color: '#eab308' },
        { name: t('soa.planned') || 'Planned', value: soaData.summary.planned, color: '#3b82f6' },
        { name: t('soa.notAssessed'), value: soaData.summary.not_assessed, color: '#94a3b8' },
      ].filter((d) => d.value > 0)
    : [];

  const summary = soaData?.summary;

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('soa.title')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('soa.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Framework selector */}
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">{t('soa.selectFramework')}</option>
            {frameworks.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => loadSoA(selectedId)}
            disabled={loading || !selectedId}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {t('soa.refresh') || 'Refresh'}
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={!soaData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-40 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            {t('soa.exportExcel')}
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            disabled={!soaData || isExporting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-40 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            {t('soa.exportPDF')}
          </button>
        </div>
      </div>

      {/* ── States ─────────────────────────────────────────────────────────── */}
      {!selectedId && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-12 text-center">
          <p className="text-slate-500 dark:text-slate-400">{t('soa.noFrameworkSelected')}</p>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-800/50 dark:bg-red-900/20 p-4 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {soaData && !loading && (
        <div id="soa-content" className="space-y-6">
          {/* ── Framework info banner ─────────────────────────────────────── */}
          <div className="rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-800/50 dark:bg-blue-900/20 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-blue-900 dark:text-blue-200 text-lg">
                  {soaData.framework.name}
                </h2>
                <p className="text-sm text-blue-700 dark:text-blue-400 mt-0.5">
                  {t('common.version') || 'Version'}: {soaData.framework.version}
                </p>
              </div>
              <div className="text-right text-xs text-blue-600 dark:text-blue-400">
                <p>
                  {t('soa.generatedAt')}: {soaData.generated_at}
                </p>
                <p>
                  {t('soa.generatedBy')}: {soaData.generated_by}
                </p>
              </div>
            </div>
          </div>

          {/* ── Stat cards ────────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard label={t('soa.total')} value={summary.total} color="slate" />
            <StatCard label={t('soa.applicableCount')} value={summary.applicable} color="blue" />
            <StatCard label={t('soa.notApplicable')} value={summary.not_applicable} color="slate" />
            <StatCard label={t('soa.implemented')} value={summary.implemented} color="emerald" />
            <StatCard
              label={t('soa.partial')}
              value={summary.partially_implemented}
              color="yellow"
            />
            <StatCard
              label={t('soa.implementationRate')}
              value={`${summary.implementation_rate}%`}
              color={
                summary.implementation_rate >= 80
                  ? 'emerald'
                  : summary.implementation_rate >= 50
                    ? 'yellow'
                    : 'red'
              }
              sub={`${summary.implemented} / ${summary.applicable}`}
            />
          </div>

          {/* ── Implementation rate progress bar ──────────────────────────── */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('soa.implementationRate')}
              </p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {summary.implementation_rate}%
              </p>
            </div>
            <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${summary.implementation_rate}%`,
                  background:
                    summary.implementation_rate >= 80
                      ? '#22c55e'
                      : summary.implementation_rate >= 50
                        ? '#eab308'
                        : '#ef4444',
                }}
              />
            </div>
          </div>

          {/* ── Pie chart ─────────────────────────────────────────────────── */}
          {pieData.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
                {t('soa.statusDistribution') || 'Status Distribution'}
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [value, name]}
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* ── Domain sections ───────────────────────────────────────────── */}
          {soaData.domains.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-10 text-center">
              <p className="text-slate-500 dark:text-slate-400">{t('soa.noControls')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {soaData.domains.map((domain) => (
                <DomainSection key={domain.name} domain={domain} t={t} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {soaData && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <ReportShell
            ref={reportRef}
            orgName="Suhail"
            confidentialLabel="CONFIDENTIAL"
            cover={{
              title: 'Statement of Applicability',
              titleAr: 'بيان القابلية للتطبيق',
              subtitle: `${soaData.framework.name} — v${soaData.framework.version}`,
              reportDetailsLabel: 'Report Details',
              infoRows: [
                ['Framework', soaData.framework.name],
                ['Version', soaData.framework.version],
                ['Total Controls', String(soaData.summary.total)],
                [
                  'Applicable / N-A',
                  `${soaData.summary.applicable} / ${soaData.summary.not_applicable}`,
                ],
                ['Implementation Rate', `${soaData.summary.implementation_rate}%`],
                ['Generated At', soaData.generated_at || '—'],
                ['Generated By', soaData.generated_by || '—'],
                ['Classification', 'Confidential'],
              ],
            }}
          >
            <SectionHeader
              title="Executive Summary"
              subtitle="Coverage and implementation snapshot"
            />
            <KpiGrid
              columns={3}
              items={[
                {
                  label: 'Total Controls',
                  value: soaData.summary.total,
                  color: reportTheme.colors.brand.navy,
                },
                {
                  label: 'Applicable',
                  value: soaData.summary.applicable,
                  color: reportTheme.colors.status.info,
                  bg: reportTheme.colors.status.infoBg,
                },
                {
                  label: 'Not Applicable',
                  value: soaData.summary.not_applicable,
                  color: reportTheme.colors.text.muted,
                },
                {
                  label: 'Implemented',
                  value: soaData.summary.implemented,
                  color: reportTheme.colors.status.success,
                  bg: reportTheme.colors.status.successBg,
                },
                {
                  label: 'Partial',
                  value: soaData.summary.partially_implemented,
                  color: reportTheme.colors.status.warning,
                  bg: reportTheme.colors.status.warningBg,
                },
                {
                  label: 'Planned',
                  value: soaData.summary.planned,
                  color: reportTheme.colors.brand.blue,
                  sub: `${soaData.summary.implementation_rate}% implementation rate`,
                },
              ]}
            />

            <SectionHeader title="Domain Breakdown" subtitle="Per-domain control listing" />
            {soaData.domains.map((domain) => {
              const implRate =
                domain.applicable > 0
                  ? Math.round((domain.implemented / domain.applicable) * 100)
                  : 0;
              return (
                <div key={domain.name} style={{ marginTop: 14 }}>
                  <div
                    style={{
                      background: reportTheme.colors.surface.light,
                      border: `1px solid ${reportTheme.colors.surface.border}`,
                      borderLeft: `4px solid ${reportTheme.colors.brand.gold}`,
                      padding: '10px 14px',
                      marginBottom: 6,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontFamily: reportTheme.fontFamily,
                    }}
                  >
                    <span
                      style={{
                        color: reportTheme.colors.brand.navy,
                        fontWeight: 700,
                        fontSize: reportTheme.type.subheader.size,
                      }}
                    >
                      {domain.name}
                    </span>
                    <span
                      style={{
                        color: reportTheme.colors.text.muted,
                        fontSize: reportTheme.type.small.size,
                      }}
                    >
                      {domain.implemented} / {domain.applicable} implemented ({implRate}%) ·{' '}
                      {domain.total} total
                    </span>
                  </div>
                  <DataTable
                    headers={[
                      { label: 'Control ID', width: 90 },
                      { label: 'Control Name' },
                      { label: 'Applicable', align: 'center', width: 80 },
                      { label: 'Status', align: 'center', width: 110 },
                      { label: 'Evidence', align: 'center', width: 80 },
                    ]}
                    rows={sortByCode(domain.controls, 'control_id').map((c) => {
                      const statusMeta = (() => {
                        switch (c.implementation_status) {
                          case 'IMPLEMENTED':
                            return {
                              bg: reportTheme.colors.status.successBg,
                              color: reportTheme.colors.status.successFg,
                              label: 'Implemented',
                            };
                          case 'PARTIAL':
                            return {
                              bg: reportTheme.colors.status.warningBg,
                              color: reportTheme.colors.status.warningFg,
                              label: 'Partial',
                            };
                          case 'PLANNED':
                            return {
                              bg: reportTheme.colors.status.infoBg,
                              color: reportTheme.colors.status.infoFg,
                              label: 'Planned',
                            };
                          default:
                            return {
                              bg: reportTheme.colors.surface.borderSoft,
                              color: reportTheme.colors.text.muted,
                              label: c.implementation_status || 'N/A',
                            };
                        }
                      })();
                      return [
                        { value: c.control_id, color: reportTheme.colors.brand.navy },
                        c.name || '—',
                        {
                          value: c.is_applicable ? 'Yes' : 'No',
                          badge: true,
                          bg: c.is_applicable
                            ? reportTheme.colors.status.successBg
                            : reportTheme.colors.surface.borderSoft,
                          color: c.is_applicable
                            ? reportTheme.colors.status.successFg
                            : reportTheme.colors.text.muted,
                        },
                        {
                          value: statusMeta.label,
                          badge: true,
                          bg: statusMeta.bg,
                          color: statusMeta.color,
                        },
                        { value: c.evidence_count ?? 0, align: 'center' },
                      ];
                    })}
                    emptyMessage="No controls in this domain"
                  />
                </div>
              );
            })}
          </ReportShell>
        </div>
      )}
    </div>
  );
}
