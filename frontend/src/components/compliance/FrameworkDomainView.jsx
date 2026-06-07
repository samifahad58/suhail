/**
 * FrameworkDomainView — the universal framework rendering surface.
 *
 * Consumes the unified shape produced by `lib/framework-adapter.js`:
 *
 *   { depth: 2 | 3,
 *     kpis: { compliant, partial, non_compliant, total, progress_pct },
 *     domains: [{ id, code, title_ar, title_en, progress_pct,
 *                 subdomains_count, controls_count,
 *                 subdomains?: [...], controls?: [...] }] }
 *
 * Layout (top → bottom):
 *   1) KPI strip (4 cards)
 *   2) Filter bar (search + status + priority)
 *   3) Domain card grid (progress rings) — click to set the active domain
 *   4) Active-domain panel:
 *        depth=3 → list of SubdomainSection (existing component)
 *        depth=2 → ControlRow rows directly under a single header
 *
 * Phase-1 invariants are preserved by delegating row rendering to the
 * existing `ControlRow` (Paperclip / checkbox guards live there).
 */
import { useMemo, useState } from 'react';
import {
  Shield,
  Search,
  X,
  AlertTriangle,
  Clock,
  CheckCircle,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

import AsyncState, { SkeletonRows } from './AsyncState';
import { ProgressRing } from '../nca-ecc/NCAECCWidgets';
import { ControlRow, SubdomainSection } from '../../pages/nca-compliance/NCAControlRow';
import {
  matchesFilters,
  resolveStatus,
  usesComplianceControlAPI,
} from '../../pages/nca-compliance/NCAHelpers.jsx';
import { useUI } from '../../context/useUI';

const STATUS_LABELS_AR = {
  compliant: 'ممتثل',
  partial: 'جزئي',
  not_compliant: 'غير ممتثل',
};

function pickTitle(node, lang) {
  if (!node) return '';
  if (lang === 'ar') return node.title_ar || node.title_en || '';
  return node.title_en || node.title_ar || '';
}

export default function FrameworkDomainView({
  framework,
  shape, // adapter result: { depth, kpis, domains }
  loading,
  error,
  onRetry,
  onControlChange,
  onRefresh,
  selectable = true,
  selectedIds,
  onSelectToggle,
  onOpenEvidence,
}) {
  const { lang } = useUI();
  const [activeIdx, setActiveIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const depth = shape?.depth ?? 3;
  const domains = shape?.domains ?? [];
  const kpis = shape?.kpis ?? {
    compliant: 0,
    partial: 0,
    non_compliant: 0,
    not_applicable: 0,
    total: 0,
    progress_pct: 0,
  };

  const activeDomain = domains[activeIdx] || domains[0] || null;

  // Flatten controls under the active domain so empty-state logic knows
  // whether anything matches the filters.
  const activeControls = useMemo(() => {
    if (!activeDomain) return [];
    if (depth === 2) return activeDomain.controls || [];
    return (activeDomain.subdomains || []).flatMap((sd) => sd.controls || []);
  }, [activeDomain, depth]);

  const hasMatch = useMemo(
    () => activeControls.some((c) => matchesFilters(c, search, statusFilter, priorityFilter)),
    [activeControls, search, statusFilter, priorityFilter]
  );

  const hasFilters = search || statusFilter || priorityFilter;
  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
  };

  // Top-level loading / error — wraps everything below.
  if (loading) {
    return (
      <div className="p-2">
        <SkeletonRows count={6} />
      </div>
    );
  }
  if (error) {
    return (
      <AsyncState loading={false} error={error} onRetry={onRetry} empty={false}>
        {/* unreachable */}
      </AsyncState>
    );
  }
  if (!domains.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-10 text-center dark:border-slate-700/60 dark:bg-slate-800/30">
        <Shield className="mx-auto mb-2 h-8 w-8 text-slate-400" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          لا توجد ضوابط لهذا الإطار
        </p>
      </div>
    );
  }

  const cardCls = 'rounded-2xl border p-4 backdrop-blur-sm';
  const kpiNeutral =
    'border-slate-200 bg-white shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60';
  const kpiSuccess =
    'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10';
  const kpiWarning = 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10';
  const kpiDanger = 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10';

  return (
    <div className="space-y-4" dir="rtl">
      {/* 1. KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${cardCls} ${kpiDanger}`}>
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          <p className="mt-2 text-3xl font-bold tracking-tight text-red-700 dark:text-red-300">
            {kpis.non_compliant}
          </p>
          <p className="mt-1 text-xs font-medium text-red-700/70 dark:text-red-300/80">
            غير مُمتثل
          </p>
        </div>
        <div className={`${cardCls} ${kpiWarning}`}>
          <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <p className="mt-2 text-3xl font-bold tracking-tight text-amber-700 dark:text-amber-300">
            {kpis.partial}
          </p>
          <p className="mt-1 text-xs font-medium text-amber-700/70 dark:text-amber-300/80">جزئي</p>
        </div>
        <div className={`${cardCls} ${kpiSuccess}`}>
          <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
            {kpis.compliant}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700/70 dark:text-emerald-300/80">
            مُمتثل
          </p>
        </div>
        <div className={`${cardCls} ${kpiNeutral}`}>
          <Shield className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <p className="mt-2 text-3xl font-bold tracking-tight text-sky-700 dark:text-sky-300">
            {kpis.progress_pct}%
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            التقدم الإجمالي · {kpis.total} ضابط
          </p>
        </div>
      </div>

      {/* 2. Domain card grid (clickable) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {domains.map((d, i) => {
          const active = i === activeIdx;
          return (
            <button
              key={d.id ?? d.code ?? i}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`relative rounded-xl border p-4 text-start transition-all duration-200 ${
                active
                  ? 'border-sky-300 bg-sky-50 shadow-sm dark:border-sky-500/40 dark:bg-sky-500/10'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-slate-600 dark:hover:bg-slate-900/80'
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                      active
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-slate-500 dark:text-slate-500'
                    }`}
                  >
                    {d.code ? `النطاق ${d.code}` : `النطاق ${i + 1}`}
                  </span>
                  <h3
                    className={`mt-0.5 text-sm font-semibold leading-snug ${
                      active
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pickTitle(d, lang)}
                  </h3>
                </div>
                <ProgressRing pct={d.progress_pct} size={38} stroke={3} />
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className={active ? 'font-bold text-sky-700 dark:text-sky-300' : ''}>
                  {d.controls_count} ضابط
                </span>
                {depth === 3 && (
                  <>
                    <span>·</span>
                    <span>{d.subdomains_count} نطاق فرعي</span>
                  </>
                )}
              </div>
              {active && (
                <div className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-sky-500 dark:bg-sky-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Filter bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="ابحث عن ضابط بالاسم أو الرمز..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 pe-10 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-200"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-10 min-w-[140px] cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-200"
        >
          <option value="">الأولوية: الكل</option>
          <option value="high">عالية</option>
          <option value="medium">متوسطة</option>
          <option value="low">منخفضة</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 min-w-[150px] cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-200"
        >
          <option value="">الامتثال: الكل</option>
          <option value="compliant">{STATUS_LABELS_AR.compliant}</option>
          <option value="partial">{STATUS_LABELS_AR.partial}</option>
          <option value="not_compliant">{STATUS_LABELS_AR.not_compliant}</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            <X className="h-3.5 w-3.5" /> مسح الفلاتر
          </button>
        )}
      </div>

      {/* 4. Active-domain panel */}
      <ActiveDomainPanel
        domain={activeDomain}
        depth={depth}
        search={search}
        statusFilter={statusFilter}
        priorityFilter={priorityFilter}
        hasMatch={hasMatch}
        clearFilters={clearFilters}
        framework={framework}
        onControlChange={onControlChange}
        onRefresh={onRefresh}
        selectable={selectable}
        selectedIds={selectedIds}
        onSelectToggle={onSelectToggle}
        onOpenEvidence={onOpenEvidence}
      />
    </div>
  );
}

function ActiveDomainPanel({
  domain,
  depth,
  search,
  statusFilter,
  priorityFilter,
  hasMatch,
  clearFilters,
  framework,
  onControlChange,
  onRefresh,
  selectable,
  selectedIds,
  onSelectToggle,
  onOpenEvidence,
}) {
  const { lang } = useUI();
  const [open, setOpen] = useState(true);
  if (!domain) return null;

  const headerStats = domain._stats || null; // optional pre-aggregated counts
  // True when the framework's controls live in ComplianceControl (CC) and
  // are served by /api/ecc-controls/ — drives endpoint selection and field
  // naming (`priority` vs `priority_label`) in the row components.
  const useCC = usesComplianceControlAPI(framework);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 text-start transition hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800/40 dark:hover:bg-slate-800/60"
      >
        <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
          {domain.code ? `النطاق ${domain.code}` : 'النطاق'}
        </span>
        <span className="text-sm font-bold text-slate-900 dark:text-white">
          {pickTitle(domain, lang)}
        </span>
        <div className="flex-1" />
        {headerStats && (
          <div className="flex items-center gap-3 text-[11px]">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {headerStats.compliant} ممتثل
            </span>
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {headerStats.partial} جزئي
            </span>
            <span className="font-semibold text-red-700 dark:text-red-400">
              {headerStats.non_compliant} غير ممتثل
            </span>
          </div>
        )}
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div>
          {!hasMatch ? (
            <div className="py-12 text-center">
              <Search className="mx-auto mb-2 h-8 w-8 text-slate-400 dark:text-slate-600" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                لا توجد ضوابط تطابق المعايير
              </p>
              {(search || statusFilter || priorityFilter) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-2 text-xs font-bold text-sky-700 hover:underline dark:text-sky-400"
                >
                  مسح كل الفلاتر
                </button>
              )}
            </div>
          ) : depth === 3 ? (
            (domain.subdomains || []).map((sub) => (
              <SubdomainSection
                key={sub.id ?? sub.code}
                subdomain={{
                  code: sub.code || '',
                  name_ar: sub.title_ar,
                  name_en: sub.title_en,
                }}
                controls={sub.controls || []}
                searchTerm={search}
                statusFilter={statusFilter}
                priorityFilter={priorityFilter}
                onControlChange={onControlChange}
                onRefresh={onRefresh}
                useCC={useCC}
                selectable={selectable}
                selectedIds={selectedIds}
                onSelectToggle={onSelectToggle}
                onOpenEvidence={onOpenEvidence}
              />
            ))
          ) : (
            // depth=2: render controls directly under the domain header.
            <table className="w-full text-sm">
              <tbody>
                {(domain.controls || []).map((ctrl) => (
                  <FilteredControlRow
                    key={ctrl.id}
                    ctrl={ctrl}
                    search={search}
                    statusFilter={statusFilter}
                    priorityFilter={priorityFilter}
                    onControlChange={onControlChange}
                    onRefresh={onRefresh}
                    useCC={useCC}
                    selectable={selectable}
                    selectedIds={selectedIds}
                    onSelectToggle={onSelectToggle}
                    onOpenEvidence={onOpenEvidence}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

// Inline filter so the depth=2 path can still honour the toolbar filters
// without going through SubdomainSection.
function FilteredControlRow({ ctrl, search, statusFilter, priorityFilter, useCC, ...rest }) {
  if (!matchesFilters(ctrl, search, statusFilter, priorityFilter)) return null;
  return (
    <ControlRow
      ctrl={ctrl}
      useCC={useCC}
      selected={rest.selectedIds?.has(ctrl.id) || false}
      {...rest}
    />
  );
}

// Re-export resolveStatus for the adapter (KPI computation lives in the adapter).
export { resolveStatus };
