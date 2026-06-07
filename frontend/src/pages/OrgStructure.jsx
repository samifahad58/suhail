import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  Users,
  UserCheck,
  UserX,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  LayoutGrid,
  GitBranch,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { useUI } from '../context/useUI';
import { departmentAPI, userAPI } from '../services/api';
import {
  TreeNode,
  StatCard,
  DeptModal,
  DeleteConfirm,
} from './org-structure/OrgStructureComponents';

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function OrgStructurePage() {
  const { t } = useUI();
  const [flatDepts, setFlatDepts] = useState([]);
  const [treeData, setTreeData] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('tree'); // 'tree' | 'grid'
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null); // { mode, dept }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [flat, tree, usersData] = await Promise.all([
        departmentAPI.getAll(),
        departmentAPI.getTree(),
        userAPI.getUsers ? userAPI.getUsers() : Promise.resolve([]),
      ]);
      setFlatDepts(Array.isArray(flat) ? flat : flat.results || []);
      setTreeData(Array.isArray(tree) ? tree : []);
      const ul = Array.isArray(usersData) ? usersData : usersData.results || [];
      setUsers(ul);
    } catch {
      setError(t('orgStructurePage.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  // Stats
  const withManager = useMemo(
    () => flatDepts.filter((d) => d.effective_manager_name || d.manager),
    [flatDepts]
  );
  const withoutManager = useMemo(
    () => flatDepts.filter((d) => !d.effective_manager_name && !d.manager),
    [flatDepts]
  );
  const rootDepts = useMemo(() => flatDepts.filter((d) => !d.parent), [flatDepts]);

  // ── CRUD handlers ──────────────────────────────────────────────────────────────

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        await departmentAPI.create(payload);
        showToast(t('orgStructurePage.created'));
      } else {
        await departmentAPI.update(modal.dept.id, payload);
        showToast(t('orgStructurePage.updated'));
      }
      setModal(null);
      load();
    } catch (err) {
      showToast(err?.response?.data?.code?.[0] || t('orgStructurePage.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await departmentAPI.remove(deleteTarget.id);
      showToast(t('orgStructurePage.deleted'));
      setDeleteTarget(null);
      load();
    } catch {
      showToast(t('orgStructurePage.deleteError'));
    } finally {
      setDeleting(false);
    }
  };

  const openAdd = (parentDept = null) =>
    setModal({ mode: 'add', dept: parentDept ? { parent: parentDept.id } : null });
  const openEdit = (dept) => setModal({ mode: 'edit', dept });
  const openDelete = (dept) => setDeleteTarget(dept);

  // ── Governance roles (static) ──────────────────────────────────────────────────
  const ROLES = useMemo(
    () => [
      {
        id: 'ROLE-001',
        title: t('orgStructurePage.role1Title'),
        description: t('orgStructurePage.role1Desc'),
        members: [
          t('orgStructurePage.role1M1'),
          t('orgStructurePage.role1M2'),
          t('orgStructurePage.role1M3'),
          t('orgStructurePage.role1M4'),
        ],
      },
      {
        id: 'ROLE-002',
        title: t('orgStructurePage.role2Title'),
        description: t('orgStructurePage.role2Desc'),
        members: [t('orgStructurePage.role2M1'), t('orgStructurePage.role2M2')],
      },
      {
        id: 'ROLE-003',
        title: t('orgStructurePage.role3Title'),
        description: t('orgStructurePage.role3Desc'),
        members: [
          t('orgStructurePage.role3M1'),
          t('orgStructurePage.role3M2'),
          t('orgStructurePage.role3M3'),
          t('orgStructurePage.role3M4'),
        ],
      },
    ],
    [t]
  );

  // ── Render ─────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('orgStructurePage.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('orgStructurePage.subtitle')}
          </p>
        </div>
        <button
          onClick={() => openAdd()}
          className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow transition-all"
        >
          <Plus size={16} />
          {t('orgStructurePage.addDept')}
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 px-4 py-3 text-sm text-blue-700 dark:text-blue-300">
          {toast}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          icon={Building2}
          color="blue"
          value={flatDepts.length}
          label={t('orgStructurePage.totalDepts')}
        />
        <StatCard
          icon={GitBranch}
          color="slate"
          value={rootDepts.length}
          label={t('orgStructurePage.rootDepts')}
        />
        <StatCard
          icon={UserCheck}
          color="emerald"
          value={withManager.length}
          label={t('orgStructurePage.withManager')}
        />
        <StatCard
          icon={UserX}
          color="amber"
          value={withoutManager.length}
          label={t('orgStructurePage.withoutManager')}
        />
      </div>

      {/* Departments section */}
      <PageCard
        title={t('orgStructurePage.deptsTitle')}
        subtitle={t('orgStructurePage.deptsSubtitle')}
        action={
          <div className="flex gap-1 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
            <button
              onClick={() => setViewMode('tree')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${viewMode === 'tree' ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
            >
              <GitBranch size={13} />
              {t('orgStructurePage.treeView')}
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
            >
              <LayoutGrid size={13} />
              {t('orgStructurePage.gridView')}
            </button>
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
            <Loader2 className="animate-spin h-5 w-5" />
            <span>{t('common.loading')}</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-red-500">
            <AlertCircle className="h-8 w-8" />
            <p>{error}</p>
          </div>
        ) : flatDepts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-slate-400 text-center">
            <Building2 className="h-10 w-10" />
            <p>{t('orgStructurePage.noDepts')}</p>
            <button onClick={() => openAdd()} className="text-sm text-blue-500 hover:underline">
              {t('orgStructurePage.addFirst')}
            </button>
          </div>
        ) : viewMode === 'tree' ? (
          <div className="space-y-2 py-1">
            {treeData.map((dept) => (
              <TreeNode
                key={dept.id}
                dept={dept}
                level={0}
                onEdit={openEdit}
                onDelete={openDelete}
                onAddChild={(d) => openAdd(d)}
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {flatDepts.map((dept) => (
              <div
                key={dept.id}
                className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {dept.name}
                    </p>
                    {dept.code && (
                      <span className="text-xs font-mono text-slate-400">{dept.code}</span>
                    )}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => openEdit(dept)}
                      className="p-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-500"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => openDelete(dept)}
                      className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Users size={11} /> {dept.members_count ?? 0} {t('orgStructurePage.members')}
                  </span>
                  {dept.effective_manager_name && (
                    <span className="flex items-center gap-1">
                      <UserCheck size={11} /> {dept.effective_manager_name}
                    </span>
                  )}
                  {dept.parent_name && (
                    <span className="flex items-center gap-1">
                      <GitBranch size={11} /> {dept.parent_name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </PageCard>

      {/* Governance Roles */}
      <PageCard
        title={t('orgStructurePage.cardTitle')}
        subtitle={t('orgStructurePage.cardSubtitle')}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ROLES.map((role) => (
            <div
              key={role.id}
              className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-right shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80"
            >
              <div className="space-y-2">
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{role.id}</p>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {role.title}
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-300">{role.description}</p>
              </div>
              <div className="mt-3 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('orgStructurePage.keyMembers')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {role.members.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </PageCard>

      {/* Modals */}
      {modal && (
        <DeptModal
          mode={modal.mode}
          dept={modal.dept}
          allDepts={flatDepts}
          users={users}
          onSave={handleSave}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}
      {deleteTarget && (
        <DeleteConfirm
          dept={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}
    </div>
  );
}
