import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useUI } from '../context/useUI';
import { gapAnalysisAPI, complianceAPI } from '../services/api';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  ChartBlock,
  theme as reportTheme,
} from '../services/pdfReport';
import { drawBarCanvas } from './export-utils/charts';

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Colour helpers                                                            */
/* ═══════════════════════════════════════════════════════════════════════════ */
const rateColor = (rate) => (rate >= 80 ? '#10b981' : rate >= 50 ? '#f59e0b' : '#ef4444');

const rateClass = (rate) =>
  rate >= 80
    ? 'text-emerald-600 dark:text-emerald-400'
    : rate >= 50
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-red-600 dark:text-red-400';

const STATUS_COLORS = {
  implemented: '#10b981',
  partially: '#f59e0b',
  not_implemented: '#ef4444',
  not_applicable: '#9ca3af',
};

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Sub-components                                                            */
/* ═══════════════════════════════════════════════════════════════════════════ */

/** Circular compliance rate indicator */
const ComplianceDonut = ({ rate, size = 80 }) => {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (rate / 100) * circ;
  const color = rateColor(rate);
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#e5e7eb"
        strokeWidth={8}
        className="dark:stroke-slate-700"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={8}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill={color}
        fontSize={size < 80 ? 11 : 14}
        fontWeight="700"
        style={{ transform: `rotate(90deg) translateX(0px)` }}
      >
        <tspan style={{ writingMode: 'horizontal-tb', transform: 'rotate(90deg)' }}>{rate}%</tspan>
      </text>
    </svg>
  );
};

/** Horizontal progress bar for domains */
const DomainBar = ({ domain, lang }) => {
  const name = lang === 'ar' && domain.name_ar ? domain.name_ar : domain.name;
  const color = rateColor(domain.compliance_rate);
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center text-sm">
        <span
          className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[60%]"
          title={name}
        >
          {name}
        </span>
        <span className="font-bold" style={{ color }}>
          {domain.compliance_rate}%
        </span>
      </div>
      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
        <div
          className="h-2.5 rounded-full transition-all duration-500"
          style={{ width: `${domain.compliance_rate}%`, backgroundColor: color }}
        />
      </div>
      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {domain.implemented}/{domain.total}
        </span>
        <span className="text-red-500">{domain.not_implemented} gap</span>
      </div>
    </div>
  );
};

/** Donut chart — status distribution */
const StatusDonut = ({ fw, t }) => {
  const slices = [
    { name: t('gapAnalysis.implemented'), value: fw.implemented, fill: STATUS_COLORS.implemented },
    {
      name: t('gapAnalysis.partiallyImplemented'),
      value: fw.partially_implemented,
      fill: STATUS_COLORS.partially,
    },
    {
      name: t('gapAnalysis.notImplemented'),
      value: fw.not_implemented,
      fill: STATUS_COLORS.not_implemented,
    },
    {
      name: t('gapAnalysis.notApplicable'),
      value: fw.not_applicable,
      fill: STATUS_COLORS.not_applicable,
    },
  ].filter((s) => s.value > 0);

  if (!slices.length) return null;

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie
          data={slices}
          dataKey="value"
          cx="50%"
          cy="50%"
          innerRadius={45}
          outerRadius={70}
          paddingAngle={2}
        >
          {slices.map((s, i) => (
            <Cell key={i} fill={s.fill} />
          ))}
        </Pie>
        <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
        <Tooltip formatter={(v) => [v, '']} />
      </PieChart>
    </ResponsiveContainer>
  );
};

/** Expandable card for each framework */
const FrameworkCard = ({ fw, t, lang }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
      {/* Header row */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
      >
        {/* Gauge */}
        <div className="shrink-0">
          <svg width={60} height={60} className="rotate-[-90deg]">
            {(() => {
              const r = 25,
                c = 2 * Math.PI * r;
              const dash = (fw.compliance_rate / 100) * c;
              const col = rateColor(fw.compliance_rate);
              return (
                <>
                  <circle
                    cx={30}
                    cy={30}
                    r={r}
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth={6}
                    className="dark:stroke-slate-700"
                  />
                  <circle
                    cx={30}
                    cy={30}
                    r={r}
                    fill="none"
                    stroke={col}
                    strokeWidth={6}
                    strokeDasharray={`${dash} ${c}`}
                    strokeLinecap="round"
                  />
                </>
              );
            })()}
          </svg>
        </div>

        <div className="flex-1 text-start">
          <p className="font-semibold text-slate-900 dark:text-white">{fw.framework_name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {fw.total_controls} {t('gapAnalysis.controls')} ·{' '}
            <span className="text-red-500">
              {fw.not_implemented} {t('gapAnalysis.gap')}
            </span>
          </p>
        </div>

        <span className={`text-lg font-bold ${rateClass(fw.compliance_rate)}`}>
          {fw.compliance_rate}%
        </span>

        <span className="text-slate-400">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-slate-200 dark:border-slate-700 px-5 py-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Donut */}
          <div>
            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">
              {t('gapAnalysis.statusDistribution')}
            </h4>
            <StatusDonut fw={fw} t={t} />
          </div>

          {/* Domain progress */}
          <div>
            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
              {t('gapAnalysis.domains')}
            </h4>
            {fw.domains.length === 0 ? (
              <p className="text-sm text-slate-500">{t('gapAnalysis.noData')}</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pe-1">
                {fw.domains.map((d, i) => (
                  <DomainBar key={i} domain={d} lang={lang} />
                ))}
              </div>
            )}
          </div>

          {/* Top gaps table */}
          <div>
            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
              {t('gapAnalysis.topGaps')}
            </h4>
            {fw.top_gaps.length === 0 ? (
              <p className="text-sm text-slate-500">{t('gapAnalysis.noData')}</p>
            ) : (
              <div className="overflow-y-auto max-h-64">
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                      <th className="text-start pb-1 font-semibold">
                        {t('gapAnalysis.controlCode')}
                      </th>
                      <th className="text-start pb-1 font-semibold">
                        {t('gapAnalysis.controlName')}
                      </th>
                      <th className="text-start pb-1 font-semibold">
                        {t('gapAnalysis.domainLabel')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {fw.top_gaps.map((g, i) => {
                      const name = lang === 'ar' && g.name_ar ? g.name_ar : g.name;
                      return (
                        <tr key={i}>
                          <td className="py-1 pe-2 font-mono text-red-600 dark:text-red-400 whitespace-nowrap">
                            {g.control_code}
                          </td>
                          <td
                            className="py-1 pe-2 text-slate-700 dark:text-slate-300 max-w-[140px] truncate"
                            title={name}
                          >
                            {name}
                          </td>
                          <td
                            className="py-1 text-slate-500 dark:text-slate-400 truncate max-w-[100px]"
                            title={g.domain_name}
                          >
                            {g.domain_name}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Main Page                                                                 */
/* ═══════════════════════════════════════════════════════════════════════════ */
export default function GapAnalysisDashboard() {
  const { t, lang, isRtl } = useUI();
  const contentRef = useRef(null);

  const [data, setData] = useState(null);
  const [frameworks, setFrameworks] = useState([]); // for filter dropdown
  const [filterFw, setFilterFw] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  // Load available frameworks for the filter dropdown
  useEffect(() => {
    complianceAPI
      .getFrameworks()
      .then((r) => {
        const list = Array.isArray(r) ? r : (r?.results ?? []);
        setFrameworks(list);
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = filterFw ? { framework: filterFw } : {};
      const result = await gapAnalysisAPI.getData(params);
      setData(result);
    } catch {
      setError(t('gapAnalysis.loadError'));
    } finally {
      setLoading(false);
    }
  }, [filterFw, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── PDF export — unified pdfReport service ────────────────────────────
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();
  const handleExport = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportPDF(reportRef.current, {
        fileName: `gap-analysis-${new Date().toISOString().split('T')[0]}.pdf`,
        orgName: 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const summary = data?.summary;
  const fwList = data?.frameworks ?? [];

  // Bar chart data — all frameworks
  const barData = fwList.map((fw) => ({
    name: fw.framework_name.length > 20 ? fw.framework_name.slice(0, 18) + '…' : fw.framework_name,
    rate: fw.compliance_rate,
    fill: rateColor(fw.compliance_rate),
  }));

  /* ── Render ──────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-amber-500" />
            {t('gapAnalysis.title')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('gapAnalysis.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Framework filter */}
          <select
            value={filterFw}
            onChange={(e) => setFilterFw(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-sky-500"
          >
            <option value="">{t('gapAnalysis.allFrameworks')}</option>
            {frameworks.map((fw) => (
              <option key={fw.id} value={fw.id}>
                {fw.name}
              </option>
            ))}
          </select>

          {/* Refresh */}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Export PDF */}
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || isExporting || !data}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? t('gapAnalysis.exporting') : t('gapAnalysis.exportPDF')}
          </button>
        </div>
      </div>

      {/* ── Loading ─────────────────────────────────────────────────────── */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
        </div>
      )}

      {/* ── Error ───────────────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 p-4 flex items-center gap-3 text-red-700 dark:text-red-300">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* ── Content ─────────────────────────────────────────────────────── */}
      {!loading && !error && data && (
        <div ref={contentRef} className="space-y-6">
          {/* ── Summary cards ─────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: t('gapAnalysis.avgCompliance'),
                value: `${summary.average_compliance}%`,
                color: rateColor(summary.average_compliance),
                icon: (
                  <CheckCircle
                    className="h-5 w-5"
                    style={{ color: rateColor(summary.average_compliance) }}
                  />
                ),
              },
              {
                label: t('gapAnalysis.totalControls'),
                value: summary.total_controls,
                color: '#0ea5e9',
                icon: <ShieldAlert className="h-5 w-5 text-sky-500" />,
              },
              {
                label: t('gapAnalysis.totalGaps'),
                value: summary.total_gaps,
                color: '#ef4444',
                icon: <AlertTriangle className="h-5 w-5 text-red-500" />,
              },
              {
                label: t('gapAnalysis.frameworks'),
                value: summary.total_frameworks,
                color: '#8b5cf6',
                icon: <ShieldAlert className="h-5 w-5 text-violet-500" />,
              },
            ].map((card, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex items-center gap-3"
              >
                <div className="shrink-0">{card.icon}</div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                  <p className="text-2xl font-bold" style={{ color: card.color }}>
                    {card.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Framework compliance bar chart ─────────────────────────── */}
          {barData.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
              <h3 className="text-base font-semibold text-slate-800 dark:text-white mb-4">
                {t('gapAnalysis.complianceRate')}
              </h3>
              <ResponsiveContainer width="100%" height={Math.max(200, barData.length * 44)}>
                <BarChart
                  data={barData}
                  layout="vertical"
                  margin={{ left: 10, right: 40, top: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, t('gapAnalysis.complianceRate')]} />
                  <Bar dataKey="rate" radius={[0, 4, 4, 0]}>
                    {barData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* ── Framework detail cards ─────────────────────────────────── */}
          {fwList.length === 0 ? (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
              <ShieldAlert className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>{t('gapAnalysis.noData')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-800 dark:text-white">
                {t('gapAnalysis.summary')}
              </h3>
              {fwList.map((fw) => (
                <FrameworkCard key={fw.framework_id} fw={fw} t={t} lang={lang} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {data && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <GapAnalysisReportShell ref={reportRef} data={data} />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Gap Analysis report — cover + per-framework breakdown                    */
/* ═══════════════════════════════════════════════════════════════════════════ */
const rateBadgeColor = (rate) =>
  rate >= 80
    ? reportTheme.colors.status.success
    : rate >= 50
      ? reportTheme.colors.status.warning
      : reportTheme.colors.status.danger;

const GapAnalysisReportShell = React.forwardRef(function GapAnalysisReportShell({ data }, ref) {
  const summary = data?.summary;
  const fwList = data?.frameworks ?? [];

  // Pre-render the per-framework compliance bar chart — same Canvas
  // helper as Executive Report so the bar chart looks identical
  // across reports.
  const barSrc = fwList.length
    ? drawBarCanvas(
        fwList.map((f) => (f.framework_name || '').slice(0, 14)),
        fwList.map((f) => f.compliance_rate || 0),
        fwList.map((f) => rateBadgeColor(f.compliance_rate || 0)),
        720,
        Math.max(260, fwList.length * 36)
      )
    : null;

  const today = new Date().toISOString().slice(0, 10);
  return (
    <ReportShell
      ref={ref}
      orgName="Suhail"
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'Gap Analysis Report',
        titleAr: 'تقرير تحليل الفجوات',
        subtitle: 'Compliance posture per framework + per domain',
        infoRows: [
          ['Frameworks Analysed', String(summary?.total_frameworks ?? 0)],
          ['Total Controls', String(summary?.total_controls ?? 0)],
          ['Total Gaps', String(summary?.total_gaps ?? 0)],
          ['Average Compliance', `${summary?.average_compliance ?? 0}%`],
          ['Generated At', today],
          ['Classification', 'Confidential'],
        ],
      }}
    >
      <SectionHeader title="Summary" subtitle="Overall compliance posture" />
      <KpiGrid
        columns={4}
        items={[
          {
            label: 'Average Compliance',
            value: `${summary?.average_compliance ?? 0}%`,
            color: rateBadgeColor(summary?.average_compliance ?? 0),
          },
          {
            label: 'Total Controls',
            value: summary?.total_controls ?? 0,
            color: reportTheme.colors.brand.blue,
            bg: reportTheme.colors.status.infoBg,
          },
          {
            label: 'Total Gaps',
            value: summary?.total_gaps ?? 0,
            color: reportTheme.colors.status.danger,
            bg: reportTheme.colors.status.dangerBg,
          },
          {
            label: 'Frameworks',
            value: summary?.total_frameworks ?? 0,
            color: reportTheme.colors.brand.navy,
          },
        ]}
      />

      {barSrc && (
        <ChartBlock
          src={barSrc}
          caption="Compliance Rate by Framework"
          alt="Bar chart of compliance rate per framework"
          height={Math.max(260, fwList.length * 36)}
        />
      )}

      {fwList.length > 0 && (
        <DataTable
          caption="Framework Comparison"
          headers={[
            { label: 'Framework' },
            { label: 'Controls', align: 'center', width: 70 },
            { label: 'Implemented', align: 'center', width: 90 },
            { label: 'Partial', align: 'center', width: 70 },
            { label: 'Gaps', align: 'center', width: 60 },
            { label: 'N/A', align: 'center', width: 50 },
            { label: 'Compliance', align: 'center', width: 90 },
          ]}
          rows={fwList.map((fw) => [
            { value: fw.framework_name, color: reportTheme.colors.brand.navy },
            { value: fw.total_controls, align: 'center' },
            { value: fw.implemented, align: 'center' },
            { value: fw.partially_implemented, align: 'center' },
            { value: fw.not_implemented, align: 'center' },
            { value: fw.not_applicable, align: 'center' },
            {
              value: `${fw.compliance_rate}%`,
              badge: true,
              bg: rateBadgeColor(fw.compliance_rate) + '22',
              color: rateBadgeColor(fw.compliance_rate),
            },
          ])}
        />
      )}

      {/* Per-framework detail: top gaps + domain breakdown */}
      {fwList.map((fw) => (
        <React.Fragment key={fw.framework_id}>
          <SectionHeader
            title={fw.framework_name}
            subtitle={`Compliance ${fw.compliance_rate}% · ${fw.not_implemented} gaps · ${fw.total_controls} controls`}
          />

          {fw.domains?.length > 0 && (
            <DataTable
              caption="Domain Breakdown"
              headers={[
                { label: 'Domain' },
                { label: 'Total', align: 'center', width: 60 },
                { label: 'Implemented', align: 'center', width: 90 },
                { label: 'Partial', align: 'center', width: 70 },
                { label: 'Gaps', align: 'center', width: 60 },
                { label: 'Compliance', align: 'center', width: 90 },
              ]}
              rows={fw.domains.map((d) => [
                {
                  value: d.name || d.code || '—',
                  color: reportTheme.colors.brand.navy,
                },
                { value: d.total, align: 'center' },
                { value: d.implemented, align: 'center' },
                { value: d.partially, align: 'center' },
                { value: d.not_implemented, align: 'center' },
                {
                  value: `${d.compliance_rate}%`,
                  badge: true,
                  bg: rateBadgeColor(d.compliance_rate) + '22',
                  color: rateBadgeColor(d.compliance_rate),
                },
              ])}
            />
          )}

          {fw.top_gaps?.length > 0 && (
            <DataTable
              caption={`Top Gaps (${fw.top_gaps.length})`}
              headers={[
                { label: 'Control', width: 90 },
                { label: 'Name' },
                { label: 'Domain' },
                { label: 'Priority', align: 'center', width: 80 },
              ]}
              rows={fw.top_gaps.map((g) => [
                { value: g.control_code, color: reportTheme.colors.brand.navy },
                g.name || '—',
                g.domain_name || '—',
                {
                  value: g.priority || '—',
                  badge: true,
                  bg:
                    g.priority === 'high' || g.priority === 'critical'
                      ? reportTheme.colors.status.dangerBg
                      : reportTheme.colors.status.warningBg,
                  color:
                    g.priority === 'high' || g.priority === 'critical'
                      ? reportTheme.colors.status.dangerFg
                      : reportTheme.colors.status.warningFg,
                },
              ])}
            />
          )}
        </React.Fragment>
      ))}
    </ReportShell>
  );
});
