import { useMemo, useState, useCallback } from 'react';
import { FileText, ShieldCheck, BarChart3 } from 'lucide-react';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import Heatmap from '../components/dashboard/Heatmap';
import { PageCard } from '../components/ui';
import { RISK_LEVELS, bandForScore } from '../utils/riskConstants';
import ReportsFiltersBar from '../components/reports/ReportsFiltersBar';
import ReportsKpiCard from '../components/reports/ReportsKpiCard';
import RiskBurndownChart from '../components/reports/RiskBurndownChart';
import ComplianceByFamilyChart from '../components/reports/ComplianceByFamilyChart';

const DEPT_KEYS = [
  { value: 'all', labelKey: 'reports.departments.all' },
  { value: 'cyber', labelKey: 'reports.departments.cyber' },
  { value: 'infra', labelKey: 'reports.departments.infra' },
  { value: 'data', labelKey: 'reports.departments.data' },
  { value: 'business', labelKey: 'reports.departments.business' },
];

const CRIT_KEYS = [
  { value: 'all', labelKey: 'reports.criticalities.all' },
  { value: 'critical', labelKey: 'reports.criticalities.critical' },
  { value: 'high', labelKey: 'reports.criticalities.high' },
  { value: 'medium', labelKey: 'reports.criticalities.medium' },
  { value: 'low', labelKey: 'reports.criticalities.low' },
];

function classifyCriticality(score) {
  if (score >= 20) return 'critical';
  if (score >= 15) return 'high';
  if (score >= 9) return 'medium';
  return 'low';
}

function deriveDepartment(assetName) {
  if (!assetName) return 'cyber';
  const name = assetName.toLowerCase();
  if (name.includes('هوية') || name.includes('iam')) return 'cyber';
  if (name.includes('قاعدة') || name.includes('database') || name.includes('بيانات')) return 'data';
  if (name.includes('بنية') || name.includes('gateway') || name.includes('خوادم')) return 'infra';
  if (name.includes('أعمال') || name.includes('business')) return 'business';
  return 'cyber';
}

function filterByDateRange(risks, dateRange) {
  if (dateRange === 'last_30' || dateRange === 'last_90' || dateRange === 'year_to_date') {
    const today = new Date();
    let daysBack = 365;
    if (dateRange === 'last_30') daysBack = 30;
    if (dateRange === 'last_90') daysBack = 90;
    const threshold = new Date(today);
    threshold.setDate(today.getDate() - daysBack);

    return risks.filter((r) => {
      if (!r.dueDate) return true;
      const d = new Date(r.dueDate);
      // In mock data most dates are in the future – keep them visible
      return d >= threshold || d >= today;
    });
  }
  return risks;
}

function ReportsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-6 w-48 animate-pulse rounded-full bg-slate-200/80 dark:bg-slate-800" />
        <div className="h-4 w-80 animate-pulse rounded-full bg-slate-100/80 dark:bg-slate-900/80" />
      </div>
      <div className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-700/70 dark:bg-slate-900/80" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-700/70 dark:bg-slate-900/80"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-700/70 dark:bg-slate-900/80 lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-700/70 dark:bg-slate-900/80" />
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const { risks, controls, kpis, loading } = useApp();
  const { t } = useUI();

  const handleExportExcel = useCallback(
    async (dataType) => {
      try {
        // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
        const { utils, writeFile } = await import('xlsx');
        let data = [];
        let sheetName = 'Report';
        let filename = 'report';

        if (dataType === 'risks') {
          sheetName = 'Risks';
          filename = 'risks-report';
          data = risks.map((r) => ({
            التهديد: r.threat || '',
            الأصل: r.asset || '',
            الدرجة: r.score ?? '',
            الاحتمالية: r.likelihood ?? '',
            الأثر: r.impact ?? '',
            المالك: r.owner || '',
            الحالة: r.status || '',
          }));
        } else if (dataType === 'compliance') {
          sheetName = 'Compliance';
          filename = 'compliance-report';
          data = controls.map((c) => ({
            الضابط: c.control_id || c.code || c.name || '',
            الإطار: c.framework_name || c.framework || '',
            الحالة: c.implementation_status || c.compliance_status || c.status || '',
            الأولوية: c.priority || '',
          }));
        } else if (dataType === 'burndown') {
          sheetName = 'Risk Burndown';
          filename = 'risk-burndown';
          data = risks.map((r) => ({
            التهديد: r.threat || '',
            الدرجة: r.score ?? '',
            الأصل: r.asset || '',
            'تاريخ الاستحقاق': r.dueDate || '',
            المالك: r.owner || '',
          }));
        }

        const ws = utils.json_to_sheet(data);
        const wb = utils.book_new();
        utils.book_append_sheet(wb, ws, sheetName);
        ws['!cols'] = data[0] ? Object.keys(data[0]).map(() => ({ wch: 20 })) : [];
        writeFile(wb, `${filename}-${new Date().toISOString().split('T')[0]}.xlsx`);
      } catch (err) {
        console.error('Export failed:', err);
      }
    },
    [risks, controls]
  );

  const departments = useMemo(
    () => DEPT_KEYS.map((d) => ({ value: d.value, label: t(d.labelKey) })),
    [t]
  );
  const criticalities = useMemo(
    () => CRIT_KEYS.map((c) => ({ value: c.value, label: t(c.labelKey) })),
    [t]
  );

  const [filters, setFilters] = useState({
    dateRange: 'last_90',
    department: 'all',
    criticality: 'all',
  });

  const filteredRisks = useMemo(() => {
    let r = filterByDateRange(risks, filters.dateRange);
    if (filters.department !== 'all') {
      r = r.filter((risk) => deriveDepartment(risk.asset) === filters.department);
    }
    if (filters.criticality !== 'all') {
      r = r.filter((risk) => classifyCriticality(risk.score ?? 0) === filters.criticality);
    }
    return r;
  }, [risks, filters]);

  const byLevel = useMemo(() => {
    // Use bandForScore() (single source of truth in riskConstants) and an
    // explicit level whitelist. The previous inline thresholds referenced
    // RISK_LEVELS.SEVERE / .MEDIUM — keys that don't exist on RISK_LEVELS —
    // so `counts[undefined]++` produced an "undefined: NaN" entry.
    const LEVEL_ORDER = [
      RISK_LEVELS.VERY_LOW,
      RISK_LEVELS.LOW,
      RISK_LEVELS.MODERATE,
      RISK_LEVELS.HIGH,
      RISK_LEVELS.CATASTROPHIC,
      RISK_LEVELS.NOT_ASSESSED,
    ];
    const counts = Object.fromEntries(LEVEL_ORDER.map((l) => [l, 0]));
    filteredRisks.forEach((r) => {
      const level = bandForScore(r?.score).level;
      const bucket = level in counts ? level : RISK_LEVELS.NOT_ASSESSED;
      counts[bucket] += 1;
    });
    return counts;
  }, [filteredRisks]);

  const [selectedBucket, setSelectedBucket] = useState(null);

  const risksInSelectedBucket = useMemo(() => {
    if (!selectedBucket) return filteredRisks;
    return filteredRisks.filter((r) => {
      const score = r.score ?? 0;
      const likelihood = r.likelihood ?? Math.ceil(score / 5);
      const impact = r.impact ?? Math.ceil(score / 5);
      return likelihood === selectedBucket.likelihood && impact === selectedBucket.impact;
    });
  }, [filteredRisks, selectedBucket]);

  if (loading) {
    return <ReportsSkeleton />;
  }

  const totalFiltered = filteredRisks.length;
  const criticalCount = filteredRisks.filter((r) => (r.score ?? 0) >= 20).length;
  const complianceScore = kpis?.complianceScore ?? 78;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('reports.title')}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('reports.subtitle')}</p>
      </div>

      <ReportsFiltersBar
        filters={filters}
        onChange={setFilters}
        departments={departments}
        criticalities={criticalities}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <ReportsKpiCard
          title={t('reports.totalRisks')}
          value={totalFiltered}
          delta={5}
          deltaLabel={t('reports.comparedToLastMonth')}
          description={t('reports.totalRisksDesc')}
          icon={FileText}
          variant="accent"
          onExport={() => handleExportExcel('risks')}
        />
        <ReportsKpiCard
          title={t('reports.criticalHigh')}
          value={criticalCount}
          delta={-3}
          description={t('reports.criticalHighDesc')}
          icon={ShieldCheck}
          onExport={() => handleExportExcel('risks')}
        />
        <ReportsKpiCard
          title={t('reports.complianceRate')}
          value={`${complianceScore}%`}
          description={t('reports.complianceRateDesc')}
          icon={BarChart3}
          onExport={() => handleExportExcel('compliance')}
        >
          <div className="flex items-center gap-3 pt-1">
            <div className="relative h-10 w-10">
              <div className="absolute inset-0 rounded-full border border-slate-200/80 dark:border-slate-700/70" />
              <div
                className="absolute inset-1 rounded-full bg-gradient-to-br from-emerald-500/80 via-sky-500/80 to-sky-400/70"
                style={{
                  maskImage: 'conic-gradient(from 270deg, black 0turn, transparent 0turn)',
                  WebkitMaskImage: 'conic-gradient(from 270deg, black 0turn, transparent 0turn)',
                }}
              />
              <div className="absolute inset-2 rounded-full bg-slate-950/95 text-[10px] font-semibold text-slate-100 dark:bg-slate-950">
                <div className="flex h-full items-center justify-center">{complianceScore}%</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('reports.complianceGrowth')}
            </p>
          </div>
        </ReportsKpiCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <PageCard
          className="lg:col-span-7"
          title={t('reports.riskMatrix')}
          subtitle={
            selectedBucket
              ? `${t('reports.cellRisksCount').replace('{l}', selectedBucket.likelihood).replace('{i}', selectedBucket.impact)} ${risksInSelectedBucket.length}`
              : t('reports.riskMatrixSubtitle')
          }
          action={
            <button
              type="button"
              onClick={() => handleExportExcel('risks')}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              aria-label="تصدير Excel"
            >
              <FileText className="h-3.5 w-3.5" />
              {t('reports.exportPdf')}
            </button>
          }
        >
          <Heatmap
            risks={filteredRisks}
            onCellSelect={setSelectedBucket}
            selectedCell={selectedBucket}
          />
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {Object.entries(byLevel).map(([level, count]) => {
              if (!level || level === 'undefined') return null;
              const safeCount = Number.isFinite(count) ? count : 0;
              return (
                <div
                  key={level}
                  className="rounded-xl bg-slate-100/80 px-3 py-1.5 text-slate-700 dark:bg-slate-900/70 dark:text-slate-300"
                >
                  <span className="font-medium">{level}</span>
                  <span className="mx-1">·</span>
                  <span>{safeCount}</span>
                </div>
              );
            })}
          </div>
        </PageCard>

        <PageCard
          className="lg:col-span-5"
          title={t('reports.complianceByDomain')}
          subtitle={t('reports.complianceByDomainSub')}
          action={
            <button
              type="button"
              onClick={() => handleExportExcel('compliance')}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              aria-label="تصدير Excel"
            >
              <FileText className="h-3.5 w-3.5" />
              {t('reports.exportPdf')}
            </button>
          }
        >
          <ComplianceByFamilyChart controls={controls} />
        </PageCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <PageCard
          className="lg:col-span-8"
          title={t('reports.burndownChart')}
          subtitle={t('reports.burndownChartSub')}
          action={
            <button
              type="button"
              onClick={() => handleExportExcel('burndown')}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              aria-label="تصدير Excel"
            >
              <FileText className="h-3.5 w-3.5" />
              {t('reports.exportPdf')}
            </button>
          }
        >
          <RiskBurndownChart />
        </PageCard>

        <PageCard
          className="lg:col-span-4"
          title={
            selectedBucket
              ? t('reports.cellDetail')
                  .replace('{l}', selectedBucket.likelihood)
                  .replace('{i}', selectedBucket.impact)
              : t('reports.focusedList')
          }
          subtitle={selectedBucket ? t('reports.cellDetailSub') : t('reports.focusedListSub')}
        >
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">
            {risksInSelectedBucket.slice(0, 8).map((risk) => (
              <div
                key={risk.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs dark:border-slate-700/70 dark:bg-slate-900/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{risk.threat}</p>
                  <span className="rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-slate-100 dark:bg-slate-800">
                    {risk.score}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {risk.asset}
                </p>
                {risk.owner && (
                  <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                    {risk.owner}
                  </p>
                )}
              </div>
            ))}
            {risksInSelectedBucket.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('reports.noRisksMatch')}
              </p>
            )}
          </div>
        </PageCard>
      </div>
    </div>
  );
}
