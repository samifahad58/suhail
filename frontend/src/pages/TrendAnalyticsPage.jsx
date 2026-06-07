/**
 * TrendAnalyticsPage — T-504
 * Displays 6-month trend charts: risk levels, compliance rate, findings closure.
 * Supports light + dark mode.
 */
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Loader2,
  AlertCircle,
  Camera,
  Download,
} from 'lucide-react';
import { snapshotAPI } from '../services/api';
import { useUI } from '../context/useUI';
import { ChartPageSkeleton } from '../components/common/PageSkeletons';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  ChartBlock,
  theme as reportTheme,
} from '../services/pdfReport';
import { drawLineCanvas, drawBarCanvas } from './export-utils/charts';

/* ── helpers ── */
function calcChange(curr, prev) {
  if (prev == null || prev === 0) return { value: '—', direction: 'stable' };
  const diff = ((curr - prev) / prev) * 100;
  return {
    value: `${Math.abs(diff).toFixed(1)}%`,
    direction: diff > 0.5 ? 'up' : diff < -0.5 ? 'down' : 'stable',
  };
}

/* chart palette — same hues work in both modes */
function chartColors(isDark) {
  return {
    grid: isDark ? '#334155' : '#e2e8f0',
    tick: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#1e293b' : '#ffffff',
    tooltipBrd: isDark ? '#334155' : '#cbd5e1',
    tooltipLbl: isDark ? '#e2e8f0' : '#1e293b',
    tooltipItem: isDark ? '#cbd5e1' : '#475569',
    legend: isDark ? '#94a3b8' : '#64748b',
  };
}

/* ── sub-components ── */
function TrendCard({ title, value, change, goodDirection }) {
  const isGood = change.direction === 'stable' || change.direction === goodDirection;

  const arrowColor =
    change.direction === 'stable'
      ? 'text-slate-400 dark:text-slate-500'
      : isGood
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-red-600 dark:text-red-400';

  const ArrowIcon =
    change.direction === 'up' ? TrendingUp : change.direction === 'down' ? TrendingDown : Minus;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-slate-100">{value ?? '—'}</p>
      <div className={`mt-2 flex items-center gap-1 text-xs font-medium ${arrowColor}`}>
        <ArrowIcon className="h-3.5 w-3.5" />
        <span>{change.value}</span>
      </div>
    </div>
  );
}

function TrendArrow({ current, previous, inverse }) {
  if (current == null || previous == null || current === previous)
    return <span className="ml-1 text-slate-400 dark:text-slate-500">—</span>;
  const isUp = current > previous;
  const isGood = inverse ? !isUp : isUp;
  return (
    <span
      className={`ml-1 text-xs ${isGood ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
    >
      {isUp ? '↑' : '↓'}
    </span>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-4 text-sm font-bold text-slate-700 dark:text-slate-200">{title}</h3>
      {children}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[280px] items-center justify-center text-xs text-slate-400 dark:text-slate-600">
      لا توجد بيانات
    </div>
  );
}

/* ── Chart components ── */
function RiskTrendChart({ data, t, isDark }) {
  const c = chartColors(isDark);
  return (
    <ChartCard title={t('trends.riskTrend')}>
      {data.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
            <XAxis dataKey="date" tick={{ fill: c.tick, fontSize: 11 }} />
            <YAxis tick={{ fill: c.tick, fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                background: c.tooltipBg,
                border: `1px solid ${c.tooltipBrd}`,
                borderRadius: 8,
              }}
              labelStyle={{ color: c.tooltipLbl }}
              itemStyle={{ color: c.tooltipItem }}
            />
            <Legend wrapperStyle={{ color: c.legend, fontSize: 12 }} />
            <Area
              type="monotone"
              dataKey="critical"
              stackId="1"
              stroke="#dc2626"
              fill="#dc2626"
              fillOpacity={isDark ? 0.7 : 0.5}
              name={t('trends.critical')}
            />
            <Area
              type="monotone"
              dataKey="high"
              stackId="1"
              stroke="#f97316"
              fill="#f97316"
              fillOpacity={isDark ? 0.7 : 0.5}
              name={t('trends.high')}
            />
            <Area
              type="monotone"
              dataKey="medium"
              stackId="1"
              stroke="#eab308"
              fill="#eab308"
              fillOpacity={isDark ? 0.6 : 0.45}
              name={t('trends.medium')}
            />
            <Area
              type="monotone"
              dataKey="low"
              stackId="1"
              stroke="#22c55e"
              fill="#22c55e"
              fillOpacity={isDark ? 0.5 : 0.4}
              name={t('trends.low')}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function ComplianceTrendChart({ data, t, isDark }) {
  const c = chartColors(isDark);
  return (
    <ChartCard title={t('trends.complianceTrend')}>
      {data.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
            <XAxis dataKey="date" tick={{ fill: c.tick, fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fill: c.tick, fontSize: 11 }} />
            <Tooltip
              formatter={(v) => [`${v}%`, t('trends.complianceRate')]}
              contentStyle={{
                background: c.tooltipBg,
                border: `1px solid ${c.tooltipBrd}`,
                borderRadius: 8,
              }}
              labelStyle={{ color: c.tooltipLbl }}
              itemStyle={{ color: '#0ea5e9' }}
            />
            <Line
              type="monotone"
              dataKey="average_rate"
              stroke="#0ea5e9"
              strokeWidth={3}
              dot={{ r: 5, fill: '#0ea5e9' }}
              activeDot={{ r: 7 }}
              name={t('trends.complianceRate')}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function FindingsTrendChart({ data, t, isDark }) {
  const c = chartColors(isDark);
  return (
    <ChartCard title={t('trends.findingsTrend')}>
      {data.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
            <XAxis dataKey="date" tick={{ fill: c.tick, fontSize: 11 }} />
            <YAxis yAxisId="left" tick={{ fill: c.tick, fontSize: 11 }} />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              tick={{ fill: c.tick, fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                background: c.tooltipBg,
                border: `1px solid ${c.tooltipBrd}`,
                borderRadius: 8,
              }}
              labelStyle={{ color: c.tooltipLbl }}
              itemStyle={{ color: c.tooltipItem }}
            />
            <Legend wrapperStyle={{ color: c.legend, fontSize: 12 }} />
            <Bar
              yAxisId="left"
              dataKey="open"
              fill="#f97316"
              name={t('trends.open')}
              radius={[3, 3, 0, 0]}
            />
            <Bar
              yAxisId="left"
              dataKey="closed"
              fill="#10b981"
              name={t('trends.closed')}
              radius={[3, 3, 0, 0]}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="closure_rate"
              stroke="#0ea5e9"
              strokeWidth={2}
              dot={{ r: 4 }}
              name={`${t('trends.closureRate')} %`}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function MonthComparisonTable({ summaryTrend, t }) {
  if (!summaryTrend || summaryTrend.length < 2) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-4 text-sm font-bold text-slate-700 dark:text-slate-200">
        {t('trends.monthComparison')}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <th className="py-2 text-start font-semibold">{t('trends.period')}</th>
              <th className="py-2 text-center font-semibold">{t('trends.totalRisks')}</th>
              <th className="py-2 text-center font-semibold">{t('trends.criticalRisks')}</th>
              <th className="py-2 text-center font-semibold">{t('trends.complianceRate')}</th>
              <th className="py-2 text-center font-semibold">{t('trends.closureRate')}</th>
            </tr>
          </thead>
          <tbody>
            {summaryTrend.map((row, i) => {
              const prev = i > 0 ? summaryTrend[i - 1] : null;
              return (
                <tr
                  key={i}
                  className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-700/30"
                >
                  <td className="py-2 font-medium text-slate-700 dark:text-slate-200">
                    {row.period || row.date}
                  </td>
                  <td className="py-2 text-center text-slate-600 dark:text-slate-300">
                    {row.total_risks}
                    {prev && (
                      <TrendArrow current={row.total_risks} previous={prev.total_risks} inverse />
                    )}
                  </td>
                  <td className="py-2 text-center text-slate-600 dark:text-slate-300">
                    {row.critical_risks}
                    {prev && (
                      <TrendArrow
                        current={row.critical_risks}
                        previous={prev.critical_risks}
                        inverse
                      />
                    )}
                  </td>
                  <td className="py-2 text-center text-slate-600 dark:text-slate-300">
                    {row.compliance_rate}%
                    {prev && (
                      <TrendArrow current={row.compliance_rate} previous={prev.compliance_rate} />
                    )}
                  </td>
                  <td className="py-2 text-center text-slate-600 dark:text-slate-300">
                    {row.findings_closure_rate}%
                    {prev && (
                      <TrendArrow
                        current={row.findings_closure_rate}
                        previous={prev.findings_closure_rate}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   MAIN PAGE
   ════════════════════════════════════════════════════════════════════════════ */
const PERIOD_OPTIONS = [
  { label: '3 أشهر', value: 3 },
  { label: '6 أشهر', value: 6 },
  { label: '12 شهر', value: 12 },
];

export default function TrendAnalyticsPage() {
  const { t, theme } = useUI();
  const isDark = theme === 'dark';

  const [months, setMonths] = useState(6);
  const [trendData, setTrendData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadTrend = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await snapshotAPI.getTrend(months);
      setTrendData(data);
    } catch {
      setError(t('trends.loadError') || 'فشل تحميل بيانات الاتجاهات');
    } finally {
      setLoading(false);
    }
  }, [months, t]);

  useEffect(() => {
    loadTrend();
  }, [loadTrend]);

  const handleGenerateSnapshot = async () => {
    setGenerating(true);
    setGenMessage('');
    try {
      const result = await snapshotAPI.generateCurrent();
      setGenMessage(result.message || 'تم');
      await loadTrend();
    } catch {
      setGenMessage('فشل إنشاء الـ Snapshot');
    } finally {
      setGenerating(false);
    }
  };

  // ── PDF export — unified pdfReport service ────────────────────────────
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();
  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportPDF(reportRef.current, {
        fileName: `trend-analytics-${new Date().toISOString().split('T')[0]}.pdf`,
        orgName: 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [exportPDF]);

  /* Summary cards — compare last two points */
  const summary = trendData?.summary_trend ?? [];
  const current = summary[summary.length - 1] ?? null;
  const previous = summary[summary.length - 2] ?? null;
  const hasData = (trendData?.risk_trend?.length ?? 0) > 0;

  if (loading)
    return (
      <div className="p-6">
        <ChartPageSkeleton />
      </div>
    );

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t('trends.title')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('trends.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period filter */}
          <div className="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setMonths(opt.value)}
                className={`px-3 py-1.5 text-xs font-medium transition ${
                  months === opt.value
                    ? 'bg-sky-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Refresh */}
          <button
            onClick={loadTrend}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('common.refresh') || 'تحديث'}
          </button>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            disabled={exporting || isExporting || !hasData}
            className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-500 disabled:opacity-60"
            aria-label="تصدير PDF"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exporting ? t('common.exporting') || 'جاري التصدير...' : 'تصدير PDF'}
          </button>

          {/* Generate snapshot */}
          <button
            onClick={handleGenerateSnapshot}
            disabled={generating}
            className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-500 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            {t('trends.generateSnapshot')}
          </button>
        </div>
      </div>

      {/* Generate message */}
      {genMessage && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-700 dark:border-sky-700/40 dark:bg-sky-900/20 dark:text-sky-300">
          {genMessage}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* No data */}
      {!loading && !error && !hasData && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 dark:border-slate-700 dark:bg-slate-800">
          <Camera className="mb-3 h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('trends.noData')}</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-600">
            {t('trends.createFirst')}
          </p>
          <button
            onClick={handleGenerateSnapshot}
            disabled={generating}
            className="mt-4 flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            {t('trends.generateSnapshot')}
          </button>
        </div>
      )}

      {/* Content */}
      {!loading && !error && hasData && (
        <div id="trend-analytics-content" className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <TrendCard
              title={t('trends.totalRisks')}
              value={current?.total_risks}
              change={calcChange(current?.total_risks, previous?.total_risks)}
              goodDirection="down"
            />
            <TrendCard
              title={t('trends.criticalRisks')}
              value={current?.critical_risks}
              change={calcChange(current?.critical_risks, previous?.critical_risks)}
              goodDirection="down"
            />
            <TrendCard
              title={t('trends.complianceRate')}
              value={current?.compliance_rate != null ? `${current.compliance_rate}%` : '—'}
              change={calcChange(current?.compliance_rate, previous?.compliance_rate)}
              goodDirection="up"
            />
            <TrendCard
              title={t('trends.closureRate')}
              value={
                current?.findings_closure_rate != null ? `${current.findings_closure_rate}%` : '—'
              }
              change={calcChange(current?.findings_closure_rate, previous?.findings_closure_rate)}
              goodDirection="up"
            />
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <RiskTrendChart data={trendData?.risk_trend ?? []} t={t} isDark={isDark} />
            <ComplianceTrendChart data={trendData?.compliance_trend ?? []} t={t} isDark={isDark} />
          </div>
          <FindingsTrendChart data={trendData?.findings_trend ?? []} t={t} isDark={isDark} />

          {/* Month comparison table */}
          <MonthComparisonTable summaryTrend={trendData?.summary_trend} t={t} />
        </div>
      )}

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {trendData && hasData && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <TrendAnalyticsReportShell ref={reportRef} trendData={trendData} months={months} />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Trend Analytics report                                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */
const TrendAnalyticsReportShell = React.forwardRef(function TrendAnalyticsReportShell(
  { trendData, months },
  ref
) {
  const summary = trendData.summary_trend ?? [];
  const riskTrend = trendData.risk_trend ?? [];
  const complianceTrend = trendData.compliance_trend ?? [];
  const findingsTrend = trendData.findings_trend ?? [];
  const current = summary[summary.length - 1] ?? null;
  const first = summary[0] ?? null;

  // Pre-render charts via Canvas 2D helpers (deterministic, same look as
  // the Executive Report charts).
  const charts = useMemo(() => {
    const complianceLineSrc =
      complianceTrend.length >= 2
        ? drawLineCanvas(
            complianceTrend.map((p) => p.date || ''),
            complianceTrend.map((p) => Number(p.average_rate || 0)),
            720,
            260
          )
        : null;
    const riskTotalLineSrc =
      riskTrend.length >= 2
        ? drawLineCanvas(
            riskTrend.map((p) => p.date || ''),
            riskTrend.map(
              (p) =>
                Number(p.critical || 0) +
                Number(p.high || 0) +
                Number(p.medium || 0) +
                Number(p.low || 0)
            ),
            720,
            260
          )
        : null;
    const findingsBarSrc =
      findingsTrend.length > 0
        ? drawBarCanvas(
            findingsTrend.map((p) => (p.date || '').slice(-7)),
            findingsTrend.map((p) => Number(p.open || 0) + Number(p.closed || 0)),
            findingsTrend.map(() => reportTheme.colors.brand.blue),
            720,
            240
          )
        : null;
    return { complianceLineSrc, riskTotalLineSrc, findingsBarSrc };
  }, [riskTrend, complianceTrend, findingsTrend]);

  const today = new Date().toISOString().slice(0, 10);

  // Period delta helpers for the KpiGrid sub-labels.
  const delta = (curr, prev) => {
    if (prev == null || curr == null) return '';
    const d = curr - prev;
    const sign = d > 0 ? '+' : '';
    return `${sign}${d.toFixed(1)} vs first`;
  };

  return (
    <ReportShell
      ref={ref}
      orgName="Suhail"
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'Trend Analytics Report',
        titleAr: 'تقرير تحليلات الاتجاهات',
        subtitle: `Last ${months} months`,
        infoRows: [
          ['Period', `Last ${months} months`],
          ['Snapshots Analysed', String(summary.length)],
          ['Risk Trend Points', String(riskTrend.length)],
          ['Compliance Trend Points', String(complianceTrend.length)],
          ['Findings Trend Points', String(findingsTrend.length)],
          ['Generated At', today],
          ['Classification', 'Confidential'],
        ],
      }}
    >
      <SectionHeader title="Current Snapshot" subtitle="Latest period vs first in window" />
      {current && (
        <KpiGrid
          columns={4}
          items={[
            {
              label: 'Total Risks',
              value: current.total_risks ?? 0,
              color: reportTheme.colors.brand.navy,
              sub: first ? delta(current.total_risks, first.total_risks) : '',
            },
            {
              label: 'Critical Risks',
              value: current.critical_risks ?? 0,
              color: reportTheme.colors.status.danger,
              bg: reportTheme.colors.status.dangerBg,
              sub: first ? delta(current.critical_risks, first.critical_risks) : '',
            },
            {
              label: 'Avg Compliance',
              value: `${(current.compliance_rate ?? 0).toFixed?.(1) ?? current.compliance_rate}%`,
              color: reportTheme.colors.brand.blue,
              bg: reportTheme.colors.status.infoBg,
            },
            {
              label: 'Snapshots',
              value: summary.length,
              color: reportTheme.colors.text.muted,
            },
          ]}
        />
      )}

      {charts.complianceLineSrc && (
        <>
          <SectionHeader
            title="Compliance Trend"
            subtitle="Average framework compliance over time"
          />
          <ChartBlock
            src={charts.complianceLineSrc}
            caption="Average Compliance Rate (%)"
            alt="Line chart of compliance rate over time"
            height={300}
          />
        </>
      )}

      {charts.riskTotalLineSrc && (
        <>
          <SectionHeader title="Risk Trend" subtitle="Total registered risks per snapshot" />
          <ChartBlock
            src={charts.riskTotalLineSrc}
            caption="Total Risks Over Time"
            alt="Line chart of total risks across snapshots"
            height={300}
          />
          <DataTable
            caption="Risk Severity Breakdown by Period"
            headers={[
              { label: 'Period', width: 110 },
              { label: 'Critical', align: 'center', width: 70 },
              { label: 'High', align: 'center', width: 70 },
              { label: 'Medium', align: 'center', width: 70 },
              { label: 'Low', align: 'center', width: 70 },
              { label: 'Total', align: 'center', width: 70 },
            ]}
            rows={riskTrend.map((p) => {
              const total =
                Number(p.critical || 0) +
                Number(p.high || 0) +
                Number(p.medium || 0) +
                Number(p.low || 0);
              return [
                { value: p.date, color: reportTheme.colors.brand.navy },
                {
                  value: p.critical ?? 0,
                  badge: true,
                  bg: reportTheme.colors.status.dangerBg,
                  color: reportTheme.colors.status.dangerFg,
                },
                { value: p.high ?? 0, align: 'center' },
                { value: p.medium ?? 0, align: 'center' },
                { value: p.low ?? 0, align: 'center' },
                { value: total, align: 'center' },
              ];
            })}
          />
        </>
      )}

      {findingsTrend.length > 0 && (
        <>
          <SectionHeader title="Findings Trend" subtitle="Open / closed counts + closure rate" />
          {charts.findingsBarSrc && (
            <ChartBlock
              src={charts.findingsBarSrc}
              caption="Total Findings Per Period"
              alt="Bar chart of total findings per snapshot"
              height={280}
            />
          )}
          <DataTable
            headers={[
              { label: 'Period', width: 110 },
              { label: 'Open', align: 'center', width: 70 },
              { label: 'Closed', align: 'center', width: 70 },
              { label: 'Closure Rate', align: 'center', width: 110 },
            ]}
            rows={findingsTrend.map((p) => {
              const rate = Number(p.closure_rate ?? 0);
              return [
                { value: p.date, color: reportTheme.colors.brand.navy },
                {
                  value: p.open ?? 0,
                  badge: true,
                  bg: reportTheme.colors.status.warningBg,
                  color: reportTheme.colors.status.warningFg,
                },
                {
                  value: p.closed ?? 0,
                  badge: true,
                  bg: reportTheme.colors.status.successBg,
                  color: reportTheme.colors.status.successFg,
                },
                {
                  value: `${rate}%`,
                  align: 'center',
                  color:
                    rate >= 75
                      ? reportTheme.colors.status.success
                      : rate >= 50
                        ? reportTheme.colors.status.warning
                        : reportTheme.colors.status.danger,
                },
              ];
            })}
          />
        </>
      )}

      {summary.length > 0 && (
        <>
          <SectionHeader
            title="Month-over-Month Summary"
            subtitle="Period-by-period snapshot comparison"
          />
          <DataTable
            headers={[
              { label: 'Period', width: 110 },
              { label: 'Total Risks', align: 'center', width: 90 },
              { label: 'Critical', align: 'center', width: 70 },
              { label: 'Avg Inherent', align: 'center', width: 90 },
              { label: 'Avg Residual', align: 'center', width: 90 },
              { label: 'Compliance', align: 'center', width: 90 },
            ]}
            rows={summary.map((p) => [
              { value: p.period, color: reportTheme.colors.brand.navy },
              { value: p.total_risks ?? 0, align: 'center' },
              { value: p.critical_risks ?? 0, align: 'center' },
              {
                value: (p.avg_inherent_score ?? 0).toFixed?.(2) ?? p.avg_inherent_score,
                align: 'center',
              },
              {
                value: (p.avg_residual_score ?? 0).toFixed?.(2) ?? p.avg_residual_score,
                align: 'center',
              },
              {
                value: `${p.compliance_rate ?? 0}%`,
                badge: true,
                bg: reportTheme.colors.status.infoBg,
                color: reportTheme.colors.status.infoFg,
              },
            ])}
          />
        </>
      )}
    </ReportShell>
  );
});
