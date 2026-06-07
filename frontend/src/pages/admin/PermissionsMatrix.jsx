/* eslint-disable react-hooks/exhaustive-deps */
/**
 * Roles & Permissions
 * Unified page: role overview, permissions matrix, user-role assignments,
 * and ability to add custom roles.
 * All data is persisted to the backend database (not localStorage).
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  BarChart3,
  Settings,
  Database,
  FileText,
  BookOpen,
  Building2,
  Save,
  RotateCcw,
  Loader2,
  Plus,
  UserCog,
} from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/ui/ToastContainer';
import { roleAPI, userAPI, customRoleAPI, permissionMatrixAPI } from '../../services/systemAPI';
import { getRoleColor } from '../../constants/roles';
import RoleCards from './permissions/RoleCards';
import MatrixTable from './permissions/MatrixTable';
import AssignmentsTable from './permissions/AssignmentsTable';
import AddRoleModal from './permissions/AddRoleModal';

// ── Built-in role keys ─────────────────────────────────────────────────────
const BUILTIN_ROLE_KEYS = [
  { key: 'admin', locked: true },
  { key: 'grc_manager', locked: false },
  { key: 'governance_specialist', locked: false },
  { key: 'risk_analyst', locked: false },
  { key: 'risk_owner', locked: false },
  { key: 'compliance_specialist', locked: false },
  { key: 'auditor', locked: false },
];

// ── Module keys + icons ────────────────────────────────────────────────────
const MODULE_KEYS = [
  { key: 'users', icon: Users },
  { key: 'risks', icon: Shield },
  { key: 'compliance', icon: BookOpen },
  { key: 'governance', icon: Building2 },
  { key: 'reports', icon: BarChart3 },
  { key: 'audit', icon: FileText },
  { key: 'settings', icon: Settings },
  { key: 'backup', icon: Database },
];

const ACTION_KEYS = ['view', 'add', 'change', 'delete'];

const CUSTOM_ROLE_COLORS = [
  'from-pink-500 to-pink-600',
  'from-cyan-500 to-cyan-600',
  'from-amber-500 to-amber-600',
  'from-indigo-500 to-indigo-600',
  'from-rose-500 to-rose-600',
];

const CUSTOM_ROLE_BADGE_COLORS = [
  'bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800',
  'bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800',
  'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
  'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800',
  'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800',
];

// ── Default permissions ────────────────────────────────────────────────────
const DEFAULT_TEMPLATES = {
  admin: Object.fromEntries(
    MODULE_KEYS.map((m) => [m.key, { view: true, add: true, change: true, delete: true }])
  ),
  grc_manager: {
    users: { view: true, add: false, change: false, delete: false },
    risks: { view: true, add: true, change: true, delete: false },
    compliance: { view: true, add: true, change: true, delete: false },
    governance: { view: true, add: true, change: true, delete: false },
    reports: { view: true, add: true, change: false, delete: false },
    audit: { view: true, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
  governance_specialist: {
    users: { view: false, add: false, change: false, delete: false },
    risks: { view: true, add: false, change: false, delete: false },
    compliance: { view: true, add: true, change: true, delete: false },
    governance: { view: true, add: true, change: true, delete: false },
    reports: { view: true, add: true, change: false, delete: false },
    audit: { view: true, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
  risk_analyst: {
    users: { view: false, add: false, change: false, delete: false },
    risks: { view: true, add: true, change: true, delete: false },
    compliance: { view: true, add: false, change: false, delete: false },
    governance: { view: true, add: false, change: false, delete: false },
    reports: { view: true, add: true, change: false, delete: false },
    audit: { view: false, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
  risk_owner: {
    users: { view: false, add: false, change: false, delete: false },
    risks: { view: true, add: false, change: true, delete: false },
    compliance: { view: true, add: false, change: false, delete: false },
    governance: { view: true, add: false, change: false, delete: false },
    reports: { view: true, add: false, change: false, delete: false },
    audit: { view: false, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
  compliance_specialist: {
    users: { view: false, add: false, change: false, delete: false },
    risks: { view: true, add: false, change: false, delete: false },
    compliance: { view: true, add: true, change: true, delete: false },
    governance: { view: true, add: true, change: false, delete: false },
    reports: { view: true, add: true, change: false, delete: false },
    audit: { view: true, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
  auditor: {
    users: { view: false, add: false, change: false, delete: false },
    risks: { view: true, add: false, change: false, delete: false },
    compliance: { view: true, add: false, change: false, delete: false },
    governance: { view: true, add: false, change: false, delete: false },
    reports: { view: true, add: false, change: false, delete: false },
    audit: { view: true, add: false, change: false, delete: false },
    settings: { view: false, add: false, change: false, delete: false },
    backup: { view: false, add: false, change: false, delete: false },
  },
};

const buildDefaults = (roles) => {
  const defaults = { ...DEFAULT_TEMPLATES };
  roles.forEach((r) => {
    if (!defaults[r.key]) {
      defaults[r.key] = Object.fromEntries(
        MODULE_KEYS.map((m) => [m.key, { view: false, add: false, change: false, delete: false }])
      );
    }
  });
  return defaults;
};

const entriesToMatrix = (entries, roles) => {
  const matrix = buildDefaults(roles);
  entries.forEach((entry) => {
    if (!matrix[entry.role_key]) {
      matrix[entry.role_key] = Object.fromEntries(
        MODULE_KEYS.map((m) => [m.key, { view: false, add: false, change: false, delete: false }])
      );
    }
    if (matrix[entry.role_key][entry.module]) {
      matrix[entry.role_key][entry.module][entry.action] = entry.granted;
    }
  });
  return matrix;
};

const matrixToEntries = (matrix) => {
  const entries = [];
  Object.entries(matrix).forEach(([roleKey, modules]) => {
    if (roleKey === 'admin') return;
    Object.entries(modules).forEach(([moduleKey, actions]) => {
      Object.entries(actions).forEach(([actionKey, granted]) => {
        entries.push({ role_key: roleKey, module: moduleKey, action: actionKey, granted });
      });
    });
  });
  return entries;
};

// ── Main component ─────────────────────────────────────────────────────────────
export default function PermissionsMatrix() {
  const { t } = useUI();
  const { toasts, toast } = useToast();

  const [customRoles, setCustomRoles] = useState([]);
  const [matrix, setMatrix] = useState({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [activeTab, setActiveTab] = useState('matrix');
  const [initialLoading, setInitialLoading] = useState(true);

  const [roleCounts, setRoleCounts] = useState({});
  const [users, setUsers] = useState([]);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleLabel, setNewRoleLabel] = useState('');
  const [newRoleKey, setNewRoleKey] = useState('');
  const [addingRole, setAddingRole] = useState(false);

  const allRoles = [
    ...BUILTIN_ROLE_KEYS.map((r) => ({
      ...r,
      label: t(`roles.${r.key}`),
    })),
    ...customRoles.map((cr, idx) => ({
      key: cr.key,
      label: cr.label,
      color: CUSTOM_ROLE_BADGE_COLORS[idx % CUSTOM_ROLE_BADGE_COLORS.length],
      badgeColor: CUSTOM_ROLE_BADGE_COLORS[idx % CUSTOM_ROLE_BADGE_COLORS.length],
      locked: false,
      custom: true,
      dbId: cr.id,
    })),
  ];

  useEffect(() => {
    (async () => {
      try {
        const [customRolesData, matrixData, rolesData] = await Promise.all([
          customRoleAPI.getAll().catch(() => []),
          permissionMatrixAPI.getAll().catch(() => []),
          roleAPI.getRoles().catch(() => []),
        ]);

        const crList = Array.isArray(customRolesData)
          ? customRolesData
          : customRolesData.results || [];
        const matrixEntries = Array.isArray(matrixData) ? matrixData : matrixData.results || [];
        const rolesList = Array.isArray(rolesData) ? rolesData : rolesData.results || [];

        setCustomRoles(crList);

        const allRoleKeysList = [
          ...BUILTIN_ROLE_KEYS,
          ...crList.map((cr) => ({ key: cr.key, label: cr.label })),
        ];

        if (matrixEntries.length > 0) {
          setMatrix(entriesToMatrix(matrixEntries, allRoleKeysList));
        } else {
          setMatrix(buildDefaults(allRoleKeysList));
        }

        const counts = {};
        rolesList.forEach((r) => {
          counts[r.id || r.key || r.name] = r.user_count || 0;
        });
        setRoleCounts(counts);
        setLoadingCounts(false);
      } catch {
        toast.error(t('admin.permissions.loadError'));
      } finally {
        setInitialLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (activeTab === 'assignments') {
      (async () => {
        try {
          setLoadingUsers(true);
          const data = await userAPI.getUsers();
          setUsers(Array.isArray(data) ? data : data.results || []);
        } catch {
          /* silent */
        } finally {
          setLoadingUsers(false);
        }
      })();
    }
  }, [activeTab]);

  const toggle = useCallback((roleKey, moduleKey, actionKey) => {
    setMatrix((prev) => ({
      ...prev,
      [roleKey]: {
        ...prev[roleKey],
        [moduleKey]: {
          ...prev[roleKey]?.[moduleKey],
          [actionKey]: !prev[roleKey]?.[moduleKey]?.[actionKey],
        },
      },
    }));
    setDirty(true);
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      const entries = matrixToEntries(matrix);
      await permissionMatrixAPI.bulkSave(entries);
      setDirty(false);
      toast.success(t('admin.permissions.saveSuccess'));
    } catch {
      toast.error(t('admin.permissions.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!window.confirm(t('admin.permissions.resetConfirm'))) return;
    const defaults = buildDefaults(allRoles);
    setMatrix(defaults);
    setDirty(true);
    toast.success(t('admin.permissions.resetSuccess'));
  };

  const handleAddRole = async () => {
    if (!newRoleLabel.trim() || !newRoleKey.trim()) return;
    const key = newRoleKey.trim().toLowerCase().replace(/\s+/g, '_');
    if (allRoles.some((r) => r.key === key)) {
      toast.error(t('admin.permissions.roleExists'));
      return;
    }
    try {
      setAddingRole(true);
      const colorIdx = customRoles.length % CUSTOM_ROLE_COLORS.length;
      const created = await customRoleAPI.create({
        key,
        label: newRoleLabel.trim(),
        color: CUSTOM_ROLE_COLORS[colorIdx],
      });
      setCustomRoles((prev) => [...prev, created]);
      setMatrix((prev) => ({
        ...prev,
        [key]: Object.fromEntries(
          MODULE_KEYS.map((m) => [m.key, { view: false, add: false, change: false, delete: false }])
        ),
      }));
      setDirty(true);
      setShowAddRole(false);
      setNewRoleLabel('');
      setNewRoleKey('');
      toast.success(t('admin.permissions.addRoleSuccess'));
    } catch {
      toast.error(t('admin.permissions.addRoleError'));
    } finally {
      setAddingRole(false);
    }
  };

  const handleDeleteCustomRole = async (roleKey) => {
    if (!window.confirm(t('admin.permissions.deleteConfirm'))) return;
    const role = allRoles.find((r) => r.key === roleKey && r.custom);
    if (!role) return;
    try {
      await customRoleAPI.delete(role.dbId);
      setCustomRoles((prev) => prev.filter((r) => r.key !== roleKey));
      setMatrix((prev) => {
        const copy = { ...prev };
        delete copy[roleKey];
        return copy;
      });
      setDirty(true);
      toast.success(t('admin.permissions.deleteSuccess'));
    } catch {
      toast.error(t('admin.permissions.deleteError'));
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await roleAPI.assignRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      toast.success(t('admin.permissions.roleUpdated'));
    } catch {
      toast.error(t('admin.permissions.roleUpdateError'));
    }
  };

  const visibleRoles = selectedRole ? allRoles.filter((r) => r.key === selectedRole) : allRoles;

  const totalCells = MODULE_KEYS.length * ACTION_KEYS.length;
  const roleStats = allRoles.map((role) => {
    const granted = MODULE_KEYS.reduce(
      (sum, mod) => sum + ACTION_KEYS.filter((act) => matrix[role.key]?.[mod.key]?.[act]).length,
      0
    );
    return { ...role, granted, pct: Math.round((granted / totalCells) * 100) };
  });

  const totalUsers = Object.values(roleCounts).reduce((a, b) => a + b, 0);

  const getRoleLabelTranslated = (roleKey) => {
    const found = allRoles.find((r) => r.key === roleKey);
    return found?.label || t(`roles.${roleKey}`);
  };

  const getRoleBadgeColor = (roleKey) => {
    const found = allRoles.find((r) => r.key === roleKey);
    if (found?.custom) return found.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200';
    const colors = getRoleColor(roleKey);
    return `${colors.bg} ${colors.text} ${colors.border}`;
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-2 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>{t('admin.permissions.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-900/40">
              <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            {t('admin.permissions.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('admin.permissions.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
              {t('admin.permissions.unsavedChanges')}
            </span>
          )}
          <button
            onClick={() => setShowAddRole(true)}
            className="flex items-center gap-1.5 rounded-xl border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-purple-600 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t('admin.permissions.newRole')}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            {t('admin.permissions.reset')}
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-40 transition-colors shadow-sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t('admin.permissions.save')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'matrix'
              ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Shield className="h-4 w-4" />
          {t('admin.permissions.matrixTab')}
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'assignments'
              ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UserCog className="h-4 w-4" />
          {t('admin.permissions.assignmentsTab')}
        </button>
      </div>

      {/* Role Cards */}
      <RoleCards
        roleStats={roleStats}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        getRoleBadgeColor={getRoleBadgeColor}
        loadingCounts={loadingCounts}
        roleCounts={roleCounts}
        handleDeleteCustomRole={handleDeleteCustomRole}
        t={t}
      />

      {/* Summary bar */}
      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Shield className="h-4 w-4 text-purple-500" />
          <span className="font-semibold">{allRoles.length}</span>{' '}
          {t('admin.permissions.rolesCount')}
          {customRoles.length > 0 && (
            <span className="text-xs text-slate-400">
              ({customRoles.length} {t('admin.permissions.customCount')})
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Users className="h-4 w-4 text-blue-500" />
          <span className="font-semibold">{loadingCounts ? '...' : totalUsers}</span>{' '}
          {t('admin.permissions.userCount')}
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Database className="h-4 w-4 text-green-500" />
          <span className="font-semibold">{MODULE_KEYS.length}</span>{' '}
          {t('admin.permissions.modulesCount')}
        </div>
      </div>

      {/* Matrix Tab */}
      {activeTab === 'matrix' && (
        <MatrixTable
          visibleRoles={visibleRoles}
          MODULE_KEYS={MODULE_KEYS}
          ACTION_KEYS={ACTION_KEYS}
          matrix={matrix}
          toggle={toggle}
          t={t}
        />
      )}

      {/* Assignments Tab */}
      {activeTab === 'assignments' && (
        <AssignmentsTable
          users={users}
          loadingUsers={loadingUsers}
          allRoles={allRoles}
          getRoleBadgeColor={getRoleBadgeColor}
          getRoleLabelTranslated={getRoleLabelTranslated}
          handleRoleChange={handleRoleChange}
          t={t}
        />
      )}

      {/* Add Role Modal */}
      {showAddRole && (
        <AddRoleModal
          newRoleLabel={newRoleLabel}
          setNewRoleLabel={setNewRoleLabel}
          newRoleKey={newRoleKey}
          setNewRoleKey={setNewRoleKey}
          addingRole={addingRole}
          t={t}
          onClose={() => setShowAddRole(false)}
          onAdd={handleAddRole}
        />
      )}

      <ToastContainer toasts={toasts} />
    </div>
  );
}
