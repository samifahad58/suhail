const BUILT_IN_ROLES = [
  'admin',
  'grc_manager',
  'governance_specialist',
  'risk_analyst',
  'risk_owner',
  'compliance_specialist',
  'auditor',
];

export default function BulkRoleModal({
  selectedUsers,
  selectedRoleForAssign,
  setSelectedRoleForAssign,
  t,
  getRoleLabel,
  onClose,
  onAssign,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border dark:border-slate-700 p-6">
        <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-4">
          {t('admin.users.assignRoleTitle')} {selectedUsers.length} {t('admin.users.selectedCount')}
        </h3>
        <select
          value={selectedRoleForAssign}
          onChange={(e) => setSelectedRoleForAssign(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm mb-4 focus:ring-2 focus:ring-purple-500"
        >
          <option value="">{t('admin.users.selectRole')}</option>
          {BUILT_IN_ROLES.map((r) => (
            <option key={r} value={r}>
              {getRoleLabel(r)}
            </option>
          ))}
        </select>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
          >
            {t('admin.users.cancel')}
          </button>
          <button
            onClick={onAssign}
            disabled={!selectedRoleForAssign}
            className="px-5 py-2 text-sm font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-40 shadow-sm"
          >
            {t('admin.users.assign')}
          </button>
        </div>
      </div>
    </div>
  );
}
