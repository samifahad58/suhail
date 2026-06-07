/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useMemo } from 'react';
import { useUI } from '../context/useUI';
import { controlLibraryAPI } from '../services/api';
import UploadModal from './compliance/UploadModal';
import ControlsTable from './compliance/ControlsTable';

// ─── Inline icons (no extra deps) ────────────────────────────────────────────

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

const SearchIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-4 w-4 text-slate-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 21l-4.35-4.35M16.65 16.65A7.5 7.5 0 1116.65 2a7.5 7.5 0 010 14.65z"
    />
  </svg>
);

const TrashIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-3.5 w-3.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"
    />
  </svg>
);

const FileIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-16 w-16 text-slate-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  </svg>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CompliancePage() {
  const { t } = useUI();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeDocId, setActiveDocId] = useState(null);
  const [entries, setEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [domainFilter, setDomain] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Load document list
  useEffect(() => {
    (async () => {
      try {
        const docs = await controlLibraryAPI.getDocuments();
        setDocuments(docs);
        if (docs.length > 0) setActiveDocId(docs[0].id);
      } catch {
        setLoadError(t('controlsLibrary.errorLoad'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Load entries when active doc changes
  useEffect(() => {
    if (!activeDocId) {
      setEntries([]);
      return;
    }
    setEntriesLoading(true);
    setEntries([]);
    controlLibraryAPI
      .getEntries(activeDocId)
      .then((data) => setEntries(data))
      .catch(() => setEntries([]))
      .finally(() => setEntriesLoading(false));
  }, [activeDocId]);

  const handleUploaded = (doc) => {
    setDocuments((prev) => [doc, ...prev]);
    setActiveDocId(doc.id);
    setSearch('');
    setDomain('');
  };

  const handleDelete = async (docId) => {
    if (!window.confirm(t('controlsLibrary.deleteConfirm'))) return;
    try {
      await controlLibraryAPI.deleteDocument(docId);
      setDocuments((prev) => {
        const next = prev.filter((d) => d.id !== docId);
        if (activeDocId === docId) {
          setActiveDocId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
    } catch {
      alert(t('controlsLibrary.errorDelete'));
    }
  };

  const filtered = useMemo(() => {
    let rows = entries;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.control_id || '').toLowerCase().includes(q) ||
          (r.title || '').toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          (r.domain || '').toLowerCase().includes(q)
      );
    }
    if (domainFilter) {
      rows = rows.filter((r) => (r.domain || '').toLowerCase() === domainFilter.toLowerCase());
    }
    return rows;
  }, [entries, search, domainFilter]);

  const domains = useMemo(() => {
    const s = new Set(entries.map((r) => r.domain).filter(Boolean));
    return Array.from(s).sort();
  }, [entries]);

  const extraKeys = useMemo(() => {
    if (!filtered.length) return [];
    return Object.keys(filtered[0].extra_fields || {}).slice(0, 3);
  }, [filtered]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <svg className="h-8 w-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('controlsLibrary.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('controlsLibrary.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm
            font-medium text-white shadow hover:bg-blue-700 active:scale-95 transition"
        >
          <UploadIcon />
          {t('controlsLibrary.uploadBtn')}
        </button>
      </div>

      {loadError && (
        <p
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600
          dark:bg-red-900/30 dark:text-red-400"
        >
          {loadError}
        </p>
      )}

      {/* Empty state */}
      {documents.length === 0 && !loading && (
        <div
          className="flex flex-col items-center justify-center rounded-2xl border-2
          border-dashed border-slate-300 bg-white py-20 text-center
          dark:border-slate-700 dark:bg-slate-800/50"
        >
          <FileIcon />
          <h3 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">
            {t('controlsLibrary.emptyTitle')}
          </h3>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {t('controlsLibrary.emptyBody')}
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-6 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5
              text-sm font-medium text-white hover:bg-blue-700"
          >
            <UploadIcon />
            {t('controlsLibrary.emptyBtn')}
          </button>
        </div>
      )}

      {/* Documents + content */}
      {documents.length > 0 && (
        <div
          className="rounded-2xl border border-slate-200 bg-white shadow-sm
          dark:border-slate-700 dark:bg-slate-800"
        >
          {/* Document tabs */}
          <div
            className="flex flex-wrap gap-1 overflow-x-auto border-b border-slate-200
            px-4 pt-3 dark:border-slate-700"
          >
            {documents.map((doc) => (
              <div
                key={doc.id}
                className={`group mb-[-1px] flex items-center gap-1.5 rounded-t-lg border px-3 py-2
                  text-sm font-medium transition cursor-pointer select-none
                  ${
                    activeDocId === doc.id
                      ? 'border-b-white bg-white text-blue-600 border-slate-200 dark:border-b-slate-800 dark:bg-slate-800 dark:text-blue-400 dark:border-slate-700'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                onClick={() => {
                  setActiveDocId(doc.id);
                  setSearch('');
                  setDomain('');
                }}
              >
                <span className="max-w-[180px] truncate">{doc.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs
                  ${
                    activeDocId === doc.id
                      ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                  }`}
                >
                  {doc.total_controls}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(doc.id);
                  }}
                  title={t('controlsLibrary.deleteConfirm')}
                  className="ms-1 rounded p-0.5 text-slate-400 opacity-0 transition
                    hover:bg-red-100 hover:text-red-500 group-hover:opacity-100
                    dark:hover:bg-red-900/30 dark:hover:text-red-400"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>

          {/* Search + filter bar */}
          <div
            className="flex flex-wrap items-center gap-3 border-b border-slate-200
            px-4 py-3 dark:border-slate-700"
          >
            <div className="relative flex-1 min-w-[200px]">
              <span className="absolute inset-y-0 start-3 flex items-center pointer-events-none">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('controlsLibrary.searchPh')}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 ps-9 pe-3 text-sm
                  text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none
                  focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700
                  dark:text-white dark:placeholder-slate-400"
              />
            </div>

            {domains.length > 0 && (
              <select
                value={domainFilter}
                onChange={(e) => setDomain(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
                  text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1
                  focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
              >
                <option value="">{t('controlsLibrary.filterDomain')}</option>
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            <span className="text-xs text-slate-400 dark:text-slate-500">
              {filtered.length} {t('controlsLibrary.controls')}
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <ControlsTable
              entriesLoading={entriesLoading}
              filtered={filtered}
              extraKeys={extraKeys}
              t={t}
            />
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showModal && (
        <UploadModal t={t} onClose={() => setShowModal(false)} onUploaded={handleUploaded} />
      )}
    </div>
  );
}
