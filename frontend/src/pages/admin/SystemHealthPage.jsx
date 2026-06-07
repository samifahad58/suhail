/* eslint-disable react-hooks/exhaustive-deps */
/**
 * System Health Monitor — Admin Panel
 *
 * Performs live pings to backend services and reports response times.
 * Checks:
 *   1. API Server     → GET /api/users/?page_size=1
 *   2. Risk Register  → GET /api/risks/?page_size=1
 *   3. Departments DB → GET /api/departments/
 *
 * Also reports frontend metrics:
 *   • Browser / platform info
 *   • localStorage usage
 *   • App uptime (session start time)
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Server,
  Database,
  Globe,
  HardDrive,
  Cpu,
  Clock,
  Wifi,
  WifiOff,
  Monitor,
  MemoryStick,
  Zap,
} from 'lucide-react';
import { userAPI, departmentAPI } from '../../services/systemAPI';
import { riskRegisterAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

// ── Constants ─────────────────────────────────────────────────────────────────
const THRESHOLDS = {
  good: 999, // ms — green (< 1000ms)
  // > good → red (slow)
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function statusFromMs(ms) {
  if (ms == null) return 'unknown';
  if (ms <= THRESHOLDS.good) return 'good';
  return 'bad';
}

function formatMs(ms) {
  if (ms == null) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function localStorageUsage() {
  try {
    let total = 0;
    for (const key of Object.keys(localStorage)) {
      total += (key.length + (localStorage.getItem(key) || '').length) * 2; // UTF-16
    }
    return { bytes: total, kb: (total / 1024).toFixed(1) };
  } catch {
    return { bytes: 0, kb: '?' };
  }
}

async function ping(fn) {
  const start = performance.now();
  try {
    await fn();
    const ms = Math.round(performance.now() - start);
    return { status: statusFromMs(ms), ms };
  } catch {
    return { status: 'bad', ms: null };
  }
}

// ── Status Badge ──────────────────────────────────────────────────────────────
const BADGE = {
  good: 'border-green-200  bg-green-50  text-green-700  dark:border-green-700  dark:bg-green-900/20  dark:text-green-300',
  warn: 'border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300',
  bad: 'border-red-200    bg-red-50    text-red-700    dark:border-red-700    dark:bg-red-900/20    dark:text-red-300',
  unknown:
    'border-slate-200  bg-slate-50  text-slate-500  dark:border-slate-600  dark:bg-slate-700     dark:text-slate-400',
};

const STATUS_ICON = {
  good: CheckCircle2,
  warn: AlertCircle,
  bad: XCircle,
  unknown: RefreshCw,
};

function StatusBadge({ status, t }) {
  const Icon = STATUS_ICON[status] || STATUS_ICON.unknown;
  const STATUS_LABEL_KEY = {
    good: 'admin.systemHealth.statusGood',
    warn: 'admin.systemHealth.statusWarn',
    bad: 'admin.systemHealth.statusBad',
    unknown: 'admin.systemHealth.statusUnknown',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE[status]}`}
    >
      <Icon className={`h-3.5 w-3.5 ${status === 'unknown' ? 'animate-spin' : ''}`} />
      {t(STATUS_LABEL_KEY[status])}
    </span>
  );
}

// ── Service Row ───────────────────────────────────────────────────────────────
function ServiceRow({ icon: Icon, name, description, result, t }) {
  const pct = result?.ms == null ? null : Math.min(100, (result.ms / 1000) * 100);
  const barColor = result?.status === 'good' ? 'bg-green-400' : 'bg-red-500';

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700">
        <Icon className="h-5 w-5 text-slate-600 dark:text-slate-300" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{name}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        {pct != null && (
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-600">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <StatusBadge status={result?.status || 'unknown'} t={t} />
        {result?.ms != null && (
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
            {formatMs(result.ms)}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Metric Card ───────────────────────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, sub, color = 'text-sky-500' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{value}</p>
      {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const SystemHealthPage = () => {
  const { t, isRtl } = useUI();
  const locale = isRtl ? 'ar-SA' : 'en-US';

  const [results, setResults] = useState({});
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState(null);
  const [sessionStart] = useState(() => {
    try {
      const raw = localStorage.getItem('crms_session_start');
      const stored = raw ? JSON.parse(raw) : null;
      if (stored != null) {
        const ts = typeof stored === 'number' ? stored : Number(stored);
        if (!isNaN(ts)) return new Date(ts);
      }
      return new Date();
    } catch {
      return new Date();
    }
  });

  const storage = localStorageUsage();
  const nav = navigator;

  const SERVICES = [
    {
      key: 'users',
      icon: Server,
      nameKey: 'admin.systemHealth.svcApiServer',
      description: 'GET /api/users/?page_size=1',
      fn: () => userAPI.getUsers({ page_size: 1 }),
    },
    {
      key: 'risks',
      icon: Database,
      nameKey: 'admin.systemHealth.svcRiskDb',
      description: 'GET /api/risks/?page_size=1',
      fn: () => riskRegisterAPI.getAll({ page_size: 1 }),
    },
    {
      key: 'departments',
      icon: Globe,
      nameKey: 'admin.systemHealth.svcDeptDb',
      description: 'GET /api/departments/',
      fn: () => departmentAPI.getDepartments(),
    },
  ];

  const runChecks = useCallback(async () => {
    setChecking(true);
    setResults({});

    const checkResults = {};
    for (const svc of SERVICES) {
      checkResults[svc.key] = await ping(svc.fn);
      setResults((prev) => ({ ...prev, [svc.key]: checkResults[svc.key] }));
    }

    setLastCheck(new Date());
    setChecking(false);
  }, []);

  useEffect(() => {
    runChecks();
    const id = setInterval(runChecks, 60_000);
    return () => clearInterval(id);
  }, [runChecks]);

  // Overall system status
  const statuses = Object.values(results).map((r) => r.status);
  const hasBad = statuses.includes('bad');
  const allGood = statuses.length > 0 && statuses.every((s) => s === 'good');
  const overall = hasBad ? 'bad' : allGood ? 'good' : 'unknown';

  // Session uptime
  const uptimeMs = Date.now() - sessionStart.getTime();
  const uptimeMins = isNaN(uptimeMs) || uptimeMs < 0 ? 0 : Math.floor(uptimeMs / 60_000);
  const uptimeStr =
    uptimeMins < 60
      ? `${uptimeMins} ${t('admin.systemHealth.minutes')}`
      : `${Math.floor(uptimeMins / 60)} ${t('admin.systemHealth.hours')} ${uptimeMins % 60} ${t('admin.systemHealth.minutes')}`;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 dark:bg-sky-500/20">
            <Activity className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('admin.systemHealth.title')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('admin.systemHealth.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {lastCheck && (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {t('admin.systemHealth.lastCheck')} {lastCheck.toLocaleTimeString(locale)}
            </span>
          )}
          <button
            onClick={runChecks}
            disabled={checking}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? t('admin.systemHealth.checking') : t('admin.systemHealth.checkNow')}
          </button>
        </div>
      </div>

      {/* Overall status banner */}
      <div
        className={`flex items-center gap-3 rounded-2xl border p-4 ${
          overall === 'good'
            ? 'border-green-200  bg-green-50  dark:border-green-700  dark:bg-green-900/10'
            : overall === 'bad'
              ? 'border-red-200    bg-red-50    dark:border-red-700    dark:bg-red-900/10'
              : 'border-slate-200  bg-white     dark:border-slate-700  dark:bg-slate-800'
        }`}
      >
        {overall === 'good' ? (
          <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0" />
        ) : overall === 'bad' ? (
          <WifiOff className="h-6 w-6 text-red-500 flex-shrink-0" />
        ) : (
          <Wifi className="h-6 w-6 text-slate-400 flex-shrink-0" />
        )}
        <div>
          <p
            className={`font-semibold ${
              overall === 'good'
                ? 'text-green-800 dark:text-green-200'
                : overall === 'bad'
                  ? 'text-red-800   dark:text-red-200'
                  : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            {overall === 'good'
              ? t('admin.systemHealth.overallGood')
              : overall === 'bad'
                ? t('admin.systemHealth.overallBad')
                : t('admin.systemHealth.overallUnknown')}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {SERVICES.length} {t('admin.systemHealth.servicesMonitored')}
          </p>
        </div>
      </div>

      {/* Services */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t('admin.systemHealth.servicesTitle')}
        </h2>
        <div className="space-y-3">
          {SERVICES.map((svc) => (
            <ServiceRow
              key={svc.key}
              icon={svc.icon}
              name={t(svc.nameKey)}
              description={svc.description}
              result={results[svc.key]}
              t={t}
            />
          ))}
        </div>
      </section>

      {/* Frontend metrics */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t('admin.systemHealth.metricsTitle')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <MetricCard
            icon={Monitor}
            label={t('admin.systemHealth.metricBrowser')}
            value={nav.userAgent.split(' ').slice(-1)[0]?.split('/')[0] || 'Unknown'}
            sub={`${window.screen.width}×${window.screen.height}`}
            color="text-indigo-500"
          />
          <MetricCard
            icon={Globe}
            label={t('admin.systemHealth.metricLanguage')}
            value={nav.language || '—'}
            sub={`${nav.languages?.slice(0, 2).join(', ') || '—'}`}
            color="text-sky-500"
          />
          <MetricCard
            icon={HardDrive}
            label={t('admin.systemHealth.metricStorage')}
            value={`${storage.kb} KB`}
            sub={`${t('admin.systemHealth.storageOf')} ${(5 * 1024).toFixed(0)} KB (5 MB)`}
            color={parseFloat(storage.kb) > 3000 ? 'text-red-500' : 'text-emerald-500'}
          />
          <MetricCard
            icon={Clock}
            label={t('admin.systemHealth.metricSession')}
            value={uptimeStr}
            sub={`${t('admin.systemHealth.sessionStarted')} ${sessionStart.toLocaleTimeString(locale)}`}
            color="text-amber-500"
          />
          <MetricCard
            icon={Zap}
            label={t('admin.systemHealth.metricResolution')}
            value={`${window.screen.width}×${window.screen.height}`}
            sub={`${t('admin.systemHealth.pixelRatio')} ${window.devicePixelRatio}x`}
            color="text-purple-500"
          />
          <MetricCard
            icon={Wifi}
            label={t('admin.systemHealth.metricNetwork')}
            value={nav.onLine ? t('admin.systemHealth.online') : t('admin.systemHealth.offline')}
            sub={
              nav.connection?.effectiveType
                ? `${t('admin.systemHealth.connectionType')} ${nav.connection.effectiveType}`
                : '—'
            }
            color={nav.onLine ? 'text-green-500' : 'text-red-500'}
          />
          <MetricCard
            icon={Cpu}
            label={t('admin.systemHealth.metricCores')}
            value={nav.hardwareConcurrency || '—'}
            sub="CPU logical cores"
            color="text-slate-500"
          />
          <MetricCard
            icon={MemoryStick}
            label={t('admin.systemHealth.metricKeys')}
            value={`${localStorage.length} ${t('admin.systemHealth.keys')}`}
            sub="localStorage keys count"
            color="text-cyan-500"
          />
        </div>
      </section>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-green-400"></span>{' '}
          {t('admin.systemHealth.legendGood')}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-yellow-400"></span>{' '}
          {t('admin.systemHealth.legendWarn')}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-500"></span>{' '}
          {t('admin.systemHealth.legendBad')}
        </div>
      </div>
    </div>
  );
};

export default SystemHealthPage;
