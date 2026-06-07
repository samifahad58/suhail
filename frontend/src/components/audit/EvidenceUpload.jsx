import { useState, useRef, useCallback } from 'react';
import {
  Paperclip,
  Trash2,
  Loader2,
  UploadCloud,
  Download,
  FileText,
  FileSpreadsheet,
  Image,
  File,
} from 'lucide-react';
import Button from '../ui/Button';
import { auditAPI, api } from '../../services/api';

// ── Constants ─────────────────────────────────────────────────────────────────
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ACCEPTED_EXTENSIONS = '.pdf,.docx,.xlsx,.xls,.png,.jpg,.jpeg';
const ALLOWED_EXTS = ['pdf', 'docx', 'xlsx', 'xls', 'png', 'jpg', 'jpeg'];

// ── Helpers ───────────────────────────────────────────────────────────────────
function getFileIcon(fileName) {
  const ext = fileName?.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return FileText;
    case 'docx':
      return FileText;
    case 'xlsx':
    case 'xls':
      return FileSpreadsheet;
    case 'png':
    case 'jpg':
    case 'jpeg':
      return Image;
    default:
      return File;
  }
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFile(file) {
  if (file.size > MAX_FILE_SIZE) {
    return `حجم الملف يتجاوز الحد المسموح (20 MB)`;
  }
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!ALLOWED_EXTS.includes(ext)) {
    return `نوع الملف غير مسموح. المسموح: PDF, DOCX, XLSX, PNG, JPG`;
  }
  return null;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function EvidenceUpload({ findingId, evidences = [], onUploaded, onDeleted }) {
  const [file, setFile] = useState(null);
  const [description, setDesc] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [deleting, setDeleting] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  // ── File selection ──
  const selectFile = useCallback((f) => {
    setError(null);
    const msg = validateFile(f);
    if (msg) {
      setError(msg);
      return;
    }
    setFile(f);
  }, []);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) selectFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) selectFile(f);
  };

  // ── Upload ──
  const handleUpload = async () => {
    if (!file) {
      setError('يرجى اختيار ملف');
      return;
    }
    setUploading(true);
    setError(null);
    setUploadPct(0);
    try {
      const fd = new FormData();
      fd.append('finding', findingId);
      fd.append('file', file);
      if (description.trim()) fd.append('description', description.trim());

      // Use raw api instance for upload progress
      const response = await api.post('audits/evidence/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setUploadPct(Math.round((e.loaded * 100) / e.total));
        },
      });
      setFile(null);
      setDesc('');
      setUploadPct(0);
      if (inputRef.current) inputRef.current.value = '';
      onUploaded(response.data);
    } catch (err) {
      const msg = err?.response?.data;
      if (msg && typeof msg === 'object') {
        const firstKey = Object.keys(msg)[0];
        const val = msg[firstKey];
        setError(Array.isArray(val) ? val[0] : String(val));
      } else {
        setError(typeof msg === 'string' ? msg : 'فشل رفع الملف');
      }
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  // ── Delete ──
  const handleDelete = async (id) => {
    setDeleting(id);
    try {
      await auditAPI.deleteEvidence(id);
      onDeleted(id);
    } catch {
      // silently ignore
    } finally {
      setDeleting(null);
    }
  };

  // ── Download ──
  const handleDownload = async (evidence) => {
    setDownloading(evidence.id);
    try {
      const response = await api.get(`audits/evidence/${evidence.id}/download/`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', evidence.file_name || 'evidence');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      // silently ignore
    } finally {
      setDownloading(null);
    }
  };

  // ── Render ──
  return (
    <div className="space-y-4">
      {/* Evidence list */}
      {evidences.length > 0 && (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          {evidences.map((ev) => {
            const IconComp = getFileIcon(ev.file_name);
            return (
              <li
                key={ev.id}
                className="flex items-start gap-3 px-4 py-3 bg-white dark:bg-slate-900"
              >
                <IconComp className="h-5 w-5 shrink-0 text-slate-400 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {ev.file_name || '—'}
                  </p>
                  {ev.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {ev.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400">
                    {ev.file_size > 0 && <span>{formatFileSize(ev.file_size)}</span>}
                    {ev.upload_date && <span>{formatDate(ev.upload_date)}</span>}
                    {ev.uploaded_by_name && <span>{ev.uploaded_by_name}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {/* Download */}
                  <button
                    type="button"
                    onClick={() => handleDownload(ev)}
                    disabled={downloading === ev.id}
                    aria-label={`تحميل ${ev.file_name || 'الدليل'}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20 transition"
                  >
                    {downloading === ev.id ? (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.id)}
                    disabled={deleting === ev.id}
                    aria-label={`حذف ${ev.file_name || 'الدليل'}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 transition"
                  >
                    {deleting === ev.id ? (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Upload area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-4 space-y-3 transition ${
          dragOver
            ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
            : 'border-slate-300 dark:border-slate-600'
        }`}
      >
        {/* Drop zone / file picker */}
        <label className="cursor-pointer block">
          <div
            className={`flex flex-col items-center justify-center gap-2 rounded-lg py-4 text-sm transition ${
              file
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <UploadCloud className={`h-7 w-7 ${file ? 'text-green-500' : 'text-slate-400'}`} />
            {file ? (
              <span className="font-medium text-green-700 dark:text-green-300 truncate max-w-xs px-2">
                {file.name} ({formatFileSize(file.size)})
              </span>
            ) : (
              <>
                <span className="text-slate-600 dark:text-slate-300">
                  اسحب الملف هنا أو انقر للاختيار
                </span>
                <span className="text-xs text-slate-400">
                  PDF, DOCX, XLSX, PNG, JPG — حتى 20 MB
                </span>
              </>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            className="sr-only"
            onChange={handleFileChange}
          />
        </label>

        {/* Description */}
        <input
          type="text"
          value={description}
          onChange={(e) => setDesc(e.target.value)}
          aria-label="وصف الملف (اختياري)"
          placeholder="وصف الملف (اختياري)"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* Progress bar */}
        {uploading && uploadPct > 0 && (
          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all duration-200"
              style={{ width: `${uploadPct}%` }}
            />
          </div>
        )}

        {/* Error */}
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

        {/* Submit */}
        <div className="flex justify-end">
          <Button variant="primary" onClick={handleUpload} disabled={uploading || !file}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin me-2" />
                جاري الرفع ({uploadPct}%)
              </>
            ) : (
              <>
                <Paperclip className="h-4 w-4 me-2" />
                رفع الملف
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
