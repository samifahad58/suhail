import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  Loader2,
  Circle,
  AlertTriangle,
  Shield,
  FileText,
  ClipboardCheck,
  CheckSquare,
  Activity,
} from 'lucide-react';
import { notificationAPI } from '../services/api';
import { useUI } from '../context/useUI';

const TYPE_ICONS = {
  risk: AlertTriangle,
  treatment: Shield,
  policy: FileText,
  audit: ClipboardCheck,
  compliance: CheckSquare,
  kri: Activity,
  system: Bell,
};

const TYPE_COLORS = {
  risk: 'text-red-500',
  treatment: 'text-blue-500',
  policy: 'text-purple-500',
  audit: 'text-orange-500',
  compliance: 'text-green-500',
  kri: 'text-yellow-500',
  system: 'text-gray-400',
};

const READ_FILTERS = [
  { key: 'all', labelKey: 'notifications.all' },
  { key: 'unread', labelKey: 'notifications.unread' },
  { key: 'read', labelKey: 'notifications.read' },
];

const TYPE_FILTERS = [
  { key: '', labelKey: 'notifications.allTypes' },
  { key: 'risk', labelKey: 'notifications.typeRisk' },
  { key: 'treatment', labelKey: 'notifications.typeTreatment' },
  { key: 'policy', labelKey: 'notifications.typePolicy' },
  { key: 'audit', labelKey: 'notifications.typeAudit' },
  { key: 'compliance', labelKey: 'notifications.typeCompliance' },
  { key: 'kri', labelKey: 'notifications.typeKri' },
  { key: 'system', labelKey: 'notifications.typeSystem' },
];

function timeAgo(dateStr, lang, t) {
  if (!dateStr) return '';
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return t('notifications.justNow');
  const since = lang === 'ar' ? t('notifications.since') + ' ' : '';
  if (diff < 3600) return `${since}${Math.floor(diff / 60)} ${t('notifications.minutesAgo')}`;
  if (diff < 86400) return `${since}${Math.floor(diff / 3600)} ${t('notifications.hoursAgo')}`;
  if (diff < 604800) return `${since}${Math.floor(diff / 86400)} ${t('notifications.daysAgo')}`;
  return new Date(dateStr).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US');
}

function NotificationItem({ notification: n, onMarkRead, onDelete }) {
  const Icon = TYPE_ICONS[n.notification_type] || Bell;
  const iconColor = TYPE_COLORS[n.notification_type] || 'text-gray-400';

  return (
    <li
      className={`flex items-start gap-3 px-5 py-4 transition ${
        !n.is_read
          ? 'bg-sky-50/60 dark:bg-sky-500/5 border-r-4 border-r-sky-500 dark:border-r-sky-400'
          : ''
      }`}
    >
      {/* Type icon */}
      <div className={`mt-0.5 shrink-0 ${iconColor}`}>
        <Icon className="h-5 w-5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={`text-sm ${!n.is_read ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium text-slate-600 dark:text-slate-400'}`}
        >
          {n.title}
        </p>
        {n.message && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
            {n.message}
          </p>
        )}
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
          {n.notification_type_display && (
            <span className="mr-2 text-slate-400">{n.notification_type_display}</span>
          )}
          <TimeAgoText n={n} />
        </p>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        {!n.is_read && (
          <button
            type="button"
            title="تعليم كمقروء"
            onClick={() => onMarkRead(n.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-500/10 transition"
          >
            <CheckCheck className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          title="حذف"
          onClick={() => onDelete(n.id)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 transition"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

function TimeAgoText({ n }) {
  const { t, lang } = useUI();
  return <span>{timeAgo(n.created_at, lang, t)}</span>;
}

export default function NotificationsPage() {
  const { t, lang: _lang } = useUI();
  const [notifications, setNotifications] = useState([]);
  const [readFilter, setReadFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchAll = useCallback(() => {
    const params = {};
    if (readFilter === 'unread') params.is_read = false;
    else if (readFilter === 'read') params.is_read = true;
    if (typeFilter) params.type = typeFilter;

    setLoading(true);
    notificationAPI
      .getAll(params)
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setNotifications(list);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [readFilter, typeFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleMarkRead = async (id) => {
    await notificationAPI.markRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const handleDelete = async (id) => {
    await notificationAPI.delete(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    showToast(t('notifications.deleted'));
  };

  const handleMarkAllRead = async () => {
    setActionLoading(true);
    try {
      await notificationAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast(t('notifications.markedAllRead'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearRead = async () => {
    setActionLoading(true);
    try {
      await notificationAPI.clearAll();
      setNotifications((prev) => prev.filter((n) => !n.is_read));
      showToast(t('notifications.clearedRead'));
    } finally {
      setActionLoading(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const readCount = notifications.filter((n) => n.is_read).length;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-green-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="h-6 w-6 text-sky-500" />
            {t('notifications.title')}
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-600 dark:bg-red-500/10 dark:text-red-400">
                {unreadCount}
              </span>
            )}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('notifications.subtitle')}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {readCount > 0 && (
            <button
              type="button"
              onClick={handleClearRead}
              disabled={actionLoading}
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:bg-slate-900 dark:text-red-400"
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {t('notifications.clearRead')}
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={actionLoading}
              className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              {t('notifications.markAllRead')}
            </button>
          )}
        </div>
      </div>

      {/* Read filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {READ_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setReadFilter(f.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              readFilter === f.key
                ? 'bg-sky-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {t(f.labelKey)}
          </button>
        ))}
      </div>

      {/* Type filter */}
      <div className="flex gap-2 flex-wrap">
        {TYPE_FILTERS.map((f) => {
          const Icon = f.key ? TYPE_ICONS[f.key] || Bell : null;
          const active = typeFilter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setTypeFilter(f.key)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {t(f.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Notifications list */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-sm">{t('notifications.loading')}</span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <BellOff className="h-12 w-12 mb-3 opacity-30" />
            <p className="text-sm">{t('notifications.noNotifications')}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onMarkRead={handleMarkRead}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
