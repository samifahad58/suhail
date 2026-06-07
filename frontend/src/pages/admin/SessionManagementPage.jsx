/**
 * Session Management — Admin Panel
 *
 * Shows:
 *  1. Current admin session details (from localStorage + AuthContext)
 *  2. All registered users with their active/inactive status
 *     → Admin can activate / deactivate accounts directly (PATCH /api/users/:id/)
 *
 * Note: There is no backend "active sessions" table yet.
 * Account status (is_active) is the practical proxy for session control.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  UserCog,
  ShieldCheck,
  ShieldOff,
  Clock,
  Globe,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Monitor,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../services/systemAPI';
import { useUI } from '../../context/useUI';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Parse a value that may be a numeric timestamp, numeric string, or ISO string into epoch ms. */
function toEpochMs(value) {
  if (value == null) return NaN;
  if (typeof value === 'number') return value;
  const num = Number(value);
  if (!isNaN(num) && String(num) === String(value).trim()) return num;
  const d = new Date(value);
  return d.getTime();
}

function sessionDuration(value, t) {
  if (value == null) return '—';
  const epoch = toEpochMs(value);
  if (isNaN(epoch)) return '—';
  const ms = Date.now() - epoch;
  if (ms < 0) return `0 ${t('admin.sessions.minutesDuration')}`;
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins} ${t('admin.sessions.minutesDuration')}`;
  const hrs = Math.floor(mins / 60);
  return `${hrs} ${t('admin.sessions.hoursDuration')} ${mins % 60} ${t('admin.sessions.minutesDuration')}`;
}

// ── Current Session Card ──────────────────────────────────────────────────────
function CurrentSessionCard({ user, sessionStart, t }) {
  const [elapsed, setElapsed] = useState(sessionDuration(sessionStart, t));

  useEffect(() => {
    const id = setInterval(() => setElapsed(sessionDuration(sessionStart, t)), 30_000);
    return () => clearInterval(id);
  }, [sessionStart, t]);

  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-700 dark:bg-sky-900/10">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 dark:bg-sky-500/20">
          <ShieldCheck className="h-5 w-5 text-sky-600 dark:text-sky-400" />
        </div>
        <div>
          <p className="font-semibold text-sky-900 dark:text-sky-100">
            {t('admin.sessions.currentSession')}
          </p>
          <p className="text-xs text-sky-600 dark:text-sky-400">
            {t('admin.sessions.currentSessionSub')}
          </p>
        </div>
        <span className="ms-auto inline-flex items-center gap-1.5 rounded-full border border-green-300 bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:border-green-700 dark:bg-green-900/20 dark:text-green-300">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
          {t('admin.sessions.activeStatus')}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-white/60 p-3 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 mb-1">
            <User className="h-3.5 w-3.5 text-sky-500" />
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
              {t('admin.sessions.user')}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {user?.username || '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user?.full_name || user?.email || ''}
          </p>
        </div>

        <div className="rounded-xl bg-white/60 p-3 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 mb-1">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-500" />
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
              {t('admin.sessions.role')}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(`roles.${user?.role}`) || user?.role || '—'}
          </p>
        </div>

        <div className="rounded-xl bg-white/60 p-3 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="h-3.5 w-3.5 text-sky-500" />
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
              {t('admin.sessions.sessionDuration')}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{elapsed}</p>
        </div>

        <div className="rounded-xl bg-white/60 p-3 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 mb-1">
            <Monitor className="h-3.5 w-3.5 text-sky-500" />
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
              {t('admin.sessions.browser')}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {navigator.userAgent.includes('Chrome')
              ? 'Chrome'
              : navigator.userAgent.includes('Firefox')
                ? 'Firefox'
                : navigator.userAgent.includes('Safari')
                  ? 'Safari'
                  : navigator.userAgent.includes('Edge')
                    ? 'Edge'
                    : 'Other'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {navigator.onLine ? t('admin.sessions.online') : t('admin.sessions.offline')}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const SessionManagementPage = () => {
  const { t } = useUI();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [updating, setUpdating] = useState({}); // { userId: true }

  const sessionStart = (() => {
    try {
      const raw = localStorage.getItem('crms_session_start');
      const stored = raw ? JSON.parse(raw) : null;
      if (stored != null) return stored;
      return Date.now();
    } catch {
      return Date.now();
    }
  })();

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userAPI.getUsers({ page_size: 1000 });
      const list = Array.isArray(data) ? data : data?.results || [];
      setUsers(list);
    } catch {
      setError(t('admin.sessions.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Toggle user active status
  const toggleActive = async (u) => {
    if (u.id === currentUser?.id) {
      showToast(t('admin.sessions.selfDisableToast'), 'warn');
      return;
    }
    setUpdating((p) => ({ ...p, [u.id]: true }));
    try {
      await userAPI.updateUser(u.id, { is_active: !u.is_active });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_active: !x.is_active } : x)));
      showToast(
        u.is_active
          ? `${t('admin.sessions.disabledToast')} "${u.username}"`
          : `${t('admin.sessions.enabledToast')} "${u.username}"`,
        u.is_active ? 'warn' : 'success'
      );
    } catch {
      showToast(t('admin.sessions.statusError'), 'error');
    } finally {
      setUpdating((p) => ({ ...p, [u.id]: false }));
    }
  };

  const activeCount = users.filter((u) => u.is_active).length;
  const inactiveCount = users.length - activeCount;

  return (
    <div className="space-y-6 p-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 end-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${
            toast.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-300'
              : toast.type === 'warn'
                ? 'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
          ) : (
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-yellow-500" />
          )}
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 dark:bg-violet-500/20">
            <UserCog className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('admin.sessions.title')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('admin.sessions.subtitle')}
            </p>
          </div>
        </div>
        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {t('admin.sessions.refresh')}
        </button>
      </div>

      {/* Current session */}
      <CurrentSessionCard user={currentUser} sessionStart={sessionStart} t={t} />

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{users.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('admin.sessions.totalAccounts')}
          </p>
        </div>
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center shadow-sm dark:border-green-700 dark:bg-green-900/10">
          <p className="text-2xl font-bold text-green-700 dark:text-green-300">{activeCount}</p>
          <p className="text-xs text-green-600 dark:text-green-400">
            {t('admin.sessions.activeAccounts')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center shadow-sm dark:border-slate-600 dark:bg-slate-700/30">
          <p className="text-2xl font-bold text-slate-500 dark:text-slate-400">{inactiveCount}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {t('admin.sessions.disabledAccounts')}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm">{error}</span>
          <button onClick={loadUsers} className="ms-auto text-xs underline">
            {t('admin.sessions.retryBtn')}
          </button>
        </div>
      )}

      {/* Users table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t('admin.sessions.tableTitle')}
          </h2>
          <span className="text-xs text-slate-400">
            {users.length} {t('admin.sessions.account')}
          </span>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-sky-500" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/40">
                <th className="px-4 py-3 text-start text-xs font-semibold text-slate-500 dark:text-slate-400">
                  #
                </th>
                <th className="px-4 py-3 text-start text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('admin.sessions.thUser')}
                </th>
                <th className="px-4 py-3 text-start text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('admin.sessions.thRole')}
                </th>
                <th className="px-4 py-3 text-start text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('admin.sessions.thEmail')}
                </th>
                <th className="px-4 py-3 text-start text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('admin.sessions.thStatus')}
                </th>
                <th className="px-4 py-3 text-end   text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('admin.sessions.thActions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {users.map((u, idx) => {
                const isSelf = u.id === currentUser?.id;
                const isUpdating = updating[u.id];

                return (
                  <tr
                    key={u.id}
                    className={`transition ${isSelf ? 'bg-sky-50/50 dark:bg-sky-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'}`}
                  >
                    <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-200">
                          {(u.full_name || u.username || '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            {u.full_name || u.username}
                          </p>
                          <p className="text-xs text-slate-400">@{u.username}</p>
                        </div>
                        {isSelf && (
                          <span className="ms-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                            {t('admin.sessions.selfLabel')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {t(`roles.${u.role}`) || u.role || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono text-xs">
                      {u.email || '—'}
                    </td>
                    <td className="px-4 py-3">
                      {u.is_active ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:border-green-700 dark:bg-green-900/20 dark:text-green-300">
                          <CheckCircle2 className="h-3 w-3" /> {t('admin.sessions.enabled')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-400">
                          <XCircle className="h-3 w-3" /> {t('admin.sessions.disabled')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        onClick={() => toggleActive(u)}
                        disabled={isSelf || isUpdating}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          u.is_active
                            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300 dark:hover:bg-red-900/40'
                            : 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-700 dark:bg-green-900/20 dark:text-green-300 dark:hover:bg-green-900/40'
                        }`}
                        title={isSelf ? t('admin.sessions.selfDisableTitle') : ''}
                      >
                        {isUpdating ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : u.is_active ? (
                          <ShieldOff className="h-3 w-3" />
                        ) : (
                          <ShieldCheck className="h-3 w-3" />
                        )}
                        {isUpdating
                          ? '...'
                          : u.is_active
                            ? t('admin.sessions.disable')
                            : t('admin.sessions.enable')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Info note */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        <Globe className="h-4 w-4 flex-shrink-0 mt-0.5" />
        <p>{t('admin.sessions.infoNote')}</p>
      </div>
    </div>
  );
};

export default SessionManagementPage;
