/**
 * SmartAlertsWidget
 *
 * Calculates and displays actionable alerts based on live risk and task data:
 *   1. Critical risks (score ≥ 20, not closed)
 *   2. High risks needing treatment (score 15–19, not closed/treated)
 *   3. Overdue risks (dueDate < today, not closed)
 *   4. Overdue treatment tasks (deadline < today, status ≠ Completed)
 *   5. Risks due within 7 days
 *   6. Unassessed risks (score = 0, status = Draft/Open)
 *
 * Data sources:
 *   - risks: from useApp() — already loaded, no extra fetch
 *   - treatment plans: fetched once on mount via treatmentAPI
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Bell,
  ShieldAlert,
  AlertTriangle,
  Clock,
  CheckSquare,
  Calendar,
  HelpCircle,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import { useUI } from '../../context/useUI';
import { treatmentAPI } from '../../services/api';

// ── Severity config ───────────────────────────────────────────────────────────
const SEVERITY = {
  critical: {
    border: 'border-l-red-600',
    bg: 'bg-red-50 dark:bg-red-900/10',
    badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    icon: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
  },
  high: {
    border: 'border-l-orange-500',
    bg: 'bg-orange-50 dark:bg-orange-900/10',
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
    icon: 'text-orange-500 dark:text-orange-400',
    dot: 'bg-orange-500',
  },
  warning: {
    border: 'border-l-yellow-500',
    bg: 'bg-yellow-50 dark:bg-yellow-900/10',
    badge: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    icon: 'text-yellow-600 dark:text-yellow-400',
    dot: 'bg-yellow-500',
  },
  info: {
    border: 'border-l-blue-500',
    bg: 'bg-blue-50 dark:bg-blue-900/10',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    icon: 'text-blue-500 dark:text-blue-400',
    dot: 'bg-blue-400',
  },
};

// ── Alert row ─────────────────────────────────────────────────────────────────
function AlertRow({ alert, t, onNavigate }) {
  const s = SEVERITY[alert.severity];
  const Icon = alert.icon;

  return (
    <div
      className={`flex items-center gap-4 rounded-xl border-l-4 px-4 py-3 ${s.border} ${s.bg} transition-all`}
    >
      {/* Icon */}
      <div className="flex-shrink-0">
        <Icon className={`h-5 w-5 ${s.icon}`} />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(alert.labelKey)}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${s.badge}`}
          >
            {alert.count}
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
            — {t(alert.subKey)}
          </span>
        </div>
        <p className="sm:hidden mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
          {t(alert.subKey)}
        </p>
      </div>

      {/* Action */}
      <button
        onClick={() => onNavigate(alert.link)}
        className="flex-shrink-0 flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700/50 transition"
      >
        {t('alerts.view')}
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ── Main widget ───────────────────────────────────────────────────────────────
export default function SmartAlertsWidget() {
  const { t } = useUI();
  const { risks } = useApp();
  const navigate = useNavigate();

  const [treatments, setTreatments] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);

  // Fetch treatment plans once on mount
  const fetchTreatments = useCallback(async () => {
    setLoadingTasks(true);
    try {
      const data = await treatmentAPI.getTreatments({ page_size: 1000 });
      const list = Array.isArray(data) ? data : data?.results || [];
      setTreatments(list);
    } catch {
      setTreatments([]);
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    fetchTreatments();
  }, [fetchTreatments]);

  // ── Calculate alerts ────────────────────────────────────────────────────────
  const alerts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const riskList = Array.isArray(risks) ? risks : [];
    const result = [];

    // Helper: is the risk still actionable (not closed/treated/completed)
    const isActive = (r) => !['Closed', 'Treated', 'Completed'].includes(r.status);

    // 1. Critical risks (score ≥ 20, not closed)
    const criticalCount = riskList.filter((r) => {
      const score = r.residualScore || r.inherentScore || 0;
      return score >= 20 && isActive(r);
    }).length;

    if (criticalCount > 0) {
      result.push({
        id: 'critical',
        severity: 'critical',
        icon: ShieldAlert,
        count: criticalCount,
        labelKey: 'alerts.criticalRisks',
        subKey: 'alerts.criticalRisksSub',
        link: '/risk-register',
      });
    }

    // 2. High risks needing treatment (score 15–19, not closed/treated)
    const highCount = riskList.filter((r) => {
      const score = r.residualScore || r.inherentScore || 0;
      return score >= 15 && score < 20 && isActive(r);
    }).length;

    if (highCount > 0) {
      result.push({
        id: 'high',
        severity: 'high',
        icon: AlertTriangle,
        count: highCount,
        labelKey: 'alerts.highRisksNeedTreatment',
        subKey: 'alerts.highRisksSub',
        link: '/risk-register',
      });
    }

    // 3. Overdue risks (dueDate < today, not closed)
    const overdueRisksCount = riskList.filter((r) => {
      if (!r.dueDate) return false;
      const due = new Date(r.dueDate);
      due.setHours(0, 0, 0, 0);
      return due < today && isActive(r);
    }).length;

    if (overdueRisksCount > 0) {
      result.push({
        id: 'overdueRisks',
        severity: 'high',
        icon: Clock,
        count: overdueRisksCount,
        labelKey: 'alerts.overdueRisks',
        subKey: 'alerts.overdueRisksSub',
        link: '/risk-register',
      });
    }

    // 4. Overdue treatment tasks (deadline < today, status ≠ Completed)
    if (!loadingTasks) {
      const overdueTasksCount = treatments.filter((tp) => {
        if (!tp.deadline) return false;
        const dl = new Date(tp.deadline);
        dl.setHours(0, 0, 0, 0);
        return dl < today && tp.status !== 'Completed';
      }).length;

      if (overdueTasksCount > 0) {
        result.push({
          id: 'overdueTasks',
          severity: 'warning',
          icon: CheckSquare,
          count: overdueTasksCount,
          labelKey: 'alerts.overdueTasks',
          subKey: 'alerts.overdueTasksSub',
          link: '/treatment-plans',
        });
      }
    }

    // 5. Risks due in next 7 days (not yet overdue, not closed)
    const dueSoonCount = riskList.filter((r) => {
      if (!r.dueDate) return false;
      const due = new Date(r.dueDate);
      due.setHours(0, 0, 0, 0);
      return due >= today && due <= in7Days && isActive(r);
    }).length;

    if (dueSoonCount > 0) {
      result.push({
        id: 'dueSoon',
        severity: 'warning',
        icon: Calendar,
        count: dueSoonCount,
        labelKey: 'alerts.risksDueSoon',
        subKey: 'alerts.dueSoonSub',
        link: '/risk-register',
      });
    }

    // 6. Unassessed risks (score = 0, status = Draft or Open)
    const unassessedCount = riskList.filter((r) => {
      const score = r.residualScore || r.inherentScore || 0;
      return score === 0 && ['Draft', 'Open'].includes(r.status);
    }).length;

    if (unassessedCount > 0) {
      result.push({
        id: 'unassessed',
        severity: 'info',
        icon: HelpCircle,
        count: unassessedCount,
        labelKey: 'alerts.unassessedRisks',
        subKey: 'alerts.unassessedSub',
        link: '/risk-register',
      });
    }

    return result;
  }, [risks, treatments, loadingTasks]);

  // Total alert count across all types
  const totalCount = alerts.reduce((sum, a) => sum + a.count, 0);

  // Highest severity present
  const topSeverity = alerts.some((a) => a.severity === 'critical')
    ? 'critical'
    : alerts.some((a) => a.severity === 'high')
      ? 'high'
      : alerts.some((a) => a.severity === 'warning')
        ? 'warning'
        : alerts.length > 0
          ? 'info'
          : null;

  const isLoading = loadingTasks && treatments.length === 0;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Bell className="h-5 w-5 text-slate-600 dark:text-slate-300" />
            {totalCount > 0 && (
              <span className="absolute -top-1 -end-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {t('alerts.title')}
          </h3>
          {totalCount > 0 && (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${
                topSeverity === 'critical'
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                  : topSeverity === 'high'
                    ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                    : topSeverity === 'warning'
                      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
              }`}
            >
              {totalCount} {t('alerts.count')}
            </span>
          )}
        </div>

        {/* Refresh button */}
        <button
          onClick={fetchTreatments}
          disabled={loadingTasks}
          title={t('alerts.refresh')}
          className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-300 dark:hover:bg-slate-700 transition"
        >
          <RefreshCw className={`h-4 w-4 ${loadingTasks ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-2.5">
        {isLoading ? (
          /* Loading state */
          <div className="flex items-center justify-center py-6 gap-3 text-slate-400 dark:text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="text-sm">{t('alerts.loading')}</span>
          </div>
        ) : alerts.length === 0 ? (
          /* All clear state */
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-sm font-semibold text-green-700 dark:text-green-400">
              {t('alerts.allClear')}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">{t('alerts.noAlerts')}</p>
          </div>
        ) : (
          /* Alert rows */
          alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} t={t} onNavigate={(path) => navigate(path)} />
          ))
        )}
      </div>
    </div>
  );
}
