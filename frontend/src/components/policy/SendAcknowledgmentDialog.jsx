import { useState, useEffect, useRef } from 'react';
import { X, CheckSquare, Loader2, Users } from 'lucide-react';
import { acknowledgmentAPI, userAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

export function SendAcknowledgmentDialog({
  policyId,
  policyTitle,
  policyVersion,
  onSuccess,
  onClose,
}) {
  const { t } = useUI();
  const [users, setUsers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(true);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);

  // Focus trap on open
  useEffect(() => {
    const focusable = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable?.length) focusable[0].focus();
  }, []);

  // Escape key to close
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => {
    setUsersLoading(true);
    userAPI
      .getUsers()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setUsers(list);
      })
      .catch(() => setUsers([]))
      .finally(() => setUsersLoading(false));
  }, []);

  const toggleUser = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSend = async () => {
    if (selectedIds.length === 0) {
      setError(t('acknowledgments.selectUsersError') || 'اختر مستخدماً على الأقل');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await acknowledgmentAPI.sendRequests({
        policy_id: policyId,
        user_ids: selectedIds,
        due_date: dueDate || undefined,
      });
      onSuccess?.(res);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || t('acknowledgments.sendFailed') || 'فشل الإرسال');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      aria-hidden="true"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-ack-dialog-title"
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg border dark:border-slate-700 shadow-xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-slate-700">
          <div className="flex items-center gap-2">
            <CheckSquare aria-hidden="true" className="h-5 w-5 text-emerald-500" />
            <h3
              id="send-ack-dialog-title"
              className="font-bold text-lg text-slate-900 dark:text-white"
            >
              {t('acknowledgments.sendRequest')}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label={t('common.close') || 'إغلاق'}
            className="text-slate-400 hover:text-red-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-medium">{policyTitle}</span>
            {policyVersion && <span className="mr-2 text-slate-400 text-xs">v{policyVersion}</span>}
          </p>

          {/* Due date */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t('acknowledgments.dueDate')}
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none focus:ring-2 ring-emerald-500"
            />
          </div>

          {/* Users list */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('acknowledgments.selectUsers')}
              </label>
              <span className="text-xs text-slate-400">
                {selectedIds.length > 0 &&
                  `${selectedIds.length} ${t('acknowledgments.selected') || 'محدد'}`}
              </span>
            </div>
            {usersLoading ? (
              <div className="flex items-center gap-2 py-4 text-slate-400 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t('common.loading')}</span>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl max-h-48 overflow-y-auto">
                {users.map((u) => (
                  <li
                    key={u.id}
                    onClick={() => toggleUser(u.id)}
                    className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer select-none transition-colors ${
                      selectedIds.includes(u.id)
                        ? 'bg-emerald-50 dark:bg-emerald-900/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div
                      className={`h-4 w-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                        selectedIds.includes(u.id)
                          ? 'bg-emerald-500 border-emerald-500'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selectedIds.includes(u.id) && (
                        <svg
                          className="h-3 w-3 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                        {u.full_name || u.username}
                      </p>
                      <p className="text-xs text-slate-400 truncate">{u.email}</p>
                    </div>
                  </li>
                ))}
                {users.length === 0 && (
                  <li className="px-4 py-4 text-center text-sm text-slate-400">
                    <Users className="h-5 w-5 mx-auto mb-1" />
                    {t('acknowledgments.noUsers') || 'لا يوجد مستخدمون'}
                  </li>
                )}
              </ul>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t dark:border-slate-700">
          <span className="text-sm text-slate-500">
            {selectedIds.length > 0
              ? `${t('acknowledgments.willSend') || 'سيتم إرسال'} ${selectedIds.length} ${t('acknowledgments.requests') || 'طلب'}`
              : t('acknowledgments.selectUsersHint') || 'اختر المستخدمين'}
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSend}
              disabled={loading || selectedIds.length === 0}
              aria-busy={loading}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all disabled:opacity-60"
            >
              {loading && <Loader2 size={14} aria-hidden="true" className="animate-spin" />}
              <CheckSquare size={14} aria-hidden="true" />
              {t('acknowledgments.sendRequests')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
