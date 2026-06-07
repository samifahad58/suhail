/**
 * Sub-components for OrgStructure page:
 *   - TreeNode
 *   - StatCard
 *   - DeptModal
 *   - DeleteConfirm
 */

import { useState } from 'react';
import {
  Building2,
  Users,
  UserCheck,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  Loader2,
  GitBranch,
  X,
  Save,
} from 'lucide-react';
import { useUI } from '../../context/useUI';

// ── Level styles ───────────────────────────────────────────────────────────────

const LEVEL_STYLES = [
  'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700',
  'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-700',
  'bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700',
];

function getLevelStyle(level) {
  return LEVEL_STYLES[Math.min(level, LEVEL_STYLES.length - 1)];
}

// ── TreeNode ───────────────────────────────────────────────────────────────────

export function TreeNode({ dept, level, onEdit, onDelete, onAddChild }) {
  const [expanded, setExpanded] = useState(level === 0);
  const hasChildren = dept.children && dept.children.length > 0;

  return (
    <div
      className={
        level > 0 ? 'ml-6 border-l-2 border-slate-200 dark:border-slate-700 pl-4 mt-2' : ''
      }
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-shadow hover:shadow-md ${getLevelStyle(level)}`}
      >
        {/* Left: expand + info */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex-shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
          >
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          <Building2
            size={15}
            className={
              level === 0 ? 'text-blue-500' : level === 1 ? 'text-emerald-500' : 'text-slate-400'
            }
          />
          <div className="min-w-0">
            <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
              {dept.name}
            </span>
            {dept.code && (
              <span className="ml-2 text-[11px] font-mono text-slate-400">{dept.code}</span>
            )}
          </div>
        </div>

        {/* Right: stats + actions */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Users size={12} />
              {dept.members_count ?? 0}
            </span>
            {hasChildren && (
              <span className="flex items-center gap-1">
                <GitBranch size={12} />
                {dept.children.length}
              </span>
            )}
            {dept.effective_manager_name && (
              <span className="bg-slate-100 dark:bg-slate-700 rounded px-2 py-0.5 text-[11px]">
                {dept.effective_manager_name}
              </span>
            )}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onAddChild(dept)}
              title="إضافة قسم فرعي"
              className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-emerald-600"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(dept)}
              title="تعديل"
              className="p-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(dept)}
              title="حذف"
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {expanded && hasChildren && (
        <div className="mt-1">
          {dept.children.map((child) => (
            <TreeNode
              key={child.id}
              dept={child}
              level={level + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── StatCard ───────────────────────────────────────────────────────────────────

export function StatCard({ icon: Icon, color, value, label }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  };
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
      <div className={`flex-shrink-0 p-2.5 rounded-xl ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

// ── DeptModal ──────────────────────────────────────────────────────────────────

export function DeptModal({ mode, dept, allDepts, users, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({
    name: dept?.name ?? '',
    code: dept?.code ?? '',
    description: dept?.description ?? '',
    parent: dept?.parent ?? '',
    manager: dept?.manager ?? '',
    manager_name: dept?.manager_name ?? '',
  });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = t('orgStructurePage.errNameRequired');
    if (!form.code.trim()) errs.code = t('orgStructurePage.errCodeRequired');
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim(),
      parent: form.parent || null,
      manager: form.manager || null,
      manager_name: form.manager_name.trim(),
    };
    onSave(payload);
  };

  const parentOptions = allDepts.filter((d) => d.id !== dept?.id);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg p-6 border dark:border-slate-700 shadow-2xl"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 size={18} className="text-blue-500" />
            {mode === 'add' ? t('orgStructurePage.addDept') : t('orgStructurePage.editDept')}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('orgStructurePage.deptName')} *
            </label>
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-blue-500 ${errors.name ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
            />
            {errors.name && <p className="text-xs text-red-500 mt-0.5">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('orgStructurePage.deptCode')} *
            </label>
            <input
              value={form.code}
              onChange={(e) => set('code', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-blue-500 ${errors.code ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
            />
            {errors.code && <p className="text-xs text-red-500 mt-0.5">{errors.code}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('orgStructurePage.description')}
            </label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('orgStructurePage.parentDept')}
            </label>
            <select
              value={form.parent ?? ''}
              onChange={(e) => set('parent', e.target.value || null)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-blue-500"
            >
              <option value="">{t('orgStructurePage.noParent')}</option>
              {parentOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {t('orgStructurePage.manager')}
            </label>
            <select
              value={form.manager ?? ''}
              onChange={(e) => set('manager', e.target.value || null)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-blue-500"
            >
              <option value="">{t('orgStructurePage.noManager')}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── DeleteConfirm ──────────────────────────────────────────────────────────────

export function DeleteConfirm({ dept, onConfirm, onClose, deleting }) {
  const { t } = useUI();
  const childCount = dept.children_count ?? 0;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="h-5 w-5 text-red-500" />
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {t('orgStructurePage.confirmDelete')}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
          {t('orgStructurePage.confirmDeleteMsg').replace('{name}', dept.name)}
        </p>
        {childCount > 0 && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2 text-sm text-amber-700 dark:text-amber-300 mb-4">
            ⚠ {t('orgStructurePage.hasChildren').replace('{n}', childCount)}
          </div>
        )}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  );
}
