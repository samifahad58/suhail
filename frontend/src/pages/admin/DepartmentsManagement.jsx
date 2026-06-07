/**
 * Departments Management — Admin Panel
 * Full CRUD via /api/departments/ (DepartmentViewSet)
 * Fields: name, code, manager_name
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Building,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  AlertCircle,
  CheckCircle2,
  Search,
  RefreshCw,
  Hash,
  UserCheck,
} from 'lucide-react';
import { departmentAPI } from '../../services/systemAPI';
import { useUI } from '../../context/useUI';

// ── Helpers ───────────────────────────────────────────────────────────────────
const inputCls = `
  w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
  text-slate-900 placeholder-slate-400 shadow-sm transition
  focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500
  dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder-slate-400
  dark:focus:border-sky-400 dark:focus:ring-sky-400
`.trim();

const EMPTY_FORM = { name: '', code: '', manager_name: '' };

// ── Department Form Modal ─────────────────────────────────────────────────────
function DeptModal({ open, dept, onClose, onSave, t }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(
        dept
          ? { name: dept.name, code: dept.code, manager_name: dept.manager_name || '' }
          : EMPTY_FORM
      );
      setError('');
    }
  }, [open, dept]);

  if (!open) return null;

  const set = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(t('admin.departments.nameRequired'));
      return;
    }
    if (!form.code.trim()) {
      setError(t('admin.departments.codeRequired'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      const detail = err?.response?.data;
      if (detail?.code) setError(t('admin.departments.codeDuplicate'));
      else if (detail?.name) setError(t('admin.departments.nameDuplicate'));
      else setError(t('admin.departments.saveError'));
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5 text-sky-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {dept ? t('admin.departments.editDept') : t('admin.departments.addDeptTitle')}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t('admin.departments.nameLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Building className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + ' ps-9'}
                placeholder={t('admin.departments.namePh')}
                value={form.name}
                onChange={set('name')}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t('admin.departments.codeLabel')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Hash className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + ' ps-9 uppercase'}
                placeholder="IT, HR, FIN..."
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                maxLength={20}
              />
            </div>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              {t('admin.departments.codeHint')}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t('admin.departments.managerLabel')}
            </label>
            <div className="relative">
              <UserCheck className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + ' ps-9'}
                placeholder={t('admin.departments.managerPh')}
                value={form.manager_name}
                onChange={set('manager_name')}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
            >
              {t('admin.departments.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? t('admin.departments.saving') : t('admin.departments.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Delete Confirm Modal ──────────────────────────────────────────────────────
function DeleteModal({ dept, onClose, onConfirm, loading, t }) {
  if (!dept) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
          <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
        </div>
        <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
          {t('admin.departments.deleteConfirmTitle')}
        </h3>
        <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">
          {t('admin.departments.deleteConfirmMsg')}{' '}
          <strong className="text-slate-800 dark:text-white">
            {'"'}
            {dept.name}
            {'"'}
          </strong>
          ? {t('admin.departments.deleteAffect')}
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
          >
            {t('admin.departments.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {loading ? t('admin.departments.deleting') : t('admin.departments.delete')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const DepartmentsManagement = () => {
  const { t } = useUI();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null); // { msg, type }
  const [search, setSearch] = useState('');

  // Modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // ── Data Loading ────────────────────────────────────────────────────────
  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await departmentAPI.getDepartments();
      const list = Array.isArray(data) ? data : data?.results || [];
      setDepartments(list);
    } catch {
      setError(t('admin.departments.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  // ── Toast Helper ────────────────────────────────────────────────────────
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── CRUD Handlers ───────────────────────────────────────────────────────
  const handleSave = async (formData) => {
    if (editTarget) {
      await departmentAPI.updateDepartment(editTarget.id, formData);
      showToast(`${t('admin.departments.updateSuccess')} "${formData.name}"`);
    } else {
      await departmentAPI.createDepartment(formData);
      showToast(`${t('admin.departments.createSuccess')} "${formData.name}"`);
    }
    setFormOpen(false);
    setEditTarget(null);
    loadDepartments();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await departmentAPI.deleteDepartment(deleteTarget.id);
      showToast(`${t('admin.departments.deleteSuccess')} "${deleteTarget.name}"`, 'error');
      setDeleteTarget(null);
      loadDepartments();
    } catch {
      showToast(t('admin.departments.deleteError'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  // ── Filtered list ───────────────────────────────────────────────────────
  const filtered = departments.filter((d) => {
    const q = search.toLowerCase();
    return (
      d.name?.toLowerCase().includes(q) ||
      d.code?.toLowerCase().includes(q) ||
      d.manager_name?.toLowerCase().includes(q)
    );
  });

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="p-6 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 end-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition ${
            toast.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
          ) : (
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500" />
          )}
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20">
            <Building className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('admin.departments.title')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {departments.length} {t('admin.departments.deptCount')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDepartments}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title={t('admin.departments.refresh')}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setEditTarget(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t('admin.departments.addDept')}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          className={inputCls + ' ps-9'}
          placeholder={t('admin.departments.searchPh')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm">{error}</span>
          <button onClick={loadDepartments} className="ms-auto text-xs underline">
            {t('admin.departments.retryBtn')}
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <RefreshCw className="h-8 w-8 animate-spin text-sky-500" />
              <span className="text-sm">{t('admin.departments.loading')}</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-3 text-slate-400 dark:text-slate-500">
            <Building className="h-12 w-12 opacity-30" />
            <p className="text-sm font-medium">
              {search ? t('admin.departments.noResults') : t('admin.departments.noDepts')}
            </p>
            {!search && (
              <button
                onClick={() => {
                  setEditTarget(null);
                  setFormOpen(true);
                }}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                {t('admin.departments.addFirst')}
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/50">
                <th className="px-4 py-3 text-start font-semibold text-slate-600 dark:text-slate-300">
                  #
                </th>
                <th className="px-4 py-3 text-start font-semibold text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Building className="h-4 w-4" /> {t('admin.departments.thName')}
                  </div>
                </th>
                <th className="px-4 py-3 text-start font-semibold text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Hash className="h-4 w-4" /> {t('admin.departments.thCode')}
                  </div>
                </th>
                <th className="px-4 py-3 text-start font-semibold text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4" /> {t('admin.departments.thManager')}
                  </div>
                </th>
                <th className="px-4 py-3 text-end font-semibold text-slate-600 dark:text-slate-300">
                  {t('admin.departments.thActions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filtered.map((dept, idx) => (
                <tr
                  key={dept.id}
                  className="group transition hover:bg-slate-50 dark:hover:bg-slate-700/40"
                >
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {dept.name}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-mono font-semibold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                      {dept.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {dept.manager_name || (
                      <span className="text-slate-400 italic">
                        {t('admin.departments.noManager')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <div className="flex items-center justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        onClick={() => {
                          setEditTarget(dept);
                          setFormOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
                        title={t('admin.departments.editTooltip')}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(dept)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                        title={t('admin.departments.deleteTooltip')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Summary row */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {t('admin.departments.showing')} {filtered.length} {t('admin.departments.of')}{' '}
          {departments.length} {t('admin.departments.dept')}
          {search && ` — ${t('admin.departments.searchResultsFor')} "${search}"`}
        </p>
      )}

      {/* Modals */}
      <DeptModal
        open={formOpen}
        dept={editTarget}
        onClose={() => {
          setFormOpen(false);
          setEditTarget(null);
        }}
        onSave={handleSave}
        t={t}
      />
      <DeleteModal
        dept={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        t={t}
      />
    </div>
  );
};

export default DepartmentsManagement;
