/**
 * EvidenceUploadModal — uploads a new Evidence to the repo (orphan-allowed).
 *
 * Backed by POST /api/compliance-evidence/ (multipart). Fields:
 *   - file (required, drag-drop or click)
 *   - file_name (auto-filled, editable)
 *   - description (optional)
 *   - valid_until (optional date)
 *
 * No control linking here — that's a separate flow via EvidencePicker.
 * Colors come from design-tokens. Component is shell-only (no business logic).
 */
import { useEffect, useRef, useState } from 'react';
import { X, Upload, FileText, Loader2, AlertCircle } from 'lucide-react';
import { complianceAPI } from '../../services/api';

export default function EvidenceUploadModal({ open, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [description, setDescription] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setFileName('');
      setDescription('');
      setValidUntil('');
      setError(null);
      setUploading(false);
      setDragOver(false);
    }
  }, [open]);

  const pickFile = (f) => {
    if (!f) return;
    setFile(f);
    if (!fileName) setFileName(f.name);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!file) {
      setError('اختر ملفاً للرفع');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (fileName && fileName !== file.name) fd.append('file_name', fileName);
      if (description) fd.append('description', description);
      if (validUntil) fd.append('valid_until', validUntil);
      const created = (await complianceAPI.uploadEvidence)
        ? await complianceAPI.uploadEvidence(fd)
        : await (
            await fetch('/api/compliance-evidence/', {
              method: 'POST',
              body: fd,
              credentials: 'include',
            })
          ).json();
      onUploaded?.(created);
      onClose?.();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'فشل رفع الملف');
    } finally {
      setUploading(false);
    }
  };

  if (!open) return null;
  const inputCls =
    'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-700/60 dark:bg-slate-800 dark:text-slate-200';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/60 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        dir="rtl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">رفع دليل جديد</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {/* Drop zone */}
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
              dragOver
                ? 'border-sky-400 bg-sky-50 dark:border-sky-500/40 dark:bg-sky-500/10'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400 dark:border-slate-700/60 dark:bg-slate-800/40 dark:hover:border-slate-600'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            {file ? (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <FileText className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                <span className="font-semibold">{file.name}</span>
                <span className="text-xs text-slate-500">({(file.size / 1024).toFixed(1)} KB)</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
                <Upload className="h-7 w-7" />
                <p className="text-sm">اسحب الملف هنا أو اضغط للاختيار</p>
                <p className="text-xs">PDF, DOC, XLS, PNG, ZIP — حتى 20MB</p>
              </div>
            )}
          </div>

          <div>
            <label className="block pb-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              اسم الملف
            </label>
            <input
              className={inputCls}
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="auto"
            />
          </div>

          <div>
            <label className="block pb-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              الوصف (اختياري)
            </label>
            <textarea
              className={`${inputCls} h-20 resize-none py-2`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ما هو هذا الدليل؟"
            />
          </div>

          <div>
            <label className="block pb-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              صالح حتى (اختياري)
            </label>
            <input
              className={inputCls}
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!file || uploading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-600 px-4 py-1.5 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {uploading ? 'جاري الرفع...' : 'رفع'}
          </button>
        </div>
      </form>
    </div>
  );
}
