import { Lock, Users, X, Loader2 } from 'lucide-react';

export default function RoleCards({
  roleStats,
  selectedRole,
  setSelectedRole,
  getRoleBadgeColor,
  loadingCounts,
  roleCounts,
  handleDeleteCustomRole,
  t,
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      {roleStats.map((role) => (
        <button
          key={role.key}
          onClick={() => setSelectedRole((prev) => (prev === role.key ? null : role.key))}
          className={`relative rounded-2xl border p-3 text-right transition-all hover:shadow-md active:scale-95 ${
            selectedRole === role.key
              ? `ring-2 ring-purple-500 shadow-md ${getRoleBadgeColor(role.key)}`
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
          }`}
        >
          {role.custom && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteCustomRole(role.key);
              }}
              className="absolute top-1 left-1 p-0.5 rounded-full bg-red-100 text-red-500 hover:bg-red-200 transition-colors"
              title={t('admin.permissions.deleteRole')}
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <div
            className={`text-xs font-semibold mb-1 ${selectedRole === role.key ? '' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {role.locked && <Lock className="inline h-3 w-3 ml-1" />}
            {role.label}
          </div>
          <div className="flex items-center gap-1 mb-1">
            <Users className="h-3 w-3 text-slate-400" />
            <span
              className={`text-xs ${selectedRole === role.key ? '' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {loadingCounts ? (
                <Loader2 className="inline h-3 w-3 animate-spin" />
              ) : (
                <>
                  {roleCounts[role.key] || 0} {t('admin.permissions.userCount')}
                </>
              )}
            </span>
          </div>
          <div
            className={`text-2xl font-bold ${selectedRole === role.key ? '' : 'text-slate-800 dark:text-slate-200'}`}
          >
            {role.pct}%
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-600">
            <div
              className="h-1.5 rounded-full bg-purple-500 transition-all"
              style={{ width: `${role.pct}%` }}
            />
          </div>
        </button>
      ))}
    </div>
  );
}
