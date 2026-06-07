import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Loader2, RefreshCw, Download, Link2 } from 'lucide-react';
import { complianceAPI } from '../services/api';
import { useUI } from '../context/useUI';

import EvidenceSidePanel from '../components/compliance/EvidenceSidePanel';
import EvidencePicker from '../components/compliance/EvidencePicker';
import FrameworkDomainView from '../components/compliance/FrameworkDomainView';
import { getFrameworkDomains } from '../lib/framework-adapter';
import {
  getLegCfg,
  getFrameworkShortLabel,
  usesComplianceControlAPI,
} from './nca-compliance/NCAHelpers.jsx';

export default function NCACompliancePage() {
  useUI();
  const [frameworks, setFrameworks] = useState([]);
  const [legislators, setLegislators] = useState([]);
  // Unified shape from the framework adapter: { depth, kpis, domains }
  const [frameworkShape, setFrameworkShape] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [selectedLegislator, setSelectedLegislator] = useState(null);
  // Evidence side-panel + bulk-link state
  const [activeEvidenceControl, setActiveEvidenceControl] = useState(null); // {id, code}
  const [selectedControlIds, setSelectedControlIds] = useState(() => new Set());
  const [bulkPickerOpen, setBulkPickerOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  /* ── Data loading ────────────────────────────────────────────────────────── */

  const loadFrameworks = useCallback(async () => {
    const [legs, fws] = await Promise.all([
      complianceAPI.getLegislators(),
      complianceAPI.getFrameworks({ is_active: true }),
    ]);
    const legList = Array.isArray(legs) ? legs : legs?.results || [];
    const fwList = Array.isArray(fws) ? fws : fws?.results || [];
    setLegislators(legList);
    setFrameworks(fwList);
    return fwList;
  }, []);

  // Unified loader — delegates the per-source logic to the adapter.
  const loadShapeForFramework = useCallback(async (fw) => {
    if (!fw) return null;
    return getFrameworkDomains(fw);
  }, []);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    loadFrameworks()
      .then(async (fwList) => {
        const firstFw = fwList[0] || null;
        if (firstFw) {
          setActiveTab(firstFw.id);
          setFrameworkShape(await loadShapeForFramework(firstFw));
        }
      })
      .catch((err) => {
        console.error('Compliance API error:', err);
        setError(err?.message || 'فشل تحميل بيانات الامتثال');
      })
      .finally(() => setLoading(false));
  }, [loadFrameworks, loadShapeForFramework]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeTab || frameworks.length === 0) return;
    const fw = frameworks.find((f) => f.id === activeTab);
    if (!fw) return;
    setLoading(true);
    setError(null);
    loadShapeForFramework(fw)
      .then(setFrameworkShape)
      .catch((err) => setError(err?.message || 'فشل تحميل الضوابط'))
      .finally(() => setLoading(false));
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Derived state ───────────────────────────────────────────────────────── */

  const activeFramework = useMemo(
    () => frameworks.find((f) => f.id === activeTab) || null,
    [frameworks, activeTab]
  );

  const visibleFrameworks = useMemo(() => {
    if (!selectedLegislator) return frameworks;
    return frameworks.filter((f) => f.legislator === selectedLegislator);
  }, [frameworks, selectedLegislator]);

  useEffect(() => {
    if (visibleFrameworks.length > 0 && !visibleFrameworks.find((f) => f.id === activeTab)) {
      setActiveTab(visibleFrameworks[0].id);
    }
  }, [visibleFrameworks]); // eslint-disable-line react-hooks/exhaustive-deps

  // KPI summary is now derived inside FrameworkDomainView from
  // `shape.kpis`. No parallel computation needed at this layer.

  // Update a control's status/priority in the loaded shape without refetching.
  const handleControlChange = useCallback((controlId, field, newValue) => {
    setFrameworkShape((prev) => {
      if (!prev) return prev;
      const patch = (ctrl) =>
        ctrl.id === controlId
          ? {
              ...ctrl,
              [field]: newValue,
              priority_label: field === 'priority' ? newValue : ctrl.priority_label,
            }
          : ctrl;
      return {
        ...prev,
        domains: prev.domains.map((d) => ({
          ...d,
          controls: d.controls ? d.controls.map(patch) : d.controls,
          subdomains: d.subdomains
            ? d.subdomains.map((sd) => ({
                ...sd,
                controls: sd.controls ? sd.controls.map(patch) : [],
              }))
            : d.subdomains,
        })),
      };
    });
  }, []);

  const toggleControlSelected = useCallback((controlId) => {
    setSelectedControlIds((prev) => {
      const next = new Set(prev);
      next.has(controlId) ? next.delete(controlId) : next.add(controlId);
      return next;
    });
  }, []);

  const clearControlSelection = useCallback(() => {
    setSelectedControlIds(new Set());
  }, []);

  // Returns the underlying Promise so callers can `await` the refetch — used
  // by the row dropdowns as a workaround for the local-patch issue (Phase-5 TODO).
  const refreshActiveFrameworkControls = useCallback(() => {
    if (!activeFramework) return Promise.resolve();
    return loadShapeForFramework(activeFramework)
      .then(setFrameworkShape)
      .catch(() => {});
  }, [activeFramework, loadShapeForFramework]);

  const handleBulkLinkConfirm = useCallback(
    async (evidenceIds) => {
      if (!evidenceIds.length || selectedControlIds.size === 0) {
        setBulkPickerOpen(false);
        return;
      }
      setBulkBusy(true);
      try {
        // Single round-trip — server does bulk_create(ignore_conflicts=True).
        await complianceAPI.bulkLinkEvidence(Array.from(selectedControlIds), evidenceIds);
        setBulkPickerOpen(false);
        clearControlSelection();
        refreshActiveFrameworkControls();
      } catch (e) {
        console.error('Bulk link failed:', e);
      } finally {
        setBulkBusy(false);
      }
    },
    [selectedControlIds, clearControlSelection, refreshActiveFrameworkControls]
  );

  // Export: flatten all controls from the unified shape — works for any
  // framework family (CC / SC-ISO / mock) without special-casing.
  const handleExportExcel = useCallback(async () => {
    try {
      // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
      const { utils, writeFile } = await import('xlsx');
      const allControls = (frameworkShape?.domains || []).flatMap((d) =>
        d.controls ? d.controls : (d.subdomains || []).flatMap((sd) => sd.controls)
      );
      const data = allControls.map((c) => ({
        'كود الضابط': c.control_code || c.code || '',
        'اسم الضابط': c.name_ar || c.name_en || c.title || '',
        الإطار: activeFramework?.name || '',
        الحالة: c.compliance_status || c.implementation_status || '',
        الأولوية: c.priority || c.priority_label || '',
        الوصف: c.description_ar || c.description_en || c.description || '',
      }));
      const ws = utils.json_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Controls');
      ws['!cols'] = [{ wch: 15 }, { wch: 40 }, { wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 50 }];
      writeFile(
        wb,
        `controls-${activeFramework?.name || 'all'}-${new Date().toISOString().split('T')[0]}.xlsx`
      );
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, [frameworkShape, activeFramework]);

  /* ── RENDER ──────────────────────────────────────────────────────────────── */

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Page header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            الامتثال والمعايير
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            تتبع الامتثال عبر أطر العمل الأمنية المعتمدة
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            title="تصدير Excel"
            className="shrink-0 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-500/15 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
            aria-label="تصدير Excel"
          >
            <Download className="h-4 w-4" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            title="تحديث البيانات"
            className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-sky-400/60 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-sky-500/40 dark:hover:text-sky-400"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && !loading ? (
        <Glass className="p-8 text-center">
          <p className="text-red-400 font-semibold text-sm">فشل تحميل البيانات</p>
          <p className="mt-1 text-xs text-red-500/70 font-mono">{error}</p>
          <button
            type="button"
            onClick={loadData}
            className="mt-4 rounded-xl bg-red-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            إعادة المحاولة
          </button>
        </Glass>
      ) : (
        <>
          {/* 1. LEGISLATOR TABS — uniform chip, country code is the only identity differentiator */}
          {legislators.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(() => {
                const baseChip =
                  'group relative rounded-2xl border p-4 text-start transition-all duration-200 backdrop-blur-sm';
                const inactiveChip =
                  'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-slate-600 dark:hover:bg-slate-900/80';
                const activeChip =
                  'border-sky-500/50 bg-sky-50 ring-1 ring-sky-500/20 shadow-sm dark:border-sky-500/40 dark:bg-sky-500/10 dark:ring-sky-400/20';
                const inactiveBadge =
                  'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
                const activeBadge =
                  'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300';
                const inactiveTitle = 'text-slate-700 dark:text-slate-300';
                const activeTitle = 'text-sky-900 dark:text-white';

                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedLegislator(null)}
                      className={`${baseChip} ${selectedLegislator === null ? activeChip : inactiveChip}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${selectedLegislator === null ? activeBadge : inactiveBadge}`}
                        >
                          ALL
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold ${selectedLegislator === null ? activeTitle : inactiveTitle}`}
                          >
                            جميع الجهات
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-500">
                            {frameworks.length} أطر عمل
                          </p>
                        </div>
                      </div>
                    </button>

                    {legislators.map((leg) => {
                      const cfg = getLegCfg(leg);
                      const active = selectedLegislator === leg.id;
                      const fwCount = frameworks.filter((f) => f.legislator === leg.id).length;
                      return (
                        <button
                          key={leg.id}
                          type="button"
                          onClick={() => setSelectedLegislator(leg.id)}
                          className={`${baseChip} ${active ? activeChip : inactiveChip}`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${active ? activeBadge : inactiveBadge}`}
                            >
                              {cfg.region}
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-bold truncate ${active ? activeTitle : inactiveTitle}`}
                              >
                                {leg.name}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-500">
                                {fwCount} {fwCount === 1 ? 'إطار' : 'أطر عمل'}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          )}

          {/* 2. FRAMEWORK PILLS */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
            {visibleFrameworks.length === 0 ? (
              <p className="text-sm text-slate-500 py-1">لا توجد أطر عمل</p>
            ) : (
              visibleFrameworks.map((f) => {
                const active = activeTab === f.id;
                const shortLabel = usesComplianceControlAPI(f) ? getFrameworkShortLabel(f) : null;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveTab(f.id)}
                    className={`shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${active ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300' : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'}`}
                  >
                    {f.name}
                    {shortLabel && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-sky-500/25 text-sky-800 dark:text-sky-200' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}
                      >
                        {shortLabel}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* 3. UNIFIED FRAMEWORK VIEW — KPIs + domain cards + filters + accordion */}
          <FrameworkDomainView
            framework={activeFramework}
            shape={frameworkShape}
            loading={loading}
            error={error}
            onRetry={() =>
              activeFramework && loadShapeForFramework(activeFramework).then(setFrameworkShape)
            }
            onControlChange={handleControlChange}
            onRefresh={refreshActiveFrameworkControls}
            selectable={true}
            selectedIds={selectedControlIds}
            onSelectToggle={toggleControlSelected}
            onOpenEvidence={(ctrl) =>
              setActiveEvidenceControl({
                id: ctrl.id,
                code: ctrl.control_code || ctrl.code,
              })
            }
          />
        </>
      )}

      {/* Bulk-link toolbar — appears when at least one control is selected */}
      {selectedControlIds.size > 0 && (
        <div
          dir="rtl"
          className="fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-sky-300 bg-white px-5 py-3 shadow-xl dark:border-sky-500/40 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">
              {selectedControlIds.size}
            </span>
            <span>ضوابط محدّدة</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={clearControlSelection}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              إلغاء التحديد
            </button>
            <button
              type="button"
              onClick={() => setBulkPickerOpen(true)}
              disabled={bulkBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-600 px-4 py-1.5 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-wait disabled:opacity-60"
            >
              {bulkBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              ربط دليل بالمحدّد
            </button>
          </div>
        </div>
      )}

      {/* Evidence side panel — opens when a control's Paperclip is clicked */}
      <EvidenceSidePanel
        open={!!activeEvidenceControl}
        controlId={activeEvidenceControl?.id}
        controlCode={activeEvidenceControl?.code}
        onClose={() => setActiveEvidenceControl(null)}
        onLinksChanged={refreshActiveFrameworkControls}
      />

      {/* Bulk evidence picker */}
      <EvidencePicker
        open={bulkPickerOpen}
        onClose={() => setBulkPickerOpen(false)}
        onConfirm={handleBulkLinkConfirm}
        alreadyLinkedIds={[]}
      />
    </div>
  );
}
