/**
 * EvidenceSidePanel — slides in from the right when the user clicks the
 * Paperclip badge on a control row. Shows linked evidence, lets the user
 * upload new evidence, link existing evidence from the repo, or unlink.
 */
import { useEffect, useRef, useState } from 'react';
import { X, FileText, Upload, Link2, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { useSemanticColor, FRESHNESS_LABELS_AR } from '../../lib/design-tokens';
import EvidencePicker from './EvidencePicker';
import AsyncState, { SkeletonRows } from './AsyncState';

function FreshnessBadge({ status }) {
  const { badge } = useSemanticColor('freshness', status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge}`}
    >
      {FRESHNESS_LABELS_AR[status] || status}
    </span>
  );
}

export default function EvidenceSidePanel({
  controlId,
  controlCode,
  open,
  onClose,
  onLinksChanged,
}) {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmingUnlinkId, setConfirmingUnlinkId] = useState(null);
  const fileInputRef = useRef(null);

  const refresh = () => {
    if (!controlId) return;
    setLoading(true);
    setError(null);
    return complianceAPI
      .listControlEvidence(controlId)
      .then((data) => setLinks(Array.isArray(data) ? data : []))
      .catch((e) => setError(e?.response?.data?.detail || e?.message || 'فشل تحميل الأدلة'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) refresh();
  }, [open, controlId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Optimistic helpers: capture a snapshot, apply local mutation, call API,
  // rollback on failure. The server has its own truth — we re-sync after a
  // small delay to pick up any server-side normalisation (timestamps, IDs).
  const handlePickerConfirm = async (evidenceIds, evidenceObjects = []) => {
    setPickerOpen(false);
    if (!evidenceIds.length) return;
    const snapshot = links;
    // Optimistic: prepend a synthetic link row for each picked evidence.
    // Temp IDs are negative so they cannot collide with server IDs.
    const optimistic = evidenceObjects.map((ev, idx) => ({
      id: -(Date.now() + idx),
      control: controlId,
      evidence: ev,
      linked_at: new Date().toISOString(),
      linked_by_name: 'أنت',
      is_primary: false,
      notes: '',
      _optimistic: true,
    }));
    setLinks([...optimistic, ...links]);
    setError(null);
    try {
      await complianceAPI.linkEvidenceToControl(controlId, evidenceIds);
      // Server-side truth — pull real IDs / linked_at timestamps.
      refresh();
      onLinksChanged?.();
    } catch (e) {
      setLinks(snapshot);
      setError(e?.response?.data?.detail || 'فشل ربط الدليل');
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await complianceAPI.uploadEvidenceToControl(controlId, formData);
      refresh();
      onLinksChanged?.();
    } catch (err) {
      setError(err?.response?.data?.detail || 'فشل رفع الملف');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUnlink = async (evidenceId) => {
    const snapshot = links;
    // Optimistic remove
    setLinks((prev) => prev.filter((l) => l.evidence?.id !== evidenceId));
    setConfirmingUnlinkId(null);
    setError(null);
    try {
      await complianceAPI.unlinkEvidenceFromControl(controlId, evidenceId);
      onLinksChanged?.();
    } catch (e) {
      setLinks(snapshot);
      setError(e?.response?.data?.detail || 'فشل فك الربط، حاول مرة أخرى');
    }
  };

  if (!open) return null;
  const linkedIds = links.map((l) => l.evidence?.id).filter(Boolean);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside
        className="fixed top-0 bottom-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-slate-200 bg-white shadow-2xl dark:border-slate-700/60 dark:bg-slate-900"
        dir="rtl"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-slate-200 bg-white/90 px-5 py-3 backdrop-blur dark:border-slate-700/60 dark:bg-slate-900/90">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">أدلة الضابط</h2>
            <p className="mt-0.5 text-xs font-mono text-slate-500">{controlCode}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/15"
            >
              <Link2 className="h-3.5 w-3.5" />
              ربط دليل موجود
            </button>
            <label
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/15 ${uploading ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              رفع جديد
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {error && !loading && (
          <div className="mx-5 mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-5">
          <AsyncState
            loading={loading}
            // Error banner is rendered above this block separately so the
            // user keeps existing rows visible while a partial failure is
            // surfaced. AsyncState is only responsible for loading + empty.
            error={null}
            empty={!loading && !error && links.length === 0}
            onRetry={refresh}
            loadingComponent={<SkeletonRows count={3} />}
            emptyComponent={
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center dark:border-slate-700/60 dark:bg-slate-800/30">
                <FileText className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  لا توجد أدلة مرتبطة بهذا الضابط
                </p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/15"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  ابدأ بربط دليل
                </button>
              </div>
            }
          >
            <ul className="space-y-2">
              {links.map((link) => {
                const ev = link.evidence;
                if (!ev) return null;
                const isConfirming = confirmingUnlinkId === ev.id;
                return (
                  <li
                    key={link.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700/60 dark:bg-slate-900/60"
                  >
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                            {ev.file_name}
                          </p>
                          {link.is_primary && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                              أساسي
                            </span>
                          )}
                        </div>
                        {ev.description && (
                          <p className="mt-0.5 truncate text-xs text-slate-500">{ev.description}</p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <FreshnessBadge status={ev.freshness_status} />
                          {ev.valid_until && (
                            <span className="text-[11px] text-slate-500">
                              صالح حتى {ev.valid_until}
                            </span>
                          )}
                          {!ev.valid_until && (
                            <span className="text-[11px] text-slate-400">بدون تاريخ انتهاء</span>
                          )}
                        </div>
                      </div>

                      {isConfirming ? (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleUnlink(ev.id)}
                            className="rounded-md border border-red-300 bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
                          >
                            تأكيد
                          </button>
                          <button
                            onClick={() => setConfirmingUnlinkId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          >
                            لا
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmingUnlinkId(ev.id)}
                          title="فك الربط"
                          className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </AsyncState>
        </div>
      </aside>

      <EvidencePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onConfirm={handlePickerConfirm}
        alreadyLinkedIds={linkedIds}
      />
    </>
  );
}
