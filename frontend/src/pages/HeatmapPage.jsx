import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import Heatmap from '../components/dashboard/Heatmap';
import { PageCard } from '../components/ui';
import { RISK_LEVELS, bandForScore } from '../utils/riskConstants';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { HeatmapSkeleton } from '../components/common/PageSkeletons';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  theme as reportTheme,
} from '../services/pdfReport';

function scoreBadgeClass(score) {
  if (score >= 20) return 'bg-red-500 text-white';
  if (score >= 15) return 'bg-red-400 text-white';
  if (score >= 10) return 'bg-orange-500 text-white';
  if (score >= 5) return 'bg-yellow-400 text-gray-800';
  return 'bg-green-400 text-gray-800';
}

export default function HeatmapPage() {
  const navigate = useNavigate();
  const { risks, loading, error, fetchInitialData } = useApp();
  const { t } = useUI();
  const [exporting, setExporting] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);

  const handleCellSelect = useCallback((cell) => {
    setSelectedCell((prev) =>
      prev?.likelihood === cell.L && prev?.impact === cell.I
        ? null
        : { likelihood: cell.L, impact: cell.I, score: cell.score, level: cell.level }
    );
  }, []);

  const filteredRisks = useMemo(() => {
    if (!selectedCell) return [];
    return risks.filter((r) => {
      const L = Number(r.inherent_likelihood ?? r.likelihood);
      const I = Number(r.inherent_impact ?? r.impact);
      return L === selectedCell.likelihood && I === selectedCell.impact;
    });
  }, [selectedCell, risks]);

  // ── Export PDF — unified pdfReport service ──────────────────────────────
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();
  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportPDF(reportRef.current, {
        fileName: `risk-heatmap-${new Date().toISOString().split('T')[0]}.pdf`,
        orgName: 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [exportPDF]);

  if (loading) return <HeatmapSkeleton />;
  if (error) return <ErrorState message={error} onRetry={fetchInitialData} />;
  if (!risks.length) {
    return (
      <EmptyState
        title="لا توجد مخاطر"
        message="لم يتم تسجيل أي مخاطر بعد. أضف مخاطر لعرضها على الخريطة الحرارية."
      />
    );
  }

  // Use bandForScore() (single source of truth in riskConstants) and an
  // explicit level whitelist. The previous inline thresholds referenced
  // RISK_LEVELS.SEVERE / .MEDIUM — keys that don't exist on RISK_LEVELS —
  // so `byLevel[undefined]++` produced an "undefined: NaN" row in the
  // distribution card and silently dropped Catastrophic / Moderate counts.
  const LEVEL_ORDER = [
    RISK_LEVELS.VERY_LOW,
    RISK_LEVELS.LOW,
    RISK_LEVELS.MODERATE,
    RISK_LEVELS.HIGH,
    RISK_LEVELS.CATASTROPHIC,
    RISK_LEVELS.NOT_ASSESSED,
  ];
  const byLevel = Object.fromEntries(LEVEL_ORDER.map((l) => [l, 0]));
  risks.forEach((r) => {
    const level = bandForScore(r?.score).level;
    const bucket = level in byLevel ? level : RISK_LEVELS.NOT_ASSESSED;
    byLevel[bucket] += 1;
  });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('heatmap.title') || 'الخريطة الحرارية'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Likelihood × Impact — 5×5
          </p>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting || isExporting}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          aria-label="تصدير PDF"
        >
          {exporting || isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>{exporting || isExporting ? 'جاري التصدير...' : 'تصدير PDF'}</span>
        </button>
      </div>

      {/* Heatmap + distribution */}
      <div id="heatmap-container">
        <PageCard title="5×5" subtitle="Likelihood × Impact">
          <Heatmap risks={risks} onCellSelect={handleCellSelect} selectedCell={selectedCell} />
        </PageCard>

        <PageCard title={t('heatmap.distribution') || 'توزيع المخاطر'}>
          <div className="flex flex-wrap gap-4">
            {Object.entries(byLevel).map(([level, count]) => {
              if (!level || level === 'undefined') return null;
              const safeCount = Number.isFinite(count) ? count : 0;
              return (
                <div key={level} className="rounded-xl bg-slate-100 px-5 py-3 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">{level}: </span>
                  <span className="font-bold text-slate-900 dark:text-white">{safeCount}</span>
                </div>
              );
            })}
          </div>
        </PageCard>
      </div>

      {/* Filtered risks panel — shown only when a cell is selected */}
      {selectedCell && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 overflow-hidden">
          {/* Panel header */}
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('heatmap.selectedRisks') || 'المخاطر في هذه الخلية'}
              </h3>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${scoreBadgeClass(selectedCell.score)}`}
              >
                L{selectedCell.likelihood} × I{selectedCell.impact} · {t('heatmap.score') || 'درجة'}{' '}
                {selectedCell.score}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                ({filteredRisks.length} {t('heatmap.risks') || 'مخاطر'})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCell(null)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 transition"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Table or empty state */}
          {filteredRisks.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="py-3 px-4 text-start text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {t('heatmap.riskId') || 'رقم الخطر'}
                    </th>
                    <th className="py-3 px-4 text-start text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {t('heatmap.riskTitle') || 'عنوان الخطر'}
                    </th>
                    <th className="py-3 px-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {t('heatmap.score') || 'الدرجة'}
                    </th>
                    <th className="py-3 px-4 text-start text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {t('heatmap.status') || 'الحالة'}
                    </th>
                    <th className="py-3 px-4 text-start text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {t('heatmap.owner') || 'المسؤول'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRisks.map((risk) => (
                    <tr
                      key={risk.id}
                      onClick={() => navigate('/risks/register')}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {risk.risk_unique_id || risk.riskId || risk.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate">
                        {risk.title || '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${scoreBadgeClass(selectedCell.score)}`}
                        >
                          {selectedCell.score}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {risk.status || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {risk.risk_owner || risk.owner_primary_name || risk.owner || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <p className="text-sm">
                {t('heatmap.noRisksInCell') || 'لا توجد مخاطر في هذه الخلية'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      <div
        aria-hidden="true"
        style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
      >
        <HeatmapReportShell
          ref={reportRef}
          risks={risks}
          byLevel={byLevel}
          selectedCell={selectedCell}
          filteredRisks={filteredRisks}
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Heatmap report — composes the unified shell with the 5×5 matrix +        */
/*  per-level distribution + (optional) selected-cell risks table.           */
/* ═══════════════════════════════════════════════════════════════════════════ */
const HEAT_CELL_COLOR = (l, i) => {
  const s = l * i;
  if (s >= 20) return '#991b1b';
  if (s >= 15) return '#dc2626';
  if (s >= 10) return '#f59e0b';
  if (s >= 5) return '#16a34a';
  return '#22c55e';
};
const LEVEL_KPI_COLOR = (level) => {
  // RISK_LEVELS canonical keys are CATASTROPHIC / MODERATE (NCA NFCRM-1:2025).
  // Legacy 'Severe' / 'Medium' string literals retained as aliases so any older
  // serialized payloads still resolve to a non-default color.
  switch (level) {
    case 'Severe':
    case RISK_LEVELS.CATASTROPHIC:
      return reportTheme.colors.status.danger;
    case 'High':
    case RISK_LEVELS.HIGH:
      return reportTheme.colors.status.danger;
    case 'Medium':
    case RISK_LEVELS.MODERATE:
      return reportTheme.colors.status.warning;
    case 'Low':
    case RISK_LEVELS.LOW:
      return reportTheme.colors.status.success;
    default:
      return reportTheme.colors.brand.blue;
  }
};

const HeatmapReportShell = React.forwardRef(function HeatmapReportShell(
  { risks, byLevel, selectedCell, filteredRisks },
  ref
) {
  // Build 5×5 count grid from the source risks. Mirrors the on-screen
  // Heatmap derivation but renders to a plain inline table so the
  // canvas snapshot is deterministic.
  const grid = Array.from({ length: 5 }, (_, ri) =>
    Array.from({ length: 5 }, (_, ci) => {
      const L = 5 - ri; // row 0 = L=5 (top)
      const I = ci + 1;
      return { L, I, count: 0 };
    })
  );
  risks.forEach((r) => {
    const L = Math.max(1, Math.min(5, Number(r.inherent_likelihood ?? r.likelihood) || 1));
    const I = Math.max(1, Math.min(5, Number(r.inherent_impact ?? r.impact) || 1));
    grid[5 - L][I - 1].count += 1;
  });

  const today = new Date().toISOString().slice(0, 10);
  return (
    <ReportShell
      ref={ref}
      orgName="Suhail"
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'Risk Heatmap',
        titleAr: 'الخريطة الحرارية للمخاطر',
        subtitle: '5 × 5 — Likelihood × Impact',
        infoRows: [
          ['Total Risks', String(risks.length)],
          ['Generated At', today],
          ['Matrix', '5 likelihood × 5 impact'],
          ['Classification', 'Confidential'],
        ],
      }}
    >
      <SectionHeader title="Risk Heat Matrix" subtitle="Count of risks per cell (L × I)" />
      <div
        data-pdf-break
        style={{
          margin: '8px 0 18px',
          fontFamily: reportTheme.fontFamily,
          breakInside: 'avoid',
        }}
      >
        <table style={{ borderCollapse: 'collapse', margin: '0 auto' }}>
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
                    width: 90,
                    textAlign: 'center',
                  }}
                >
                  I{i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, ri) => (
              <tr key={ri}>
                <td
                  style={{
                    padding: 6,
                    fontSize: 9,
                    color: reportTheme.colors.text.muted,
                    fontWeight: 700,
                    textAlign: 'right',
                  }}
                >
                  L{5 - ri}
                </td>
                {row.map((cell) => (
                  <td
                    key={`${cell.L}-${cell.I}`}
                    style={{
                      background: HEAT_CELL_COLOR(cell.L, cell.I),
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 14,
                      textAlign: 'center',
                      padding: 14,
                      border: '2px solid #fff',
                      width: 84,
                      height: 60,
                    }}
                  >
                    {cell.count > 0 ? cell.count : ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 24,
            marginTop: 10,
            fontSize: 9,
            color: reportTheme.colors.text.muted,
            fontWeight: 600,
          }}
        >
          <span>I = Impact →</span>
          <span>L = Likelihood ↑</span>
        </div>
      </div>

      <SectionHeader title="Distribution by Level" subtitle="Risk count grouped by severity band" />
      <KpiGrid
        columns={Math.min(5, Object.keys(byLevel).length || 1)}
        items={Object.entries(byLevel).map(([level, count]) => ({
          label: level,
          value: count,
          color: LEVEL_KPI_COLOR(level),
        }))}
      />

      {selectedCell && filteredRisks.length > 0 && (
        <>
          <SectionHeader
            title={`Selected Cell — L${selectedCell.likelihood} × I${selectedCell.impact}`}
            subtitle={`Score ${selectedCell.score} — ${filteredRisks.length} risk(s)`}
          />
          <DataTable
            headers={[
              { label: 'Risk ID', width: 100 },
              { label: 'Title' },
              { label: 'Score', align: 'center', width: 60 },
              { label: 'Status', width: 90 },
              { label: 'Owner' },
            ]}
            rows={filteredRisks.map((r) => [
              {
                value: r.risk_unique_id || r.riskId || r.id,
                color: reportTheme.colors.brand.navy,
              },
              r.title || '—',
              {
                value: selectedCell.score,
                badge: true,
                bg: reportTheme.colors.status.warningBg,
                color: reportTheme.colors.status.warningFg,
              },
              r.status || '—',
              r.risk_owner || r.owner_primary_name || r.owner || '—',
            ])}
          />
        </>
      )}
    </ReportShell>
  );
});
