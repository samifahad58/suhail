import { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Loader2, Send } from 'lucide-react';
import { complianceAPI, userAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

const LEVEL_LABELS = {
  1: 'مدير القسم',
  2: 'CISO',
  3: 'CEO',
};

export function SubmitApprovalDialog({ policyId, onSuccess, onClose }) {
  const { t } = useUI();
  const [users, setUsers] = useState([]);
  const [rows, setRows] = useState([{ level: 1, user_id: '' }]);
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
    userAPI
      .getUsers()
      .then((data) => setUsers(Array.isArray(data) ? data : data.results || []))
      .catch(() => setUsers([]))
      .finally(() => setUsersLoading(false));
  }, []);

  const addRow = () => {
    const nextLevel = Math.min(3, Math.max(...rows.map((r) => r.level)) + 1);
    setRows((prev) => [...prev, { level: nextLevel, user_id: '' }]);
  };

  const removeRow = (idx) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const approvers = rows.filter((r) => r.user_id);
    if (approvers.length === 0) {
      setError(t('policies.submit.selectAtLeastOne'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      await complianceAPI.submitForApproval(policyId, {
        approvers: approvers.map((r) => ({ user_id: Number(r.user_id), level: Number(r.level) })),
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || t('policies.submit.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4"
      aria-hidden="true"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-approval-title"
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg p-6 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Send aria-hidden="true" className="h-5 w-5 text-blue-500" />
            <h3
              id="submit-approval-title"
              className="font-bold text-lg text-slate-900 dark:text-white"
            >
              {t('policies.submit.title')}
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

        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          {t('policies.submit.description')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {rows.map((row, idx) => (
            <div key={idx} className="flex gap-3 items-start">
              {/* Level selector */}
              <div className="w-40 flex-shrink-0">
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t('policies.approvalLevel')}
                </label>
                <select
                  value={row.level}
                  onChange={(e) => updateRow(idx, 'level', Number(e.target.value))}
                  className="w-full p-2 text-sm border rounded-lg dark:bg-slate-800 dark:border-slate-700 outline-none focus:ring-2 ring-blue-500 text-slate-900 dark:text-white"
                >
                  {[1, 2, 3].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl} — {LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>

              {/* User selector */}
              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t('policies.submit.approver')}
                </label>
                {usersLoading ? (
                  <div className="flex items-center gap-2 p-2 text-sm text-slate-400">
                    <Loader2 size={14} className="animate-spin" />
                    {t('common.loading')}
                  </div>
                ) : (
                  <select
                    value={row.user_id}
                    onChange={(e) => updateRow(idx, 'user_id', e.target.value)}
                    className="w-full p-2 text-sm border rounded-lg dark:bg-slate-800 dark:border-slate-700 outline-none focus:ring-2 ring-blue-500 text-slate-900 dark:text-white"
                  >
                    <option value="">{t('policies.submit.selectUser')}</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name || u.username}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Remove button */}
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  className="mt-6 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}

          {rows.length < 3 && (
            <button
              type="button"
              onClick={addRow}
              className="flex items-center gap-1.5 text-sm text-blue-500 hover:text-blue-700 font-medium"
            >
              <Plus size={16} />
              {t('policies.submit.addLevel')}
            </button>
          )}

          {error && (
            <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-all disabled:opacity-60"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              <Send size={14} />
              {t('policies.submit.send')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
