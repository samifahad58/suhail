import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Eye,
  Copy,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
  AlertTriangle,
  Search,
  BookOpen,
} from 'lucide-react';
import { useUI } from '../context/useUI';
import { policyTemplateAPI } from '../services/api';

// ── Category colors ──────────────────────────────────────────────────────────

const CATEGORY_COLORS = {
  information_security: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  access_control: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  data_protection: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  incident_response: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  business_continuity: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  network_security: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300',
  change_management: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  compliance: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  general: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

// ── Toast ────────────────────────────────────────────────────────────────────

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cls =
    toast.type === 'success'
      ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300'
      : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300';
  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border max-w-sm ${cls}`}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      )}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button onClick={onClose}>
        <X className="h-4 w-4 opacity-60 hover:opacity-100" />
      </button>
    </div>
  );
}

// ── Template Card ────────────────────────────────────────────────────────────

function TemplateCard({ template, onPreview, onUse, t }) {
  const catColor = CATEGORY_COLORS[template.category] || CATEGORY_COLORS.general;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 hover:shadow-lg transition-shadow flex flex-col">
      <div className="flex items-start justify-between mb-3">
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${catColor}`}>
          {template.category_display}
        </span>
        <span className="text-xs text-slate-400">v{template.version}</span>
      </div>

      <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-1">{template.name}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{template.name_en}</p>
      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-3 flex-1">
        {template.description}
      </p>

      {/* Related frameworks */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {template.related_frameworks?.map((fw) => (
          <span
            key={fw}
            className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 font-medium"
          >
            {fw}
          </span>
        ))}
      </div>

      {/* Usage count */}
      <div className="text-xs text-slate-400 mb-4">
        {t('policyTemplates.usageCount').replace('{count}', template.usage_count)}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        <button
          onClick={() => onPreview(template)}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <Eye className="h-4 w-4" />
          {t('policyTemplates.preview')}
        </button>
        <button
          onClick={() => onUse(template)}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
        >
          <Copy className="h-4 w-4" />
          {t('policyTemplates.useTemplate')}
        </button>
      </div>
    </div>
  );
}

// ── Preview Modal ────────────────────────────────────────────────────────────

function TemplatePreviewModal({ template, onClose, onUse, t }) {
  if (!template) return null;

  const sections = template.content || {};
  const sectionOrder = [
    'purpose',
    'scope',
    'responsibilities',
    'procedures',
    'penalties',
    'review',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {template.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{template.name_en}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Related controls info */}
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>{t('policyTemplates.relatedControls')}:</strong> {template.related_controls}
            </p>
          </div>

          {/* Template sections */}
          {sectionOrder.map((key) => {
            const section = sections[key];
            if (!section) return null;
            return (
              <div key={key} className="mb-6">
                <h3 className="text-lg font-bold text-blue-800 dark:text-blue-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                  {section.title}
                </h3>
                <div className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed text-sm">
                  {section.body}
                </div>
              </div>
            );
          })}

          {/* Use button */}
          <div className="flex justify-end mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              onClick={() => onUse(template)}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
            >
              <Copy className="h-4 w-4" />
              {t('policyTemplates.useTemplate')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Use Template Modal ───────────────────────────────────────────────────────

function UseTemplateModal({ template, onClose, onSuccess, t }) {
  const [title, setTitle] = useState(template?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  if (!template) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await policyTemplateAPI.useTemplate(template.id, { title: title.trim() });
      onSuccess(res.message);
      onClose();
      navigate(`/governance/policies`);
    } catch {
      setError(t('policyTemplates.createFailed') || 'Failed to create draft');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('policyTemplates.createDraft')}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm text-slate-600 dark:text-slate-400">
            {t('policyTemplates.usingTemplate')}:{' '}
            <strong className="text-slate-900 dark:text-white">{template.name}</strong>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('policyTemplates.policyTitle')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('policyTemplates.createDraft')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function PolicyTemplatesPage() {
  const { t } = useUI();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [useTemplate, setUseTemplate] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      const data = await policyTemplateAPI.getAll(params);
      setTemplates(Array.isArray(data) ? data : (data?.results ?? []));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filteredTemplates = templates.filter((tmpl) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      tmpl.name.toLowerCase().includes(q) ||
      tmpl.name_en?.toLowerCase().includes(q) ||
      tmpl.description?.toLowerCase().includes(q) ||
      tmpl.related_controls?.toLowerCase().includes(q)
    );
  });

  const categories = [
    { value: '', label: t('policyTemplates.allCategories') },
    { value: 'information_security', label: t('policyTemplates.catInfoSec') },
    { value: 'access_control', label: t('policyTemplates.catAccessControl') },
    { value: 'data_protection', label: t('policyTemplates.catDataProtection') },
    { value: 'incident_response', label: t('policyTemplates.catIncidentResponse') },
    { value: 'business_continuity', label: t('policyTemplates.catBusinessContinuity') },
    { value: 'network_security', label: t('policyTemplates.catNetworkSecurity') },
    { value: 'change_management', label: t('policyTemplates.catChangeManagement') },
    { value: 'compliance', label: t('policyTemplates.catCompliance') },
    { value: 'general', label: t('policyTemplates.catGeneral') },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 p-6">
        <RefreshCw className="h-6 w-6 animate-spin text-blue-500 me-2" />
        <span className="text-slate-500">{t('kri.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-7 w-7 text-blue-600" />
            {t('policyTemplates.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('policyTemplates.subtitle')}
          </p>
        </div>
        <button
          onClick={fetchTemplates}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl p-4 bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              {t('policyTemplates.totalTemplates')}
            </span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{templates.length}</p>
        </div>
        {['information_security', 'data_protection', 'business_continuity'].map((cat) => {
          const count = templates.filter((t) => t.category === cat).length;
          const catColor =
            cat === 'information_security'
              ? 'text-purple-600'
              : cat === 'data_protection'
                ? 'text-emerald-600'
                : 'text-orange-600';
          const catBg =
            cat === 'information_security'
              ? 'bg-purple-50 dark:bg-purple-900/20'
              : cat === 'data_protection'
                ? 'bg-emerald-50 dark:bg-emerald-900/20'
                : 'bg-orange-50 dark:bg-orange-900/20';
          return (
            <div key={cat} className={`rounded-xl p-4 ${catBg}`}>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {categories.find((c) => c.value === cat)?.label}
              </span>
              <p className={`text-2xl font-bold ${catColor}`}>{count}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('policyTemplates.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 pe-3 ps-10 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400">{t('policyTemplates.noTemplates')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredTemplates.map((tmpl) => (
            <TemplateCard
              key={tmpl.id}
              template={tmpl}
              t={t}
              onPreview={setPreviewTemplate}
              onUse={setUseTemplate}
            />
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          t={t}
          onClose={() => setPreviewTemplate(null)}
          onUse={(tmpl) => {
            setPreviewTemplate(null);
            setUseTemplate(tmpl);
          }}
        />
      )}

      {/* Use Template Modal */}
      {useTemplate && (
        <UseTemplateModal
          template={useTemplate}
          t={t}
          onClose={() => setUseTemplate(null)}
          onSuccess={(msg) => {
            showToast(msg || t('policyTemplates.createdSuccessfully'));
            fetchTemplates();
          }}
        />
      )}
    </div>
  );
}
