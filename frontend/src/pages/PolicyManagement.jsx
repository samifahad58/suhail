/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageCard } from '../components/ui';
import {
  Plus,
  Trash2,
  Download,
  X,
  FileUp,
  Eye,
  Loader2,
  AlertCircle,
  Shield,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { complianceAPI } from '../services/api';
import { useUI } from '../context/useUI';
import { TableInCardSkeleton } from '../components/common/PageSkeletons';

// ── Status configuration ──────────────────────────────────────────────────────
const STATUS_CFG = {
  draft: {
    labelKey: 'policies.statusLabels.draft',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:border-slate-600',
  },
  review: {
    labelKey: 'policies.statusLabels.review',
    cls: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700/40',
  },
  approved: {
    labelKey: 'policies.statusLabels.approved',
    cls: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700/40',
  },
  published: {
    labelKey: 'policies.statusLabels.published',
    cls: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-700/40',
  },
  archived: {
    labelKey: 'policies.statusLabels.archived',
    cls: 'bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700',
  },
  deprecated: {
    labelKey: 'policies.statusLabels.deprecated',
    cls: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700/40',
  },
  expired: {
    labelKey: 'policies.statusLabels.expired',
    cls: 'bg-red-200 text-red-800 border-red-300 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700/60',
  },
};

const STATUS_KEYS = Object.keys(STATUS_CFG);

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const { t } = useUI();
  const cfg = STATUS_CFG[status] || STATUS_CFG.draft;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}
    >
      {t(cfg.labelKey)}
    </span>
  );
}

// ── Review date cell ──────────────────────────────────────────────────────────
function ReviewDateCell({ dateStr }) {
  const { t, lang } = useUI();
  if (!dateStr) return <span className="text-slate-400 dark:text-slate-500">—</span>;
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
  const formatted = date.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (diffDays < 0) {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-red-600 dark:text-red-400">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        {formatted}
      </span>
    );
  }
  if (diffDays <= 30) {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {formatted}
        <span className="text-xs opacity-75">
          ({diffDays} {t('policies.days')})
        </span>
      </span>
    );
  }
  return <span className="text-slate-600 dark:text-slate-400">{formatted}</span>;
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function PolicyManagementPage() {
  const { t } = useUI();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedFileUrl, setSelectedFileUrl] = useState('');
  const [newPolicy, setNewPolicy] = useState({
    name: '',
    owner: '',
    version: 'v1.0',
    status: 'draft',
    next_review_date: '',
    file: null,
  });

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await complianceAPI.getPolicies();
      setPolicies(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Failed to load policies:', err);
      setError(t('policies.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) setNewPolicy((prev) => ({ ...prev, file }));
  };

  const handleAddPolicy = async (e) => {
    e.preventDefault();
    if (!newPolicy.file) return alert(t('policies.selectFileFirst'));
    const formData = new FormData();
    formData.append('title', newPolicy.name);
    formData.append('description', newPolicy.name);
    formData.append('policy_type', 'policy');
    formData.append('version', newPolicy.version);
    formData.append('status', newPolicy.status);
    if (newPolicy.next_review_date) formData.append('next_review_date', newPolicy.next_review_date);
    formData.append('file_attachment', newPolicy.file);
    try {
      await complianceAPI.createPolicy(formData);
      setIsUploadModalOpen(false);
      setNewPolicy({
        name: '',
        owner: '',
        version: 'v1.0',
        status: 'draft',
        next_review_date: '',
        file: null,
      });
      fetchPolicies();
    } catch (err) {
      console.error('Failed to create policy:', err);
      alert(t('policies.createError'));
    }
  };

  // Inline status change — PATCH only the status field
  const handleStatusChange = async (id, newStatus) => {
    try {
      const updated = await complianceAPI.updatePolicy(id, { status: newStatus });
      setPolicies((prev) => prev.map((p) => (p.id === id ? { ...p, status: updated.status } : p)));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('policies.confirmDelete'))) return;
    try {
      await complianceAPI.deletePolicy(id);
      setPolicies((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Failed to delete policy:', err);
      alert(t('policies.deleteError'));
    }
  };

  const handleDownload = (url, name) => {
    if (!url) return alert(t('policies.noFileForDownload'));
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'policy-document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('policies.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('policies.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold shadow-md transition-all"
        >
          <Plus size={18} /> {t('policies.uploadNew')}
        </button>
      </div>

      {/* Status legend */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_KEYS.map((value) => (
          <StatusBadge key={value} status={value} />
        ))}
      </div>

      {/* Policy table */}
      <PageCard title={t('policies.policyList')}>
        {loading ? (
          <TableInCardSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="flex items-center justify-center py-12 gap-2 text-red-500">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button onClick={fetchPolicies} className="text-blue-500 underline mr-2">
              {t('policies.retry')}
            </button>
          </div>
        ) : policies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
            <Shield size={40} className="text-slate-300 dark:text-slate-600" />
            <p className="font-medium">{t('policies.noPolicies')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse" aria-label={t('policies.policyList')}>
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('policies.policy')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('policies.status')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('policies.nextReview')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('policies.owner')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('policies.actionsHeader')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {policies.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-slate-100 dark:border-slate-800 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Title */}
                    <td className="px-4 py-3">
                      <Link
                        to={`/governance/policies/${p.id}`}
                        className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        {p.title}
                      </Link>
                      {p.version && (
                        <span className="block text-xs text-slate-400 dark:text-slate-500">
                          v{p.version}
                        </span>
                      )}
                    </td>

                    {/* Status — inline dropdown */}
                    <td className="px-4 py-3">
                      <div className="group relative inline-block">
                        <StatusBadge status={p.status} />
                        <select
                          value={p.status}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          title={t('policies.changeStatus')}
                        >
                          {STATUS_KEYS.map((value) => (
                            <option key={value} value={value}>
                              {t(STATUS_CFG[value].labelKey)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    {/* Next review date */}
                    <td className="px-4 py-3 text-xs">
                      <ReviewDateCell dateStr={p.next_review_date} />
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {p.owner_name || p.department_name || '—'}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => {
                            setSelectedFileUrl(p.file_attachment || '');
                            setIsPreviewModalOpen(true);
                          }}
                          className="text-emerald-500 hover:bg-emerald-500/10 p-1.5 rounded transition-colors"
                          title={t('policies.view')}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleDownload(p.file_attachment, p.title)}
                          className="text-blue-500 hover:bg-blue-500/10 p-1.5 rounded transition-colors"
                          title={t('policies.download')}
                        >
                          <Download size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="text-red-500 hover:bg-red-500/10 p-1.5 rounded transition-colors"
                          title={t('policies.delete')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* ── Upload Modal ──────────────────────────────────────────────────────── */}
      {isUploadModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
          onClick={() => setIsUploadModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <X size={20} />
              </button>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                {t('policies.uploadDocument')}
              </h3>
            </div>

            <form onSubmit={handleAddPolicy} className="space-y-4">
              <input
                required
                type="text"
                placeholder={t('policies.policyName')}
                className="w-full p-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 outline-none focus:ring-2 ring-blue-500 text-slate-900 dark:text-white"
                value={newPolicy.name}
                onChange={(e) => setNewPolicy((prev) => ({ ...prev, name: e.target.value }))}
              />

              {/* Status selector */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('policies.status')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_KEYS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setNewPolicy((prev) => ({ ...prev, status: value }))}
                      className={`transition-all ${newPolicy.status === value ? 'ring-2 ring-offset-1 ring-blue-500 scale-105' : 'opacity-60 hover:opacity-100'}`}
                    >
                      <StatusBadge status={value} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Next review date */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {t('policies.nextReviewOptional')}
                </label>
                <input
                  type="date"
                  className="w-full p-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 outline-none focus:ring-2 ring-blue-500 text-slate-900 dark:text-white"
                  value={newPolicy.next_review_date}
                  onChange={(e) =>
                    setNewPolicy((prev) => ({ ...prev, next_review_date: e.target.value }))
                  }
                />
              </div>

              {/* File picker */}
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 text-center cursor-pointer relative hover:border-blue-500 transition-colors group">
                <input
                  required
                  type="file"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  accept=".pdf"
                />
                <FileUp
                  className="mx-auto text-blue-500 mb-2 group-hover:scale-110 transition-transform"
                  size={30}
                />
                <p className="text-sm text-slate-400 font-medium">
                  {newPolicy.file ? newPolicy.file.name : t('policies.selectPdfFile')}
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg active:scale-95 transition-all"
              >
                {t('policies.saveAndPublish')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Preview Modal ─────────────────────────────────────────────────────── */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-[100] p-4 md:p-8">
          <div className="w-full max-w-5xl h-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            <div className="flex justify-between items-center p-4 border-b dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex gap-2">
                <button
                  onClick={() => handleDownload(selectedFileUrl, 'document')}
                  className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-blue-700 transition-colors"
                >
                  <Download size={14} /> {t('policies.downloadCopy')}
                </button>
                <button
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors border border-red-100"
                >
                  <X size={20} />
                </button>
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white">
                {t('policies.previewPolicy')}
              </h3>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative">
              {selectedFileUrl ? (
                <iframe
                  src={`${selectedFileUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                  className="w-full h-full border-none shadow-inner"
                  title="PDF Viewer"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
                  <div className="p-4 bg-slate-200 dark:bg-slate-800 rounded-full animate-pulse">
                    <Eye size={40} />
                  </div>
                  <p className="font-bold text-lg">{t('policies.uploadForPreview')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
