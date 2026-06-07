import { useState, useRef } from 'react';
import { controlLibraryAPI } from '../../services/api';

const UploadIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-4 w-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V4m0 0l-3 3m3-3l3 3"
    />
  </svg>
);

export default function UploadModal({ onClose, onUploaded, t }) {
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('name', name || file.name.replace(/\.[^.]+$/, ''));
      fd.append('file', file);
      const doc = await controlLibraryAPI.upload(fd);
      onUploaded(doc);
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || t('controlsLibrary.errorUpload');
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl dark:bg-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('controlsLibrary.modalTitle')}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {/* Framework name */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('controlsLibrary.frameworkName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('controlsLibrary.frameworkNamePh')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
                text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1
                focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white
                dark:placeholder-slate-400"
            />
          </div>

          {/* File picker */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('controlsLibrary.chooseFile')} <span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2
                border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition
                hover:border-blue-400 hover:bg-blue-50 dark:border-slate-600 dark:bg-slate-700/50
                dark:hover:border-blue-500 dark:hover:bg-slate-700"
            >
              <UploadIcon />
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {file ? file.name : t('controlsLibrary.chooseFile')}
              </p>
              <p className="mt-1 text-xs text-slate-400">{t('controlsLibrary.fileHint')}</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files[0] || null)}
            />
          </div>

          {error && (
            <p
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600
              dark:bg-red-900/30 dark:text-red-400"
            >
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium
                text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300
                dark:hover:bg-slate-700"
            >
              {t('controlsLibrary.cancel')}
            </button>
            <button
              type="submit"
              disabled={!file || uploading}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm
                font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed
                disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  {t('controlsLibrary.uploading')}
                </>
              ) : (
                <>
                  <UploadIcon />
                  {t('controlsLibrary.upload')}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
