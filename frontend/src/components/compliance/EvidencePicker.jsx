/**
 * EvidencePicker — modal that lists every Evidence row and lets the
 * user pick one or more to link to a control (or to many controls in
 * the bulk-link flow).
 */
import { useEffect, useMemo, useState } from 'react';
import { X, Search, FileText, Upload } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { useSemanticColor, FRESHNESS_LABELS_AR } from '../../lib/design-tokens';
import AsyncState, { SkeletonRows } from './AsyncState';

function FreshnessChip({ status }) {
  const { badge } = useSemanticColor('freshness', status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge}`}
    >
      {FRESHNESS_LABELS_AR[status] || status}
    </span>
  );
}

export default function EvidencePicker({ open, onClose, onConfirm, alreadyLinkedIds = [] }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [error, setError] = useState(null);

  const loadItems = () => {
    setLoading(true);
    setError(null);
    complianceAPI
      .listEvidence()
      .then((data) => setItems(Array.isArray(data) ? data : data?.results || []))
      .catch((e) => setError(e?.response?.data?.detail || e?.message || 'فشل تحميل قائمة الأدلة'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open) return;
    setSelected(new Set());
    loadItems();
  }, [open]);

  const linkedSet = useMemo(() => new Set(alreadyLinkedIds), [alreadyLinkedIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (e) => e.file_name?.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q)
    );
  }, [items, query]);

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/60 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">ربط دليل موجود</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700/60">
          <div className="relative">
            <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الوصف..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 pe-10 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-3">
          <AsyncState
            loading={loading}
            error={error}
            empty={!loading && !error && filtered.length === 0}
            onRetry={loadItems}
            loadingComponent={<SkeletonRows count={4} className="p-1" />}
            emptyComponent={
              items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center dark:border-slate-700/60 dark:bg-slate-800/30">
                  <Upload className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    المستودع فارغ
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    ارفع دليلاً أولاً من نافذة الضابط ("رفع جديد").
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center dark:border-slate-700/60 dark:bg-slate-800/30">
                  <Search className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    لا توجد نتائج لـ &ldquo;{query}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    مسح البحث
                  </button>
                </div>
              )
            }
          >
            <ul className="space-y-1.5">
              {filtered.map((ev) => {
                const isLinked = linkedSet.has(ev.id);
                const isSelected = selected.has(ev.id);
                return (
                  <li
                    key={ev.id}
                    className={`flex items-center gap-3 rounded-lg border p-3 transition ${
                      isLinked
                        ? 'border-slate-100 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-800/30'
                        : isSelected
                          ? 'border-sky-300 bg-sky-50 dark:border-sky-500/40 dark:bg-sky-500/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isLinked}
                      onChange={() => toggle(ev.id)}
                      className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {ev.file_name}
                      </p>
                      {ev.description && (
                        <p className="truncate text-xs text-slate-500">{ev.description}</p>
                      )}
                    </div>
                    <FreshnessChip status={ev.freshness_status} />
                    {isLinked && (
                      <span className="text-[11px] font-semibold text-slate-500">مرتبط</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </AsyncState>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <span className="text-xs text-slate-500">
            {selected.size > 0 ? `${selected.size} مُحدّد` : 'لم يتم تحديد شيء'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              إلغاء
            </button>
            <button
              onClick={() => {
                const ids = Array.from(selected);
                const objs = items.filter((e) => selected.has(e.id));
                onConfirm(ids, objs);
              }}
              disabled={selected.size === 0}
              className="rounded-lg border border-sky-600 bg-sky-600 px-4 py-1.5 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              ربط ({selected.size})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
