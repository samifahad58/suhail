/* eslint-disable react-hooks/exhaustive-deps */
/**
 * Groups Management
 * Shows system roles (built-in + custom) as group cards with user counts,
 * click to expand and see members of each role.
 * Uses unified constants from roles.js and fetches data from backend APIs.
 */
import { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  Loader2,
  ChevronDown,
  ChevronUp,
  UserCog,
  Lock,
  BookOpen,
  BarChart3,
  FileText,
  AlertCircle,
  Building2,
  Star,
} from 'lucide-react';
import { roleAPI, userAPI, customRoleAPI } from '../../services/systemAPI';
import { getRoleColor } from '../../constants/roles';
import { useUI } from '../../context/useUI';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/ui/ToastContainer';

// Icons mapping for built-in roles
const ROLE_ICONS = {
  admin: Lock,
  grc_manager: Shield,
  governance_specialist: Building2,
  risk_analyst: BarChart3,
  risk_owner: AlertCircle,
  compliance_specialist: BookOpen,
  auditor: FileText,
};

export default function GroupsManagement() {
  const { t } = useUI();
  const { toasts, toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState([]);
  const [customRoles, setCustomRoles] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [expandedRole, setExpandedRole] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesData, usersData, customRolesData] = await Promise.all([
        roleAPI.getRoles(),
        userAPI.getUsers(),
        customRoleAPI.getAll().catch(() => []),
      ]);
      const rolesList = Array.isArray(rolesData) ? rolesData : rolesData.results || [];
      const usersList = Array.isArray(usersData) ? usersData : usersData.results || [];
      const customList = Array.isArray(customRolesData)
        ? customRolesData
        : customRolesData.results || [];
      setRoles(rolesList);
      setAllUsers(usersList);
      setCustomRoles(customList);
    } catch {
      toast.error(t('admin.groups.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await roleAPI.assignRole(userId, newRole);
      setAllUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      toast.success(t('admin.groups.roleUpdated'));
    } catch {
      toast.error(t('admin.groups.roleUpdateError'));
    }
  };

  const getUsersForRole = (roleKey) => allUsers.filter((u) => u.role === roleKey);
  const totalUsers = allUsers.length;

  // Build full roles list: built-in from roles_summary + custom from backend
  const allRoleKeys = [
    ...roles.map((r) => ({
      key: r.id,
      name_en: r.name_en,
      user_count: r.user_count,
      isCustom: false,
    })),
    ...customRoles
      .filter((cr) => !roles.some((r) => r.id === cr.key))
      .map((cr) => ({
        key: cr.key,
        name_en: cr.key,
        user_count: getUsersForRole(cr.key).length,
        isCustom: true,
        label: cr.label,
      })),
  ];

  // Get role meta info
  const getRoleMeta = (roleKey, isCustom, customLabel) => {
    const colors = getRoleColor(roleKey);
    const label = isCustom ? customLabel || roleKey : t(`roles.${roleKey}`);
    return {
      label,
      icon: ROLE_ICONS[roleKey] || Star,
      color: colors.gradient,
      bg: colors.bg,
      border: colors.border,
      text: colors.text,
    };
  };

  // All available roles for dropdown (built-in + custom)
  const builtinKeys = [
    'admin',
    'grc_manager',
    'governance_specialist',
    'risk_analyst',
    'risk_owner',
    'compliance_specialist',
    'auditor',
  ];
  const allRoleOptions = [
    ...builtinKeys.map((key) => ({ key, label: t(`roles.${key}`) })),
    ...customRoles.map((cr) => ({ key: cr.key, label: cr.label })),
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-2 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>{t('admin.groups.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40">
            <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          {t('admin.groups.title')}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t('admin.groups.subtitle')}
        </p>
      </div>

      {/* Summary */}
      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Shield className="h-4 w-4 text-indigo-500" />
          <span className="font-semibold">{allRoleKeys.length}</span>{' '}
          {t('admin.groups.groupsCount')}
          {customRoles.length > 0 && (
            <span className="text-xs text-slate-400">
              ({customRoles.length} {t('admin.groups.customCount')})
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Users className="h-4 w-4 text-blue-500" />
          <span className="font-semibold">{totalUsers}</span> {t('admin.groups.registeredUsers')}
        </div>
      </div>

      {/* Role Cards */}
      <div className="space-y-3">
        {allRoleKeys.map((role) => {
          const meta = getRoleMeta(role.key, role.isCustom, role.label);
          const Icon = meta.icon;
          const members = getUsersForRole(role.key);
          const isExpanded = expandedRole === role.key;

          return (
            <div
              key={role.key}
              className={`rounded-2xl border ${meta.border} overflow-hidden transition-shadow hover:shadow-md`}
            >
              {/* Card Header */}
              <button
                type="button"
                onClick={() => setExpandedRole(isExpanded ? null : role.key)}
                className={`w-full flex items-center gap-4 px-5 py-4 ${meta.bg} transition-colors`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${meta.color} shadow-lg`}
                >
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 text-right">
                  <h3 className={`font-bold text-lg ${meta.text}`}>
                    {meta.label}
                    {role.isCustom && (
                      <span className="mr-2 inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        {t('admin.groups.customBadge')}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {role.name_en || role.key}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <div className={`text-2xl font-bold ${meta.text}`}>
                      {role.user_count || members.length}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      {t('admin.groups.userCount')}
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-slate-400" />
                  )}
                </div>
              </button>

              {/* Expanded Members */}
              {isExpanded && (
                <div className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                  {members.length === 0 ? (
                    <div className="px-5 py-8 text-center text-slate-400">
                      <UserCog className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm">{t('admin.groups.noMembers')}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {members.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${meta.color} text-sm font-bold text-white`}
                          >
                            {u.full_name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                              {u.full_name || u.username}
                            </div>
                            <div className="text-xs text-slate-400 truncate">{u.email}</div>
                            {u.department_name && (
                              <div className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
                                <Building2 className="h-3 w-3" />
                                {u.department_name}
                              </div>
                            )}
                          </div>
                          <select
                            value={u.role || ''}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-slate-600 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500"
                          >
                            {allRoleOptions.map(({ key, label }) => (
                              <option key={key} value={key}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              u.is_active !== false
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            }`}
                          >
                            {u.is_active !== false
                              ? t('admin.groups.active')
                              : t('admin.groups.inactive')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ToastContainer toasts={toasts} />
    </div>
  );
}
