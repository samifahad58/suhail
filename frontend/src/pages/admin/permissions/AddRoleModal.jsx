import { Info, Loader2, Plus, X } from 'lucide-react';

export default function AddRoleModal({
  newRoleLabel,
  setNewRoleLabel,
  newRoleKey,
  setNewRoleKey,
  addingRole,
  t,
  onClose,
  onAdd,
}) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {t('admin.permissions.addRoleTitle')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('admin.permissions.roleNameLabel')}
            </label>
            <input
              type="text"
              value={newRoleLabel}
              onChange={(e) => setNewRoleLabel(e.target.value)}
              placeholder={t('admin.permissions.roleNamePh')}
              className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 ring-purple-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('admin.permissions.roleKeyLabel')}
            </label>
            <input
              type="text"
              value={newRoleKey}
              onChange={(e) => setNewRoleKey(e.target.value)}
              placeholder={t('admin.permissions.roleKeyPh')}
              dir="ltr"
              className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 ring-purple-500 text-left"
            />
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 p-3 text-xs text-amber-700 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{t('admin.permissions.addRoleHint')}</span>
          </div>
          <button
            onClick={onAdd}
            disabled={!newRoleLabel.trim() || !newRoleKey.trim() || addingRole}
            className="w-full flex items-center justify-center gap-2 bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 disabled:opacity-40 shadow-lg active:scale-95 transition-all"
          >
            {addingRole ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {t('admin.permissions.addRoleBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
