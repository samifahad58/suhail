import { useState, useEffect, useRef } from 'react';
import { X, CheckCircle, XCircle, RotateCcw, Loader2 } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

const ACTION_CONFIG = {
  approve: {
    titleKey: 'policies.dialog.approveTitle',
    icon: <CheckCircle className="h-6 w-6 text-emerald-500" />,
    btnClass: 'bg-emerald-600 hover:bg-emerald-700',
    commentsRequired: false,
  },
  reject: {
    titleKey: 'policies.dialog.rejectTitle',
    icon: <XCircle className="h-6 w-6 text-red-500" />,
    btnClass: 'bg-red-600 hover:bg-red-700',
    commentsRequired: true,
  },
  return: {
    titleKey: 'policies.dialog.returnTitle',
    icon: <RotateCcw className="h-6 w-6 text-amber-500" />,
    btnClass: 'bg-amber-600 hover:bg-amber-700',
    commentsRequired: false,
  },
};

const API_METHOD = {
  approve: (id, data) => complianceAPI.approve(id, data),
  reject: (id, data) => complianceAPI.reject(id, data),
  return: (id, data) => complianceAPI.returnForReview(id, data),
};

export function ApprovalActionDialog({ policyId, action, onSuccess, onClose }) {
  const { t } = useUI();
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);

  const cfg = ACTION_CONFIG[action];

  // Focus first focusable element on open
  useEffect(() => {
    if (!cfg) return;
    const focusable = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable?.length) focusable[0].focus();
  }, [cfg]);

  // Escape to close
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!cfg) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cfg.commentsRequired && !comments.trim()) {
      setError(t('policies.dialog.commentsRequired'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      await API_METHOD[action](policyId, { comments });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || t('policies.dialog.actionFailed'));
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
        aria-labelledby="approval-dialog-title"
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true">{cfg.icon}</span>
            <h3
              id="approval-dialog-title"
              className="font-bold text-lg text-slate-900 dark:text-white"
            >
              {t(cfg.titleKey)}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="approval-comments"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t('policies.dialog.comments')}
              {cfg.commentsRequired && (
                <span className="text-red-500 ml-1" aria-hidden="true">
                  *
                </span>
              )}
              {cfg.commentsRequired && (
                <span className="sr-only"> — {t('common.required') || 'مطلوب'}</span>
              )}
            </label>
            <textarea
              id="approval-comments"
              rows={4}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder={t('policies.dialog.commentsPlaceholder')}
              aria-required={cfg.commentsRequired}
              className="w-full p-3 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 outline-none focus:ring-2 ring-blue-500 text-slate-900 dark:text-white resize-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3 justify-end">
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
              aria-busy={loading}
              className={`flex items-center gap-2 px-5 py-2 text-sm font-bold text-white rounded-lg transition-all ${cfg.btnClass} disabled:opacity-60`}
            >
              {loading && <Loader2 size={14} aria-hidden="true" className="animate-spin" />}
              {t('policies.dialog.confirm')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
