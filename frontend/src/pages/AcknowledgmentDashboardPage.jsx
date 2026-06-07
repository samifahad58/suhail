import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Users,
  Bell,
  Download,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { acknowledgmentAPI } from '../services/governanceAPI';
import { useUI } from '../context/useUI';
import { PageCard } from '../components/ui';
import {
  ReportShell,
  useReportPDFExport,
  SectionHeader,
  KpiGrid,
  DataTable,
  theme as reportTheme,
} from '../services/pdfReport';

// ── Colour helpers ─────────────────────────────────────────────────────────────
function rateColor(rate) {
  if (rate >= 80) return 'bg-emerald-500';
  if (rate >= 50) return 'bg-yellow-400';
  return 'bg-red-500';
}

function rateTextColor(rate) {
  if (rate >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 50) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
}

// ── Mini progress bar ──────────────────────────────────────────────────────────
function ProgressBar({ rate, className = '' }) {
  return (
    <div
      className={`w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden ${className}`}
    >
      <div
        className={`h-2 rounded-full transition-all duration-500 ${rateColor(rate)}`}
        style={{ width: `${Math.min(100, rate)}%` }}
      />
    </div>
  );
}

// ── Stat card ──────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 flex items-start gap-4">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
          {value}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{label}</p>
        {sub && <p className="text-xs font-medium mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function AcknowledgmentDashboardPage() {
  const { t } = useUI();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sendingReminders, setSendingReminders] = useState(null); // policyId or 'all'
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await acknowledgmentAPI.getDashboard();
      setStats(data);
    } catch {
      setError(t('ack.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSendReminders = useCallback(
    async (policyId = null) => {
      setSendingReminders(policyId ?? 'all');
      try {
        const res = await acknowledgmentAPI.sendReminders(policyId);
        showToast(`${t('ack.remindersSent')} (${res.reminders_sent ?? res.count ?? 0})`);
        load();
      } catch {
        showToast(t('ack.remindersFailed'), 'error');
      } finally {
        setSendingReminders(null);
      }
    },
    [t, load]
  );

  // ── PDF export — unified pdfReport service ──────────────────────────────
  const reportRef = useRef(null);
  const { exportPDF, isExporting } = useReportPDFExport();
  const handleExportPDF = useCallback(async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportPDF(reportRef.current, {
        fileName: `acknowledgment-report-${new Date().toISOString().split('T')[0]}.pdf`,
        orgName: 'Suhail',
        confidentialLabel: 'CONFIDENTIAL',
      });
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [exportPDF]);

  // ── States ──────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>{t('common.loading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-red-600">
        <AlertTriangle className="h-8 w-8" />
        <p>{error}</p>
        <button onClick={load} className="flex items-center gap-2 text-sm underline">
          <RefreshCw className="h-4 w-4" /> {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-1">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 end-6 z-[9999] flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('ack.title')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t('ack.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSendReminders(null)}
            disabled={!!sendingReminders}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-white text-sm font-medium hover:bg-amber-600 disabled:opacity-50 transition"
          >
            {sendingReminders === 'all' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {t('ack.sendReminders')}
          </button>
          <button
            onClick={handleExportPDF}
            disabled={exporting || isExporting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {t('ack.exportPDF')}
          </button>
        </div>
      </div>

      <div id="ack-dashboard" className="space-y-6">
        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            label={t('ack.totalUsers')}
            value={stats.total_users}
            color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          <StatCard
            icon={FileText}
            label={t('ack.publishedPolicies')}
            value={stats.published_policies}
            color="bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"
          />
          <StatCard
            icon={CheckCircle2}
            label={t('ack.overallRate')}
            value={`${stats.overall_rate}%`}
            color={
              stats.overall_rate >= 80
                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                : stats.overall_rate >= 50
                  ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                  : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
            }
            sub={`${stats.total_acknowledged} / ${stats.total_acks}`}
          />
          <StatCard
            icon={Clock}
            label={t('ack.overdueCount')}
            value={stats.overdue_count}
            color={
              stats.overdue_count > 0
                ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }
          />
        </div>

        {/* Overall progress bar */}
        <PageCard title={t('ack.overallProgress')}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {stats.total_acknowledged} {t('ack.signed')} / {stats.total_acks}{' '}
              {t('ack.totalRequested')}
            </span>
            <span className={`text-lg font-extrabold ${rateTextColor(stats.overall_rate)}`}>
              {stats.overall_rate}%
            </span>
          </div>
          <div className="w-full h-4 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-4 rounded-full transition-all duration-700 ${rateColor(stats.overall_rate)}`}
              style={{ width: `${Math.min(100, stats.overall_rate)}%` }}
            />
          </div>
        </PageCard>

        {/* By policy table */}
        {stats.by_policy.length > 0 && (
          <PageCard title={t('ack.byPolicy')}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="pb-2 text-start">{t('ack.policyName')}</th>
                    <th className="pb-2 text-center">{t('ack.signed')}</th>
                    <th className="pb-2 text-center">{t('ack.unsigned')}</th>
                    <th className="pb-2 text-center">{t('ack.overdueCount')}</th>
                    <th className="pb-2 text-start w-32">{t('ack.rate')}</th>
                    <th className="pb-2 text-end"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.by_policy.map((p) => (
                    <tr
                      key={p.policy_id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td
                        className="py-3 pe-4 font-medium text-slate-900 dark:text-white max-w-xs truncate"
                        title={p.policy_title}
                      >
                        {p.policy_title}
                      </td>
                      <td className="py-3 text-center text-emerald-600 dark:text-emerald-400 font-semibold">
                        {p.acknowledged}
                      </td>
                      <td className="py-3 text-center text-slate-500">{p.pending}</td>
                      <td className="py-3 text-center">
                        {p.overdue > 0 ? (
                          <span className="text-red-600 dark:text-red-400 font-semibold">
                            {p.overdue}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-2">
                          <ProgressBar rate={p.rate} className="flex-1" />
                          <span
                            className={`text-xs font-bold w-8 text-right ${rateTextColor(p.rate)}`}
                          >
                            {p.rate}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 text-end">
                        <button
                          onClick={() => handleSendReminders(p.policy_id)}
                          disabled={!!sendingReminders || p.pending === 0}
                          title={t('ack.sendReminderFor')}
                          className="rounded p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 disabled:opacity-40 transition"
                        >
                          {sendingReminders === p.policy_id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Bell className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PageCard>
        )}

        {/* By department table */}
        {stats.by_department.length > 0 && (
          <PageCard title={t('ack.byDepartment')}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="pb-2 text-start">{t('ack.department')}</th>
                    <th className="pb-2 text-center">{t('ack.totalUsers')}</th>
                    <th className="pb-2 text-center">{t('ack.signed')}</th>
                    <th className="pb-2 text-start w-36">{t('ack.rate')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.by_department.map((d) => (
                    <tr
                      key={d.department_id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 pe-4 font-medium text-slate-900 dark:text-white">
                        {d.department_name}
                      </td>
                      <td className="py-3 text-center text-slate-600 dark:text-slate-300">
                        {d.total_users}
                      </td>
                      <td className="py-3 text-center text-emerald-600 dark:text-emerald-400 font-semibold">
                        {d.acknowledged_users}
                      </td>
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-2">
                          <ProgressBar rate={d.rate} className="flex-1" />
                          <span
                            className={`text-xs font-bold w-8 text-right ${rateTextColor(d.rate)}`}
                          >
                            {d.rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PageCard>
        )}

        {/* Overdue list */}
        {stats.overdue_count > 0 ? (
          <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-red-200 dark:border-red-800">
              <h3 className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300">
                <AlertTriangle className="h-5 w-5" />
                {stats.overdue_count} {t('ack.overdueEmployees')}
              </h3>
              <button
                onClick={() => handleSendReminders(null)}
                disabled={!!sendingReminders}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700 disabled:opacity-50 transition"
              >
                {sendingReminders === 'all' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                {t('ack.sendReminders')}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-red-100/60 dark:bg-red-900/30 text-xs font-semibold text-red-700 dark:text-red-300 uppercase tracking-wide">
                    <th className="px-5 py-2 text-start">{t('ack.employee')}</th>
                    <th className="px-5 py-2 text-start">{t('ack.department')}</th>
                    <th className="px-5 py-2 text-start">{t('ack.policyName')}</th>
                    <th className="px-5 py-2 text-start">{t('ack.dueDate')}</th>
                    <th className="px-5 py-2 text-start">{t('ack.email')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-100 dark:divide-red-900/40">
                  {stats.overdue_list.map((u) => (
                    <tr
                      key={`${u.user_id}-${u.ack_id}`}
                      className="hover:bg-red-100/50 dark:hover:bg-red-900/20 transition"
                    >
                      <td className="px-5 py-2.5 font-medium text-red-900 dark:text-red-100">
                        {u.full_name}
                      </td>
                      <td className="px-5 py-2.5 text-red-700 dark:text-red-300">{u.department}</td>
                      <td
                        className="px-5 py-2.5 text-red-700 dark:text-red-300 max-w-xs truncate"
                        title={u.policy_title}
                      >
                        {u.policy_title}
                      </td>
                      <td className="px-5 py-2.5 text-red-700 dark:text-red-300 font-mono text-xs">
                        {u.due_date ?? '—'}
                      </td>
                      <td className="px-5 py-2.5 text-red-600 dark:text-red-400 text-xs">
                        {u.email}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 px-5 py-4 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {t('ack.noOverdue')}
            </p>
          </div>
        )}
      </div>

      {/* ── Offscreen ReportShell — captured by useReportPDFExport ─────────── */}
      {stats && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
        >
          <AcknowledgmentReportShell ref={reportRef} stats={stats} />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Acknowledgment report                                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */
const ackRateColor = (rate) =>
  rate >= 80
    ? reportTheme.colors.status.success
    : rate >= 50
      ? reportTheme.colors.status.warning
      : reportTheme.colors.status.danger;

const AcknowledgmentReportShell = React.forwardRef(function AcknowledgmentReportShell(
  { stats },
  ref
) {
  const today = new Date().toISOString().slice(0, 10);
  const byPolicy = stats.by_policy || [];

  return (
    <ReportShell
      ref={ref}
      orgName="Suhail"
      confidentialLabel="CONFIDENTIAL"
      cover={{
        title: 'Policy Acknowledgment Report',
        titleAr: 'تقرير إقرارات السياسات',
        subtitle: `${stats.total_acknowledged} / ${stats.total_acks} acknowledged`,
        infoRows: [
          ['Total Users', String(stats.total_users)],
          ['Published Policies', String(stats.published_policies)],
          ['Overall Acknowledgment Rate', `${stats.overall_rate}%`],
          ['Signed / Requested', `${stats.total_acknowledged} / ${stats.total_acks}`],
          ['Overdue Acknowledgments', String(stats.overdue_count)],
          ['Generated At', today],
          ['Classification', 'Confidential'],
        ],
      }}
    >
      <SectionHeader title="Headline Metrics" subtitle="Coverage at a glance" />
      <KpiGrid
        columns={4}
        items={[
          {
            label: 'Total Users',
            value: stats.total_users,
            color: reportTheme.colors.brand.blue,
            bg: reportTheme.colors.status.infoBg,
          },
          {
            label: 'Published Policies',
            value: stats.published_policies,
            color: reportTheme.colors.brand.navy,
          },
          {
            label: 'Overall Rate',
            value: `${stats.overall_rate}%`,
            color: ackRateColor(stats.overall_rate),
            sub: `${stats.total_acknowledged} / ${stats.total_acks}`,
          },
          {
            label: 'Overdue',
            value: stats.overdue_count,
            color:
              stats.overdue_count > 0
                ? reportTheme.colors.status.danger
                : reportTheme.colors.status.success,
            bg:
              stats.overdue_count > 0
                ? reportTheme.colors.status.dangerBg
                : reportTheme.colors.status.successBg,
          },
        ]}
      />

      {byPolicy.length > 0 && (
        <>
          <SectionHeader
            title="By Policy"
            subtitle={`${byPolicy.length} published policy${byPolicy.length === 1 ? '' : ' / policies'}`}
          />
          <DataTable
            headers={[
              { label: 'Policy' },
              { label: 'Signed', align: 'center', width: 80 },
              { label: 'Unsigned', align: 'center', width: 80 },
              { label: 'Overdue', align: 'center', width: 80 },
              { label: 'Rate', align: 'center', width: 90 },
            ]}
            rows={byPolicy.map((p) => [
              { value: p.policy_title, color: reportTheme.colors.brand.navy },
              {
                value: p.acknowledged,
                align: 'center',
                color: reportTheme.colors.status.success,
              },
              { value: p.pending, align: 'center', color: reportTheme.colors.text.muted },
              p.overdue > 0
                ? {
                    value: p.overdue,
                    badge: true,
                    bg: reportTheme.colors.status.dangerBg,
                    color: reportTheme.colors.status.dangerFg,
                  }
                : { value: '—', align: 'center', color: reportTheme.colors.text.faint },
              {
                value: `${p.rate}%`,
                badge: true,
                bg: ackRateColor(p.rate) + '22',
                color: ackRateColor(p.rate),
              },
            ])}
          />
        </>
      )}
    </ReportShell>
  );
});
