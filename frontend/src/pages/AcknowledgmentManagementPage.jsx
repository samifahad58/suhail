import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  CalendarDays,
  Loader2,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { acknowledgmentAPI } from '../services/api';
import { useUI } from '../context/useUI';

// ── Extend Deadline Modal ─────────────────────────────────────────────────────
function ExtendDeadlineModal({ ack, onConfirm, onClose }) {
  const { t } = useUI();
  const [date, setDate] = useState(ack.due_date || '');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!date) return;
    setLoading(true);
    try {
      await onConfirm(ack.id, date);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[90] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="h-5 w-5 text-blue-500" />
          <h3 className="font-bold text-slate-900 dark:text-white">
            {t('acknowledgmentMgmt.extend')}
          </h3>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1 font-medium">
          {ack.policy_title}
        </p>
        <p className="text-sm text-slate-400 mb-4">{ack.user_name || ack.user_username}</p>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
          {t('acknowledgmentMgmt.newDueDate')}
        </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={new Date().toISOString().slice(0, 10)}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:ring-2 ring-blue-500 mb-5"
        />
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handle}
            disabled={!date || loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <CalendarDays size={14} />
            {t('common.confirm') || 'تأكيد'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Cancel Confirm Modal ──────────────────────────────────────────────────────
function CancelConfirmModal({ ack, onConfirm, onClose }) {
  const { t } = useUI();
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    try {
      await onConfirm(ack.id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[90] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <h3 className="font-bold text-slate-900 dark:text-white">
            {t('acknowledgmentMgmt.cancelConfirm')}
          </h3>
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
          {ack.policy_title}
        </p>
        <p className="text-sm text-slate-400 mb-6">{ack.user_name || ack.user_username}</p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handle}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <X size={14} />
            {t('acknowledgmentMgmt.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Row Component ─────────────────────────────────────────────────────────────
function AckRow({ ack, t, formatDate, onExtend, onCancel, onRemind }) {
  const isPending = ack.status === 'pending';
  const isOverdue = ack.is_overdue;

  return (
    <tr className="bg-white dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100 max-w-[200px] truncate">
        {ack.policy_title}
      </td>
      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
        {ack.user_name || ack.user_username}
      </td>
      <td className="px-4 py-3 text-center text-slate-500 dark:text-slate-400">
        {ack.version || '—'}
      </td>
      <td className="px-4 py-3 text-center">
        {ack.status === 'acknowledged' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            {t('acknowledgmentMgmt.acknowledged')}
          </span>
        ) : isOverdue ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/40 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
            <AlertTriangle className="h-3 w-3" />
            {t('acknowledgments.overdue')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            {t('acknowledgmentMgmt.pending')}
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-center text-slate-500 dark:text-slate-400 text-xs">
        {formatDate(ack.requested_at)}
      </td>
      <td
        className={`px-4 py-3 text-center text-xs font-medium ${isOverdue ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}
      >
        {formatDate(ack.due_date)}
      </td>
      <td className="px-4 py-3 text-center text-slate-500 dark:text-slate-400 text-xs">
        {formatDate(ack.acknowledged_at)}
      </td>
      <td className="px-4 py-3 text-center">
        {!isPending ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-400 mx-auto" />
        ) : (
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {isOverdue && (
              <button
                onClick={onRemind}
                title={t('acknowledgmentMgmt.sendReminder')}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-md transition-all"
              >
                <Bell size={10} />
                {t('acknowledgmentMgmt.sendReminder')}
              </button>
            )}
            <button
              onClick={onExtend}
              title={t('acknowledgmentMgmt.extend')}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-white bg-blue-500 hover:bg-blue-600 rounded-md transition-all"
            >
              <CalendarDays size={10} />
              {t('acknowledgmentMgmt.extend')}
            </button>
            <button
              onClick={onCancel}
              title={t('acknowledgmentMgmt.cancel')}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-white bg-red-500 hover:bg-red-600 rounded-md transition-all"
            >
              <X size={10} />
              {t('acknowledgmentMgmt.cancel')}
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AcknowledgmentManagementPage() {
  const { t, lang } = useUI();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterPolicy, setFilterPolicy] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [extendModal, setExtendModal] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);
  const [toast, setToast] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await acknowledgmentAPI.getSentByMe();
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch {
      setError(t('acknowledgmentMgmt.loadError') || 'فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Stats — computed from loaded data
  const stats = {
    total: items.length,
    acknowledged: items.filter((a) => a.status === 'acknowledged').length,
    pending: items.filter((a) => a.status === 'pending').length,
    overdue: items.filter((a) => a.is_overdue).length,
  };

  // Unique policies for filter dropdown
  const policies = [
    ...new Map(items.map((a) => [a.policy, { id: a.policy, title: a.policy_title }])).values(),
  ];

  // Client-side filtering
  const filtered = items.filter((a) => {
    if (filterPolicy && String(a.policy) !== filterPolicy) return false;
    if (filterStatus === 'overdue' && !a.is_overdue) return false;
    if (filterStatus === 'pending' && a.status !== 'pending') return false;
    if (filterStatus === 'acknowledged' && a.status !== 'acknowledged') return false;
    return true;
  });

  const handleExtend = async (id, dueDate) => {
    await acknowledgmentAPI.extendDeadline(id, dueDate);
    setExtendModal(null);
    showToast(t('acknowledgmentMgmt.extendSuccess') || 'تم تمديد الموعد النهائي');
    load();
  };

  const handleCancel = async (id) => {
    await acknowledgmentAPI.cancelRequest(id);
    setCancelModal(null);
    showToast(t('acknowledgmentMgmt.cancelSuccess') || 'تم إلغاء الطلب');
    load();
  };

  const handleSendReminder = async (policyId) => {
    await acknowledgmentAPI.sendReminders(policyId);
    showToast(t('acknowledgments.remindersSent') || 'تم إرسال التذكير');
    load();
  };

  const handleBulkReminder = async () => {
    setBulkLoading(true);
    try {
      await acknowledgmentAPI.sendReminders(null);
      showToast(t('acknowledgmentMgmt.bulkReminderSent') || 'تم إرسال تذكيرات لجميع المتأخرين');
      load();
    } finally {
      setBulkLoading(false);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('acknowledgmentMgmt.title')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('acknowledgmentMgmt.subtitle')}
          </p>
        </div>
        {stats.overdue > 0 && (
          <button
            onClick={handleBulkReminder}
            disabled={bulkLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl disabled:opacity-60 transition-all shadow"
          >
            {bulkLoading ? <Loader2 size={14} className="animate-spin" /> : <Bell size={14} />}
            {t('acknowledgmentMgmt.bulkReminder')}
          </button>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          {toast}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: t('acknowledgmentMgmt.totalSent'),
            value: stats.total,
            color: 'text-slate-700 dark:text-slate-200',
            bg: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
          },
          {
            label: t('acknowledgmentMgmt.acknowledged'),
            value: stats.acknowledged,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
          },
          {
            label: t('acknowledgmentMgmt.pending'),
            value: stats.pending,
            color: 'text-amber-500',
            bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
          },
          {
            label: t('acknowledgmentMgmt.overdue'),
            value: stats.overdue,
            color: 'text-red-500',
            bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
          },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={`rounded-xl border ${bg} p-4 text-center`}>
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-slate-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={filterPolicy}
          onChange={(e) => setFilterPolicy(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500"
        >
          <option value="">{t('acknowledgmentMgmt.allPolicies')}</option>
          {policies.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500"
        >
          <option value="">{t('acknowledgmentMgmt.allStatuses')}</option>
          <option value="pending">{t('acknowledgmentMgmt.pending')}</option>
          <option value="acknowledged">{t('acknowledgmentMgmt.acknowledged')}</option>
          <option value="overdue">{t('acknowledgmentMgmt.overdue')}</option>
        </select>

        <button
          onClick={load}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <RefreshCw size={13} />
          {t('common.refresh') || 'تحديث'}
        </button>
      </div>

      {/* Table */}
      <PageCard
        title={
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-blue-500" />
            <span>{t('acknowledgmentMgmt.title')}</span>
            {filtered.length > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                {filtered.length}
              </span>
            )}
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center py-14 gap-2 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">{t('common.loading')}</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center py-14 gap-3 text-red-500">
            <AlertTriangle className="h-8 w-8" />
            <p className="text-sm">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-14 gap-3 text-slate-400">
            <ClipboardCheck className="h-10 w-10 opacity-50" />
            <p className="font-medium text-slate-600 dark:text-slate-300">
              {t('acknowledgmentMgmt.noRequests')}
            </p>
            <p className="text-sm">{t('acknowledgmentMgmt.noRequestsMsg')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">
                    {t('acknowledgmentMgmt.policy')}
                  </th>
                  <th className="px-4 py-3 text-start font-semibold">
                    {t('acknowledgmentMgmt.user')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.version')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.status')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.requestDate')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.dueDate')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.ackDate')}
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    {t('acknowledgmentMgmt.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((ack) => (
                  <AckRow
                    key={ack.id}
                    ack={ack}
                    t={t}
                    lang={lang}
                    formatDate={formatDate}
                    onExtend={() => setExtendModal(ack)}
                    onCancel={() => setCancelModal(ack)}
                    onRemind={() => handleSendReminder(ack.policy)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* Modals */}
      {extendModal && (
        <ExtendDeadlineModal
          ack={extendModal}
          onConfirm={handleExtend}
          onClose={() => setExtendModal(null)}
        />
      )}
      {cancelModal && (
        <CancelConfirmModal
          ack={cancelModal}
          onConfirm={handleCancel}
          onClose={() => setCancelModal(null)}
        />
      )}
    </div>
  );
}
