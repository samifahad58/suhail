import React from 'react';
import { AlertTriangle, CheckCircle, Zap, Clock } from 'lucide-react';
import Heatmap from './Heatmap';

/**
 * Dashboard – CRMS overview (NFCRM)
 * KPIs, NCA 5×5 Heatmap, and Overdue Actions.
 */
function Dashboard({ risks = [], risksCount, libraryCount, overdueCount = 0 }) {
  const kpis = [
    {
      label: 'المخاطر المفتوحة',
      value: risksCount ?? risks.length,
      icon: AlertTriangle,
      className: 'border-slate-700/50 bg-slate-900/50 text-red-400',
    },
    {
      label: 'نضج الضوابط',
      value: '84%',
      icon: CheckCircle,
      className: 'border-slate-700/50 bg-slate-900/50 text-emerald-400',
    },
    {
      label: 'تهديدات المكتبة',
      value: libraryCount ?? 0,
      icon: Zap,
      className: 'border-slate-700/50 bg-slate-900/50 text-amber-400',
    },
    {
      label: 'إجراءات متأخرة',
      value: overdueCount,
      icon: Clock,
      className: 'border-slate-700/50 bg-slate-900/50 text-orange-400',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, icon, className }) => {
          const Icon = icon;
          return (
            <div
              key={label}
              className={`flex items-center justify-between rounded-xl border p-5 ${className}`}
              role="figure"
              aria-label={`${label}: ${value}`}
            >
              <div>
                <p className="text-sm text-slate-400">{label}</p>
                <p className="text-2xl font-bold text-slate-100">{value}</p>
              </div>
              <Icon className="h-8 w-8 shrink-0 opacity-80" aria-hidden />
            </div>
          );
        })}
      </div>

      <Heatmap risks={risks} className="mt-2" />

      {overdueCount > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-400">
            <Clock className="h-4 w-4" />
            إجراءات متأخرة تتطلب المتابعة
          </h4>
          <p className="text-sm text-slate-300">
            يوجد {overdueCount} عنصر متأخر عن موعد الاستحقاق. يرجى المراجعة من سجل المخاطر.
          </p>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
