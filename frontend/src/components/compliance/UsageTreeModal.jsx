/**
 * UsageTreeModal — shows where an Evidence is used.
 *
 * Loads GET /api/compliance-evidence/{id}/usage/ and renders a
 * grouped tree: Framework → Control. Each control has a button that
 * opens the framework page in a new tab. Primary links get a badge.
 *
 * Note: this endpoint only returns ComplianceControl rows by design —
 * no SecurityControl-backed frameworks (ISO, ECC) ever appear here.
 */
import { useEffect, useMemo, useState } from 'react';
import { X, ExternalLink, FolderTree } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import AsyncState, { SkeletonRows } from './AsyncState';

export default function UsageTreeModal({ evidenceId, evidenceName, open, onClose }) {
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = () => {
    if (!evidenceId) return;
    setLoading(true);
    setError(null);
    complianceAPI
      .getEvidenceUsage(evidenceId)
      .then(setUsage)
      .catch((e) => setError(e?.response?.data?.detail || 'فشل تحميل بيانات الاستخدام'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) load();
  }, [open, evidenceId]); // eslint-disable-line

  // Group controls under their framework. Preserve API ordering.
  const tree = useMemo(() => {
    if (!usage?.controls) return [];
    const byFw = new Map();
    for (const ctrl of usage.controls) {
      const key = ctrl.framework_id;
      if (!byFw.has(key)) {
        byFw.set(key, {
          framework_id: ctrl.framework_id,
          framework_name: ctrl.framework_name,
          framework_type: ctrl.framework_type,
          controls: [],
        });
      }
      byFw.get(key).controls.push(ctrl);
    }
    return [...byFw.values()];
  }, [usage]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/60 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <header className="flex items-start justify-between gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FolderTree className="h-4 w-4" />
              استخدام الدليل
            </h3>
            <p className="mt-0.5 truncate text-xs text-slate-500">{evidenceName}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="max-h-[60vh] overflow-y-auto p-5">
          <AsyncState
            loading={loading}
            error={error}
            empty={!loading && !error && !usage?.controls?.length}
            onRetry={load}
            loadingComponent={<SkeletonRows count={4} />}
            emptyComponent={
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center dark:border-slate-700/60 dark:bg-slate-800/30">
                <p className="text-sm text-slate-500">هذا الدليل غير مرتبط بأي ضابط بعد</p>
              </div>
            }
          >
            {usage && (
              <div className="mb-3 text-xs text-slate-500">
                مرتبط بـ{' '}
                <strong className="text-slate-700 dark:text-slate-300">
                  {usage.controls_count}
                </strong>{' '}
                ضوابط عبر{' '}
                <strong className="text-slate-700 dark:text-slate-300">
                  {usage.frameworks_count}
                </strong>{' '}
                أُطر
              </div>
            )}
            <ul className="space-y-3">
              {tree.map((fw) => (
                <li
                  key={fw.framework_id}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 dark:border-slate-700/60 dark:bg-slate-800/30"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                      {fw.framework_type}
                    </span>
                    <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {fw.framework_name}
                    </span>
                  </div>
                  <ul className="space-y-1.5 ps-2">
                    {fw.controls.map((c) => (
                      <li
                        key={c.control_id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700/60 dark:bg-slate-900/60"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
                              {c.control_code}
                            </span>
                            {c.is_primary && (
                              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                أساسي
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            {c.control_name_ar || c.control_name_en}
                          </p>
                        </div>
                        <a
                          href={`/compliance/frameworks?fw=${c.framework_id}&ctrl=${c.control_id}`}
                          target="_blank"
                          rel="noreferrer"
                          title="اذهب للضابط"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-sky-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-sky-300"
                        >
                          <ExternalLink className="h-3 w-3" />
                          فتح
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </AsyncState>
        </div>
      </div>
    </div>
  );
}
