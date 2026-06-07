import {
  Users,
  Edit,
  Trash2,
  Key,
  UserCheck,
  UserX,
  CheckSquare,
  Square,
  UserCog,
} from 'lucide-react';
import { ROLE_COLORS } from '../../../constants/roles';

const BUILT_IN_ROLES = [
  'admin',
  'grc_manager',
  'governance_specialist',
  'risk_analyst',
  'risk_owner',
  'compliance_specialist',
  'auditor',
];

export default function UserTable({
  filteredUsers,
  selectedUsers,
  currentUser,
  t,
  getRoleLabel,
  toggleSelectAll,
  toggleSelect,
  openEditModal,
  openPasswordModal,
  handleImpersonate,
  handleToggleStatus,
  handleDeleteUser,
  handleSingleRoleAssign,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
              <th className="px-4 py-3 text-right w-10">
                <button onClick={toggleSelectAll}>
                  {selectedUsers.length === filteredUsers.length && filteredUsers.length > 0 ? (
                    <CheckSquare className="h-4 w-4 text-blue-600" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thUser')}
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thEmail')}
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thRole')}
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thDepartment')}
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thStatus')}
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                {t('admin.users.thActions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredUsers.map((u) => (
              <tr
                key={u.id}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(u.id)}
                    onChange={() => toggleSelect(u.id)}
                    className="rounded border-slate-300 h-4 w-4"
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${ROLE_COLORS[u.role]?.gradient || 'from-slate-400 to-slate-500'} text-sm font-bold text-white`}
                    >
                      {(u.full_name || u.username || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-white">
                        {u.full_name || u.username}
                      </div>
                      <div className="text-xs text-slate-400">@{u.username}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{u.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.role || ''}
                    onChange={(e) => handleSingleRoleAssign(u.id, e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs focus:ring-2 focus:ring-blue-500"
                  >
                    {BUILT_IN_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {getRoleLabel(r)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{u.department_name || '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium ${
                      u.is_active
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                    }`}
                  >
                    {u.is_active ? (
                      <UserCheck className="h-3 w-3" />
                    ) : (
                      <UserX className="h-3 w-3" />
                    )}
                    {u.is_active ? t('admin.users.active') : t('admin.users.inactive')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(u)}
                      title={t('admin.users.editTooltip')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => openPasswordModal(u)}
                      title={t('admin.users.changePasswordTooltip')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
                    >
                      <Key className="h-3.5 w-3.5" />
                    </button>
                    {u.id !== currentUser?.id && u.role !== 'admin' && !u.is_superuser && (
                      <button
                        onClick={() => handleImpersonate(u)}
                        title={t('impersonation.buttonTooltip')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
                      >
                        <UserCog className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleToggleStatus(u.id, u.is_active)}
                      title={
                        u.is_active
                          ? t('admin.users.deactivateTooltip')
                          : t('admin.users.activateTooltip')
                      }
                      className={`p-1.5 rounded-lg transition-colors ${u.is_active ? 'text-slate-400 hover:text-red-600 hover:bg-red-50' : 'text-slate-400 hover:text-green-600 hover:bg-green-50'}`}
                    >
                      {u.is_active ? (
                        <UserX className="h-3.5 w-3.5" />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u.id)}
                      title={t('admin.users.deleteTooltip')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
          <div className="py-16 text-center text-slate-400">
            <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">{t('admin.users.noUsers')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
