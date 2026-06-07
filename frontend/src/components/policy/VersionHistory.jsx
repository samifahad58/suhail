import { useState, useEffect, useCallback } from 'react';
import { Clock, CheckCircle2, RotateCcw, GitCompare, Loader2 } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { useUI } from '../../context/useUI';
import { VersionCompare } from './VersionCompare';

export function VersionHistory({ policyId, onRestore }) {
  const { lang } = useUI();
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null); // id of version being restored
  const [confirmRestore, setConfirmRestore] = useState(null); // version to confirm
  const [compareModal, setCompareModal] = useState(null); // { vA, vB }
  const [selectingCompare, setSelectingCompare] = useState(null); // first selected version

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await complianceAPI.getVersions(policyId);
      const list = Array.isArray(data) ? data : data.results || [];
      setVersions(list);
    } catch {
      setVersions([]);
    } finally {
      setLoading(false);
    }
  }, [policyId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRestore = async (version) => {
    setConfirmRestore(null);
    setRestoring(version.id);
    try {
      await complianceAPI.restoreVersion(version.id);
      onRestore?.();
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'فشلت عملية الاستعادة');
    } finally {
      setRestoring(null);
    }
  };

  const handleCompareClick = (version) => {
    if (!selectingCompare) {
      setSelectingCompare(version);
    } else if (selectingCompare.id !== version.id) {
      setCompareModal({ vA: selectingCompare, vB: version });
      setSelectingCompare(null);
    } else {
      setSelectingCompare(null);
    }
  };

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : '—';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
        <Loader2 className="animate-spin h-4 w-4" />
        <span className="text-sm">جاري تحميل الإصدارات…</span>
      </div>
    );
  }

  if (versions.length === 0) {
    return <p className="text-sm text-slate-400 py-4 text-center">لا توجد إصدارات منشورة بعد.</p>;
  }

  return (
    <>
      {selectingCompare && (
        <div className="mb-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 px-4 py-2 text-sm text-blue-700 dark:text-blue-300">
          تم تحديد <strong>v{selectingCompare.version_number}</strong> — اختر إصداراً آخر للمقارنة،
          أو
          <button
            onClick={() => setSelectingCompare(null)}
            className="mr-1 underline hover:no-underline"
          >
            إلغاء
          </button>
        </div>
      )}

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute right-[19px] top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-700" />

        <ul className="space-y-4">
          {versions.map((v) => {
            const isSelectingThis = selectingCompare?.id === v.id;
            return (
              <li key={v.id} className="relative flex gap-4">
                {/* Dot */}
                <div
                  className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                    v.is_current
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-600'
                      : 'border-slate-300 bg-white dark:bg-slate-800 dark:border-slate-600 text-slate-400'
                  }`}
                >
                  {v.is_current ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Clock className="h-5 w-5" />
                  )}
                </div>

                {/* Card */}
                <div
                  className={`flex-1 rounded-xl border p-4 shadow-sm transition-all ${
                    isSelectingThis
                      ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
                        v{v.version_number}
                      </span>
                      {v.is_current && (
                        <span className="inline-flex items-center rounded-full bg-green-100 dark:bg-green-900/40 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:text-green-300">
                          الحالي
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{formatDate(v.published_at)}</span>
                      {v.published_by_name && (
                        <span className="text-xs text-slate-400">— {v.published_by_name}</span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleCompareClick(v)}
                        title={selectingCompare ? 'مقارنة مع هذا الإصدار' : 'اختر للمقارنة'}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          isSelectingThis
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 hover:border-blue-300'
                        }`}
                      >
                        <GitCompare className="h-3.5 w-3.5" />
                        مقارنة
                      </button>

                      {!v.is_current && (
                        <button
                          onClick={() => setConfirmRestore(v)}
                          disabled={restoring === v.id}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-amber-600 hover:border-amber-300 transition-colors disabled:opacity-50"
                        >
                          {restoring === v.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          استعادة
                        </button>
                      )}
                    </div>
                  </div>

                  {v.change_summary && (
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {v.change_summary}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Restore confirmation dialog */}
      {confirmRestore && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
          onClick={() => setConfirmRestore(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
              تأكيد الاستعادة
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              هل تريد استعادة الإصدار <strong>v{confirmRestore.version_number}</strong>؟ ستعود
              السياسة لحالة {'"'}مسودة{'"'} وتحتاج للموافقة مجدداً.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmRestore(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                إلغاء
              </button>
              <button
                onClick={() => handleRestore(confirmRestore)}
                className="px-4 py-2 text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg"
              >
                استعادة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compare modal */}
      {compareModal && (
        <VersionCompare
          versionA={compareModal.vA}
          versionB={compareModal.vB}
          onClose={() => setCompareModal(null)}
        />
      )}
    </>
  );
}
