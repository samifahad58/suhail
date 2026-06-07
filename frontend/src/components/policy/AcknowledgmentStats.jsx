import { useState, useEffect, useCallback } from 'react';
import { Loader2, Bell, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { acknowledgmentAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

const AcknowledgmentRate = ({ rate }) => {
  const color = rate >= 80 ? '#10b981' : rate >= 50 ? '#f59e0b' : '#ef4444';
  const dash = rate * 2.51327; // 2π × 40 ≈ 251.327

  return (
    <div className="relative w-24 h-24 flex-shrink-0">
      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r="40" stroke="#e5e7eb" strokeWidth="8" fill="none" />
        <circle
          cx="48"
          cy="48"
          r="40"
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={`${dash} 251.327`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-800 dark:text-white">
        {rate}%
      </span>
    </div>
  );
};

export function AcknowledgmentStats({ policyId }) {
  const { t, lang } = useUI();
  const [stats, setStats] = useState(null);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reminding, setReminding] = useState(false);
  const [reminderMsg, setReminderMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, listRes] = await Promise.allSettled([
        acknowledgmentAPI.getStats(policyId),
        acknowledgmentAPI.getAll({ policy: policyId }),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value);
      if (listRes.status === 'fulfilled') {
        const data = listRes.value;
        setList(Array.isArray(data) ? data : data.results || []);
      }
    } finally {
      setLoading(false);
    }
  }, [policyId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSendReminders = async () => {
    setReminding(true);
    try {
      const res = await acknowledgmentAPI.sendReminders(policyId);
      setReminderMsg(res.message || t('acknowledgments.remindersSent'));
      setTimeout(() => setReminderMsg(''), 3000);
      load();
    } catch {
      setReminderMsg(t('acknowledgments.reminderFailed') || 'فشل الإرسال');
    } finally {
      setReminding(false);
    }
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
      <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
        <Loader2 className="animate-spin h-4 w-4" />
        <span className="text-sm">{t('common.loading')}</span>
      </div>
    );
  }

  if (!stats || stats.total_requested === 0) {
    return (
      <p className="text-sm text-slate-400 py-4 text-center">
        {t('acknowledgments.noStats') || 'لم يتم إرسال أي طلب إقرار بعد'}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary row */}
      <div className="flex flex-wrap items-center gap-6">
        <AcknowledgmentRate rate={stats.acknowledgment_rate} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
          {[
            {
              label: t('acknowledgments.total'),
              value: stats.total_requested,
              color: 'text-slate-700 dark:text-slate-200',
            },
            {
              label: t('acknowledgments.acknowledged'),
              value: stats.acknowledged,
              color: 'text-emerald-600',
            },
            { label: t('acknowledgments.pending'), value: stats.pending, color: 'text-amber-500' },
            { label: t('acknowledgments.overdue'), value: stats.overdue, color: 'text-red-500' },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 text-center"
            >
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Reminders */}
      {stats.pending > 0 && (
        <div className="flex items-center gap-3">
          <button
            onClick={handleSendReminders}
            disabled={reminding}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition-all disabled:opacity-60"
          >
            {reminding ? <Loader2 size={14} className="animate-spin" /> : <Bell size={14} />}
            {t('acknowledgments.sendReminders')}
          </button>
          {reminderMsg && (
            <span className="text-sm text-emerald-600 dark:text-emerald-400">{reminderMsg}</span>
          )}
        </div>
      )}

      {/* Users table */}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold text-right">
                  {t('acknowledgments.userName') || 'المستخدم'}
                </th>
                <th className="px-4 py-3 font-semibold">
                  {t('acknowledgments.status') || 'الحالة'}
                </th>
                <th className="px-4 py-3 font-semibold">
                  {t('acknowledgments.acknowledgedAt') || 'تاريخ الإقرار'}
                </th>
                <th className="px-4 py-3 font-semibold">{t('acknowledgments.dueDate')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {list.map((ack) => (
                <tr key={ack.id} className="bg-white dark:bg-slate-900/40">
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                    {ack.user_name || ack.user_username}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {ack.status === 'acknowledged' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {t('acknowledgments.acknowledged')}
                      </span>
                    ) : ack.is_overdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/40 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                        <AlertTriangle className="h-3 w-3" />
                        {t('acknowledgments.overdue')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        <Clock className="h-3 w-3" />
                        {t('acknowledgments.pending')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-slate-500 dark:text-slate-400">
                    {formatDate(ack.acknowledged_at)}
                  </td>
                  <td
                    className={`px-4 py-3 text-center ${ack.is_overdue ? 'text-red-500 font-medium' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    {formatDate(ack.due_date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
