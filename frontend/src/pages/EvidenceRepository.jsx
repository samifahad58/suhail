/**
 * Evidence Repository — /compliance/evidence
 *
 * Replaces the previous stub. Lists every Evidence in the new repository
 * with filters, search, pagination, bulk actions and three modals
 * (upload / usage tree / not strictly a modal: confirmation dialogs).
 *
 * Scope: ComplianceControl-backed evidence only. Filtering by an ISO or
 * ECC framework returns an empty list by design (those controls live in
 * the legacy SecurityControl table).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload,
  Search,
  X,
  RefreshCw,
  Trash2,
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  FolderTree,
  Download,
  AlertCircle,
  Filter,
  Eye,
  Pencil,
} from 'lucide-react';

import { complianceAPI } from '../services/api';
import { useSemanticColor, FRESHNESS_LABELS_AR } from '../lib/design-tokens';
import AsyncState, { SkeletonRows } from '../components/compliance/AsyncState';
import EvidenceUploadModal from '../components/compliance/EvidenceUploadModal';
import UsageTreeModal from '../components/compliance/UsageTreeModal';
import ReviewButton from '../components/compliance/ReviewButton';

// Frameworks that carry ComplianceControl rows (Phase 1 scope).
const SUPPORTED_FW_TYPES = new Set([
  'NCA_ECC',
  'NCA_DCC',
  'NCA_OTCC',
  'NCA_CCC',
  'NCA_CSCC',
  'NCA_TCC',
  'NCA_NCMICC',
  'NCA_OSMACC',
  'NIST_800_53',
  'SAMA_CSF',
]);

const FRESHNESS_VALUES = ['fresh', 'expiring_soon', 'needs_review', 'expired'];
const PAGE_SIZE = 25;

// ── small helpers ────────────────────────────────────────────────────────────

function FreshnessChip({ status, count, active, onClick }) {
  const { interactive, badge } = useSemanticColor('freshness', status);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
        active
          ? `${interactive} ring-2 ring-offset-2 ring-offset-white ring-sky-500/40 dark:ring-offset-slate-900`
          : badge
      }`}
    >
      {FRESHNESS_LABELS_AR[status]}
      {count != null && (
        <span className="rounded-full bg-white/60 px-1.5 py-0 text-[10px] font-bold dark:bg-black/30">
          {count}
        </span>
      )}
    </button>
  );
}

function FreshnessBadge({ status }) {
  const { badge } = useSemanticColor('freshness', status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${badge}`}
    >
      {FRESHNESS_LABELS_AR[status] || status}
    </span>
  );
}

function FileTypeIcon({ fileType }) {
  return <FileText className="h-4 w-4 shrink-0 text-slate-500" title={fileType} />;
}

// ── main page ────────────────────────────────────────────────────────────────

export default function EvidenceRepositoryPage() {
  const [params, setParams] = useSearchParams();

  // Filter state — initialised from URL so bookmarks rehydrate.
  const [freshness, setFreshness] = useState(
    () => new Set((params.get('freshness') || '').split(',').filter(Boolean))
  );
  const [framework, setFramework] = useState(params.get('framework') || '');
  const [uploadedBy, setUploadedBy] = useState(params.get('uploaded_by') || '');
  const [dateFrom, setDateFrom] = useState(params.get('date_from') || '');
  const [dateTo, setDateTo] = useState(params.get('date_to') || '');
  const [hasControls, setHasControls] = useState(params.get('has_controls') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [page, setPage] = useState(parseInt(params.get('page') || '1', 10));
  const [ordering, setOrdering] = useState(params.get('ordering') || '-uploaded_at');

  // Data state
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Selection + UI state
  const [selected, setSelected] = useState(() => new Set());
  const [uploadOpen, setUploadOpen] = useState(false);
  const [usageFor, setUsageFor] = useState(null); // {id, name} | null
  const [confirmDeleteIds, setConfirmDeleteIds] = useState(null);
  const [highlightId, setHighlightId] = useState(null);
  const [frameworks, setFrameworks] = useState([]);

  // ── URL sync ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const next = {};
    if (freshness.size) next.freshness = [...freshness].join(',');
    if (framework) next.framework = framework;
    if (uploadedBy) next.uploaded_by = uploadedBy;
    if (dateFrom) next.date_from = dateFrom;
    if (dateTo) next.date_to = dateTo;
    if (hasControls) next.has_controls = hasControls;
    if (search) next.search = search;
    if (page > 1) next.page = String(page);
    if (ordering !== '-uploaded_at') next.ordering = ordering;
    setParams(next, { replace: true });
  }, [freshness, framework, uploadedBy, dateFrom, dateTo, hasControls, search, page, ordering]); // eslint-disable-line

  // ── Filter setters reset page=1 ────────────────────────────────────────────
  const setF = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  // ── Data fetch (debounced for search) ──────────────────────────────────────
  const searchTimer = useRef(null);
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const apiParams = { page, page_size: PAGE_SIZE, ordering };
      if (freshness.size) apiParams.freshness = [...freshness].join(',');
      if (framework) apiParams.framework = framework;
      if (uploadedBy) apiParams.uploaded_by = uploadedBy;
      if (dateFrom) apiParams.date_from = dateFrom;
      if (dateTo) apiParams.date_to = dateTo;
      if (hasControls) apiParams.has_controls = hasControls;
      if (search) apiParams.search = search;
      const data = await complianceAPI.listEvidence(apiParams);
      setItems(data.results || []);
      setTotal(data.count || 0);
      setTotalPages(data.total_pages || 1);
    } catch (e) {
      setError(e?.response?.data?.detail || e?.message || 'فشل تحميل المستودع');
    } finally {
      setLoading(false);
    }
  }, [page, ordering, freshness, framework, uploadedBy, dateFrom, dateTo, hasControls, search]);

  // Debounce search by 300ms, otherwise refetch immediately on any other filter change.
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(fetchData, 300);
    return () => searchTimer.current && clearTimeout(searchTimer.current);
  }, [fetchData]);

  // Load framework list once for the dropdown.
  useEffect(() => {
    complianceAPI
      .getFrameworks({ is_active: true })
      .then((d) => setFrameworks(Array.isArray(d) ? d : d?.results || []))
      .catch(() => setFrameworks([]));
  }, []);

  // KPI summary — derived from current page; for accurate global counts use a
  // separate endpoint (not implemented in Phase 2 to keep round-trips low).
  const kpi = useMemo(() => {
    const needs = items.filter((e) => e.freshness_status === 'needs_review').length;
    const expired = items.filter((e) => e.freshness_status === 'expired').length;
    return { total, needs, expired };
  }, [items, total]);

  // ── Selection ──────────────────────────────────────────────────────────────
  const toggleSelect = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleSelectAll = () =>
    setSelected((prev) =>
      prev.size === items.length ? new Set() : new Set(items.map((e) => e.id))
    );
  const clearSelection = () => setSelected(new Set());

  // ── Item-level handlers ────────────────────────────────────────────────────
  const handleOptimisticUpdate = (updated) => {
    setItems((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
  };
  const handleReviewError = (e) => setError(e?.response?.data?.detail || 'فشل التأشير');

  const handleDeleteOne = async (id) => {
    try {
      await complianceAPI.deleteEvidence(id);
      // No optimistic — refetch so the count drops authoritatively.
      fetchData();
    } catch (e) {
      setError(e?.response?.data?.detail || 'فشل الحذف');
    }
  };

  // ── Bulk handlers ──────────────────────────────────────────────────────────
  const handleBulkReview = async () => {
    if (!selected.size) return;
    const ids = [...selected];
    const snapshot = items;
    // Optimistic: stamp last_reviewed_at now on every selected row.
    setItems((prev) =>
      prev.map((e) =>
        ids.includes(e.id)
          ? {
              ...e,
              last_reviewed_at: new Date().toISOString(),
              freshness_status:
                e.valid_until && new Date(e.valid_until) < new Date() ? 'expired' : 'fresh',
            }
          : e
      )
    );
    try {
      await Promise.all(ids.map((id) => complianceAPI.reviewEvidence(id).catch(() => null)));
      fetchData(); // re-sync with server truth
    } catch (e) {
      setItems(snapshot); // rollback
      setError(e?.response?.data?.detail || 'فشل تأشير المراجعة الجماعية');
    } finally {
      clearSelection();
    }
  };

  const handleBulkDeleteConfirmed = async () => {
    const ids = confirmDeleteIds || [];
    setConfirmDeleteIds(null);
    if (!ids.length) return;
    try {
      // Sequential — Promise.all without try/catch per item would short-circuit.
      await Promise.all(ids.map((id) => complianceAPI.deleteEvidence(id).catch(() => null)));
      clearSelection();
      fetchData();
    } catch (e) {
      setError(e?.response?.data?.detail || 'فشل الحذف الجماعي');
    }
  };

  // ── Reset / clear ──────────────────────────────────────────────────────────
  const hasActiveFilters =
    freshness.size || framework || uploadedBy || dateFrom || dateTo || hasControls || search;
  const clearFilters = () => {
    setFreshness(new Set());
    setFramework('');
    setUploadedBy('');
    setDateFrom('');
    setDateTo('');
    setHasControls('');
    setSearch('');
    setPage(1);
  };

  // ── Upload completion: highlight the new row for 2s ────────────────────────
  const handleUploaded = (created) => {
    setHighlightId(created?.id);
    fetchData();
    setTimeout(() => setHighlightId(null), 2000);
  };

  // ── render helpers ─────────────────────────────────────────────────────────
  const inputCls =
    'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-200';
  const cardCls =
    'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60';
  const cellCls = 'px-3 py-3 align-middle text-sm';

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            مستودع أدلة الامتثال
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span>
              <strong className="text-slate-900 dark:text-white">{kpi.total}</strong> دليل
            </span>
            <span className="text-slate-400">·</span>
            <span>
              <strong className="text-violet-700 dark:text-violet-300">{kpi.needs}</strong> تحتاج
              مراجعة
            </span>
            <span className="text-slate-400">·</span>
            <span>
              <strong className="text-red-700 dark:text-red-300">{kpi.expired}</strong> منتهي
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchData}
            title="تحديث"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-sky-400/60 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:text-sky-400"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-600 bg-sky-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-700"
          >
            <Upload className="h-4 w-4" />
            رفع دليل
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className={`${cardCls} space-y-3 p-4`}>
        {/* Freshness chips */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500">الحداثة:</span>
          {FRESHNESS_VALUES.map((v) => (
            <FreshnessChip
              key={v}
              status={v}
              active={freshness.has(v)}
              onClick={() =>
                setF(setFreshness)(
                  freshness.has(v)
                    ? new Set([...freshness].filter((x) => x !== v))
                    : new Set([...freshness, v])
                )
              }
            />
          ))}
          {freshness.size > 0 && (
            <button
              type="button"
              onClick={() => setF(setFreshness)(new Set())}
              className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700"
            >
              مسح
            </button>
          )}
        </div>

        {/* Dropdowns + search */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث في اسم الملف أو الوصف..."
              value={search}
              onChange={(e) => setF(setSearch)(e.target.value)}
              className={`${inputCls} w-full pe-10`}
            />
          </div>
          <select
            value={framework}
            onChange={(e) => setF(setFramework)(e.target.value)}
            className={`${inputCls} w-full`}
          >
            <option value="">كل الأطر</option>
            {frameworks.map((f) => (
              <option
                key={f.id}
                value={f.id}
                title={
                  SUPPORTED_FW_TYPES.has(f.framework_type) ? '' : 'خارج النطاق — سيرجع 0 نتيجة'
                }
              >
                {f.name}
                {SUPPORTED_FW_TYPES.has(f.framework_type) ? '' : ' (خارج النطاق)'}
              </option>
            ))}
          </select>
          <select
            value={hasControls}
            onChange={(e) => setF(setHasControls)(e.target.value)}
            className={`${inputCls} w-full`}
          >
            <option value="">كل الأدلة</option>
            <option value="linked">مرتبطة بضوابط</option>
            <option value="orphan">غير مرتبطة (orphan)</option>
          </select>
          <div className="flex gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setF(setDateFrom)(e.target.value)}
              className={`${inputCls} w-full`}
              title="من تاريخ"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setF(setDateTo)(e.target.value)}
              className={`${inputCls} w-full`}
              title="إلى تاريخ"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">{total} نتيجة</span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15"
            >
              <X className="h-3 w-3" /> مسح الفلاتر
            </button>
          </div>
        )}
      </div>

      {/* Error banner (non-blocking) */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="text-xs underline">
            إخفاء
          </button>
        </div>
      )}

      {/* DataTable */}
      <div className={`${cardCls} overflow-hidden`}>
        <AsyncState
          loading={loading}
          error={null}
          empty={!loading && items.length === 0}
          loadingComponent={
            <div className="p-4">
              <SkeletonRows count={5} />
            </div>
          }
          emptyComponent={
            hasActiveFilters ? (
              <div className="p-10 text-center">
                <Search className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  لا توجد أدلة تطابق المعايير
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                >
                  مسح الفلاتر
                </button>
              </div>
            ) : (
              <div className="p-10 text-center">
                <Upload className="mx-auto mb-2 h-10 w-10 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  المستودع فارغ
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  ابدأ برفع أول دليل لإثراء سجل الامتثال.
                </p>
                <button
                  onClick={() => setUploadOpen(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-sky-700"
                >
                  <Upload className="h-3.5 w-3.5" /> رفع دليل
                </button>
              </div>
            )
          }
        >
          <table className="w-full text-right">
            <thead className="sticky top-0 z-10 bg-slate-50 backdrop-blur dark:bg-slate-900/95">
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700/60 dark:text-slate-400">
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selected.size === items.length}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                </th>
                <th className="px-3 py-2.5 text-start">اسم الدليل</th>
                <th className="px-3 py-2.5 text-start">الحداثة</th>
                <th className="px-3 py-2.5 text-start">الاستخدام</th>
                <th className="px-3 py-2.5 text-start">رفع بواسطة</th>
                <th className="px-3 py-2.5 text-start">تاريخ الرفع</th>
                <th className="px-3 py-2.5 text-start">ينتهي في</th>
                <th className="px-3 py-2.5 text-start">آخر مراجعة</th>
                <th className="w-32 px-3 py-2.5 text-start">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((ev) => {
                const isSel = selected.has(ev.id);
                const isHi = highlightId === ev.id;
                return (
                  <tr
                    key={ev.id}
                    className={`border-b border-slate-100 transition dark:border-white/[0.04] ${
                      isHi
                        ? 'animate-pulse bg-sky-50 dark:bg-sky-500/10'
                        : isSel
                          ? 'bg-sky-50/60 dark:bg-sky-500/[0.06]'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="w-10 px-3 py-3 align-middle">
                      <input
                        type="checkbox"
                        checked={isSel}
                        onChange={() => toggleSelect(ev.id)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                    </td>
                    <td className={cellCls}>
                      <div className="flex items-center gap-2">
                        <FileTypeIcon fileType={ev.file_type} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                            {ev.file_name}
                          </p>
                          {ev.description && (
                            <p className="truncate text-xs text-slate-500">{ev.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className={cellCls}>
                      <FreshnessBadge status={ev.freshness_status} />
                    </td>
                    <td className={cellCls}>
                      {ev.usage_count > 0 ? (
                        <button
                          type="button"
                          onClick={() => setUsageFor({ id: ev.id, name: ev.file_name })}
                          className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 transition hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/15"
                        >
                          <FolderTree className="h-3 w-3" />
                          {ev.usage_count} ضابط
                        </button>
                      ) : (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-400">
                          غير مرتبط
                        </span>
                      )}
                    </td>
                    <td className={`${cellCls} text-xs text-slate-600 dark:text-slate-400`}>
                      {ev.uploaded_by_name || '—'}
                    </td>
                    <td className={`${cellCls} text-xs text-slate-600 dark:text-slate-400`}>
                      {ev.uploaded_at?.slice(0, 10) || '—'}
                    </td>
                    <td className={`${cellCls} text-xs text-slate-600 dark:text-slate-400`}>
                      {ev.valid_until || '—'}
                    </td>
                    <td className={`${cellCls} text-xs text-slate-600 dark:text-slate-400`}>
                      {ev.last_reviewed_at ? (
                        ev.last_reviewed_at.slice(0, 10)
                      ) : (
                        <span className="italic text-slate-400">لم تُراجع</span>
                      )}
                    </td>
                    <td className={cellCls}>
                      <div className="flex items-center gap-1">
                        <ReviewButton
                          evidence={ev}
                          onOptimistic={handleOptimisticUpdate}
                          onConfirmed={handleOptimisticUpdate}
                          onError={handleReviewError}
                        />
                        <a
                          href={complianceAPI.downloadEvidenceUrl(ev.id)}
                          title="تنزيل"
                          className="rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-sky-700 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteIds([ev.id])}
                          title="حذف"
                          className="rounded p-1 text-slate-500 transition hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AsyncState>

        {/* Pagination footer */}
        {!loading && total > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-700/60 dark:text-slate-400">
            <span>
              صفحة <strong>{page}</strong> من <strong>{totalPages}</strong> · إجمالي {total}
            </span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700/60 dark:bg-slate-900/60"
              >
                <ChevronRight className="h-3 w-3" /> السابق
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700/60 dark:bg-slate-900/60"
              >
                التالي <ChevronLeft className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk toolbar */}
      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-sky-300 bg-white px-5 py-3 shadow-xl dark:border-sky-500/40 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">
              {selected.size}
            </span>
            <span>محدّد</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={clearSelection}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              إلغاء التحديد
            </button>
            <button
              onClick={handleBulkReview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              تأشير كمراجَع
            </button>
            <button
              onClick={() => setConfirmDeleteIds([...selected])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-bold text-red-700 transition hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              حذف (soft)
            </button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDeleteIds && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setConfirmDeleteIds(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700/60 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-red-100 p-2 dark:bg-red-500/20">
                <Trash2 className="h-5 w-5 text-red-700 dark:text-red-300" />
              </div>
              <div className="flex-1">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">تأكيد الحذف</h4>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  هل تريد حذف <strong>{confirmDeleteIds.length}</strong> دليل؟ الحذف soft — لن تُمسح
                  الملفات من السيرفر، لكن لن تظهر في المستودع أو في صفحات الضوابط.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteIds(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                إلغاء
              </button>
              <button
                onClick={handleBulkDeleteConfirmed}
                className="rounded-lg border border-red-600 bg-red-600 px-4 py-1.5 text-sm font-bold text-white"
              >
                نعم، احذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <EvidenceUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={handleUploaded}
      />
      <UsageTreeModal
        open={!!usageFor}
        evidenceId={usageFor?.id}
        evidenceName={usageFor?.name}
        onClose={() => setUsageFor(null)}
      />
    </div>
  );
}
