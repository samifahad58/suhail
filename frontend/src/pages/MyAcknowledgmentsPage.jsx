import { useState, useEffect, useCallback } from 'react';
import { CheckSquare, Clock, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { PageCard } from '../components/ui';
import { acknowledgmentAPI } from '../services/api';
import { useUI } from '../context/useUI';
function AcknowledgeModal({ ack, onConfirm, onClose }) {
  const { t } = useUI();
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm(ack.id, notes);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {t('acknowledgments.confirmTitle')}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-1 font-medium">
          {ack.policy_title}
          {ack.version && <span className="text-slate-400 mr-1 text-xs">v{ack.version}</span>}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          {t('acknowledgments.confirmMessage')}
        </p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder={t('acknowledgments.notes')}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 resize-none outline-none focus:ring-2 ring-emerald-500 mb-4"
        />
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <CheckCircle2 size={14} />
            {t('acknowledgments.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyAcknowledgmentsPage() {
  const { t, lang } = useUI();
  const [pending, setPending] = useState([]);
  const [done, setDone] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null); // ack object
  const [successMsg, setSuccessMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await acknowledgmentAPI.getMyPending();
      const list = Array.isArray(data) ? data : data.results || [];
      setPending(list.filter((a) => a.status === 'pending'));
      setDone(list.filter((a) => a.status === 'acknowledged'));
    } catch {
      setError(t('acknowledgments.loadError') || 'فشل تحميل الإقرارات');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAcknowledge = async (id, notes) => {
    await acknowledgmentAPI.acknowledge(id, notes);
    setModal(null);
    setSuccessMsg(t('acknowledgments.success'));
    setTimeout(() => setSuccessMsg(''), 3000);
    load();
  };

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : '—';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 gap-2 text-slate-400">
        <Loader2 className="animate-spin h-5 w-5" />
        <span>{t('common.loading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-red-500">
        <AlertCircle className="h-8 w-8" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t('acknowledgments.title')}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t('acknowledgments.subtitle')}
        </p>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {/* Pending */}
      <PageCard
        title={
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-500" />
            {t('acknowledgments.subtitle')}
            {pending.length > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {pending.length}
              </span>
            )}
          </div>
        }
      >
        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              {t('acknowledgments.noPending')}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {pending.map((ack) => {
              const overdue = ack.is_overdue;
              return (
                <li key={ack.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-100 truncate">
                      {ack.policy_title}
                      {ack.version && (
                        <span className="mr-2 text-xs text-slate-400">v{ack.version}</span>
                      )}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-400">
                      <span>
                        {t('acknowledgments.requestedAt') || 'طُلب'}: {formatDate(ack.requested_at)}
                      </span>
                      {ack.due_date && (
                        <span className={overdue ? 'text-red-500 font-medium' : ''}>
                          {t('acknowledgments.dueDate')}: {formatDate(ack.due_date)}
                          {overdue && ' ⚠'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setModal(ack)}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
                  >
                    <CheckSquare size={15} />
                    {t('acknowledgments.acknowledge')}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PageCard>

      {/* Done */}
      {done.length > 0 && (
        <PageCard
          title={
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              {t('acknowledgments.acknowledged')}
            </div>
          }
        >
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {done.map((ack) => (
              <li key={ack.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-700 dark:text-slate-300 truncate">
                    {ack.policy_title}
                    {ack.version && (
                      <span className="mr-2 text-xs text-slate-400">v{ack.version}</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t('acknowledgments.acknowledgedAt') || 'تم الإقرار'}:{' '}
                    {formatDate(ack.acknowledged_at)}
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {t('acknowledgments.acknowledged')}
                </span>
              </li>
            ))}
          </ul>
        </PageCard>
      )}

      {modal && (
        <AcknowledgeModal
          ack={modal}
          onConfirm={handleAcknowledge}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
