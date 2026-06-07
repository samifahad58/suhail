import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, AlertTriangle, FileWarning, CalendarClock, ExternalLink } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { vendorAPI } from '../../services/vendorAPI';

const CRIT_COLORS = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-emerald-400',
};

export default function TPRMWidget() {
  const { t } = useUI();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vendorAPI
      .getVendorStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-6 dark:border-slate-700 dark:bg-slate-900/70">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-20 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const critDistribution = stats.by_criticality || {};
  const total = stats.total_vendors || 0;
  const barSegments = ['critical', 'high', 'medium', 'low'].filter((k) => critDistribution[k] > 0);

  const cards = [
    {
      label: t('tprm.widget.critical', 'Critical Vendors'),
      value: stats.critical_vendors || 0,
      icon: AlertTriangle,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
      show: true,
    },
    {
      label: t('tprm.widget.overdueReviews', 'Overdue Reviews'),
      value: stats.overdue_reviews || 0,
      icon: CalendarClock,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      show: stats.overdue_reviews > 0,
    },
    {
      label: t('tprm.widget.openFindings', 'Open Findings'),
      value: stats.open_findings || 0,
      icon: FileWarning,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      show: stats.open_findings > 0,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 shadow-lg shadow-slate-200/60 ring-1 ring-slate-100/60 dark:border-slate-700/70 dark:bg-slate-900/70 dark:shadow-black/20 dark:ring-slate-800/70">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700/50">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-sky-500" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t('tprm.widget.title', 'Third-Party Risk')}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => navigate('/vendors')}
          className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
        >
          {t('tprm.widget.viewAll', 'View all')}
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        {/* Metric cards */}
        <div className="grid grid-cols-3 gap-3">
          {cards
            .filter((c) => c.show)
            .map((c) => (
              <div key={c.label} className={`flex flex-col items-center rounded-xl p-3 ${c.bg}`}>
                <c.icon className={`h-5 w-5 ${c.color}`} />
                <span className={`mt-1 text-2xl font-bold ${c.color}`}>{c.value}</span>
                <span className="mt-0.5 text-center text-[11px] leading-tight text-slate-600 dark:text-slate-300">
                  {c.label}
                </span>
              </div>
            ))}
        </div>

        {/* Criticality distribution bar */}
        {total > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t('tprm.widget.distribution', 'Criticality Distribution')}</span>
              <span>
                {total} {t('tprm.widget.vendors', 'vendors')}
              </span>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              {barSegments.map((key) => {
                const count = critDistribution[key] || 0;
                const pct = (count / total) * 100;
                return (
                  <div
                    key={key}
                    className={`${CRIT_COLORS[key]} transition-all`}
                    style={{ width: `${pct}%` }}
                    title={`${t(`vendors.criticality.${key}`, key)}: ${count}`}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
              {barSegments.map((key) => (
                <span key={key} className="flex items-center gap-1">
                  <span className={`inline-block h-2 w-2 rounded-full ${CRIT_COLORS[key]}`} />
                  {t(`vendors.criticality.${key}`, key)} ({critDistribution[key]})
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Contracts expiring soon — only if there are any */}
        {stats.expiring_contracts_30 > 0 && (
          <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/50 px-4 py-2 dark:border-amber-700/40 dark:bg-amber-900/10">
            <CalendarClock className="h-4 w-4 text-amber-500" />
            <span className="text-sm text-amber-700 dark:text-amber-300">
              {stats.expiring_contracts_30}{' '}
              {t('tprm.widget.contractsExpiring', 'contracts expiring within 30 days')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
