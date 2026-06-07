import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function PasswordModal({
  editingUser,
  newPassword,
  setNewPassword,
  formError,
  saving,
  showPassword,
  setShowPassword,
  t,
  onClose,
  onSubmit,
}) {
  if (!editingUser) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border dark:border-slate-700 p-6">
        <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-1">
          {t('admin.users.changePasswordTitle')}
        </h3>
        <p className="text-sm text-slate-500 mb-4">
          {editingUser.full_name} — @{editingUser.username}
        </p>
        {formError && (
          <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-2 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> <span>{formError}</span>
          </div>
        )}
        <div className="relative mb-4">
          <input
            type={showPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            dir="ltr"
            placeholder={t('admin.users.newPasswordPh')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2.5 pe-9 text-sm focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
          >
            {t('admin.users.cancel')}
          </button>
          <button
            onClick={onSubmit}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-60 shadow-sm"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('admin.users.change')}
          </button>
        </div>
      </div>
    </div>
  );
}
