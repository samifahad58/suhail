import { useEffect } from 'react';
import { PageCard } from '../../components/ui';

/* ── Toast ── */
export function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div
      className={`fixed bottom-6 end-6 z-[9999] flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium ${type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
    >
      {message}
    </div>
  );
}

/* ── Stat Card ── */
export function StatCard({ label, value, color, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex items-center gap-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

/* ── Progress Bar ── */
export function ProgressBar({ progress }) {
  const pct = progress?.progress_pct ?? 0;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
      <div className="flex justify-between mb-2">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">تقدم التدقيق</span>
        <span className="text-sm font-bold text-slate-900 dark:text-white">
          {progress?.assessed ?? 0}/{progress?.total ?? 0} ({pct}%)
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
        <div
          className="h-4 rounded-full bg-blue-600 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ── Domain Progress ── */
export function DomainProgress({ domains }) {
  if (!domains?.length) return null;
  return (
    <PageCard title="التقدم حسب المجال">
      <div className="space-y-3">
        {domains.map((d, i) => (
          <div key={i}>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-slate-700 dark:text-slate-200">{d.domain}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {d.assessed}/{d.total} ({d.progress_pct}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-emerald-500 transition-all"
                style={{ width: `${d.progress_pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </PageCard>
  );
}
