/* eslint-disable react-refresh/only-export-components */
// Sub-components for StrategyPage (excluding ObjectiveModal — see ObjectiveModal.jsx)
import { useState } from 'react';
import { Shield, TrendingUp, Pencil, Trash2, Loader2, X, Save } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useUI } from '../../context/useUI';

// ── helpers ────────────────────────────────────────────────────────────────────

export const STATUS_STYLES = {
  on_track: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  at_risk: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  behind: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
};

export const PRIORITY_STYLES = {
  high: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400',
  medium: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
  low: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
};

export const PROGRESS_COLORS = {
  on_track: '#10b981',
  at_risk: '#f59e0b',
  behind: '#ef4444',
  completed: '#3b82f6',
};

// ── KpiCard ────────────────────────────────────────────────────────────────────

export function KpiCard({ icon: Icon, color, value, label, loading }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
  };
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
      <div className={`flex-shrink-0 p-2.5 rounded-xl ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        {loading ? (
          <div className="h-7 w-12 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        ) : (
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

// ── ProgressModal (quick update) ──────────────────────────────────────────────

export function ProgressModal({ obj, onSave, onClose, saving }) {
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';
  const [progress, setProgress] = useState(obj.progress ?? 0);
  const [status, setStatus] = useState(obj.status ?? 'on_track');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ progress: Number(progress), status });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-2xl"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={16} className="text-sky-500" />
            {t('strategyPage.updateProgress')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 truncate">{obj.title}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('strategyPage.progressField')}:{' '}
              <span className="text-sky-600 font-bold">{progress}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              className="w-full accent-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t('strategyPage.statusField')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500"
            >
              <option value="on_track">{t('strategyPage.statusOnTrack')}</option>
              <option value="at_risk">{t('strategyPage.statusAtRisk')}</option>
              <option value="behind">{t('strategyPage.statusBehind')}</option>
              <option value="completed">{t('strategyPage.statusCompleted')}</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── DeleteConfirm ──────────────────────────────────────────────────────────────

export function DeleteConfirm({ obj, onConfirm, onClose, deleting }) {
  const { t } = useUI();
  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm p-6 border dark:border-slate-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="h-5 w-5 text-red-500" />
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {t('strategyPage.confirmDelete')}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          {t('strategyPage.confirmDeleteMsg').replace('{title}', obj.title)}
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── ObjectiveCard ──────────────────────────────────────────────────────────────

export function ObjectiveCard({ obj, onEdit, onDelete, onUpdateProgress }) {
  const { t } = useUI();
  const statusStyle = STATUS_STYLES[obj.status] ?? STATUS_STYLES.on_track;
  const priorityStyle = PRIORITY_STYLES[obj.priority] ?? PRIORITY_STYLES.medium;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80">
      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <Shield className="h-4 w-4 text-sky-500 dark:text-sky-400 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyle}`}
              >
                {obj.status_display}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityStyle}`}
              >
                {obj.priority_display}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {obj.title}
            </h3>
          </div>
          <div className="flex gap-0.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => onUpdateProgress(obj)}
              title={t('strategyPage.updateProgress')}
              className="p-1 rounded hover:bg-sky-100 dark:hover:bg-sky-900/30 text-sky-500"
            >
              <TrendingUp size={13} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(obj)}
              title={t('common.edit')}
              className="p-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-500"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(obj)}
              title={t('common.delete')}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {obj.description && (
          <p className="text-[13px] text-slate-600 dark:text-slate-300 line-clamp-2">
            {obj.description}
          </p>
        )}

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">{t('strategyPage.progress')}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {obj.progress}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${obj.progress}%`,
                backgroundColor: PROGRESS_COLORS[obj.status] ?? '#3b82f6',
              }}
            />
          </div>
        </div>

        {obj.kpis && obj.kpis.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {obj.kpis.slice(0, 3).map((kpi, i) => (
              <span
                key={i}
                className="inline-flex rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300"
              >
                {kpi}
              </span>
            ))}
            {obj.kpis.length > 3 && (
              <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[10px] text-slate-400">
                +{obj.kpis.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
        {obj.owner_name && (
          <span>
            {t('strategyPage.owner')}{' '}
            <span className="text-slate-600 dark:text-slate-300">{obj.owner_name}</span>
          </span>
        )}
        {obj.target_date && (
          <span>
            {t('strategyPage.targetDate')}{' '}
            <span className="text-slate-600 dark:text-slate-300">{obj.target_date}</span>
          </span>
        )}
        {obj.related_risks_count > 0 && (
          <span className="text-slate-400">
            {`${obj.related_risks_count} ${t('strategyPage.risks')}`}
          </span>
        )}
      </div>
    </div>
  );
}

// ── ProgressChart ──────────────────────────────────────────────────────────────

export function ProgressChart({ objectives, t }) {
  if (!objectives.length) return null;
  const data = objectives.map((o) => ({
    name: o.title.length > 20 ? o.title.slice(0, 18) + '…' : o.title,
    progress: o.progress,
    fill: PROGRESS_COLORS[o.status] ?? '#3b82f6',
  }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(value) => [`${value}%`, t('strategyPage.progress')]}
          contentStyle={{ fontSize: 12 }}
        />
        <Bar dataKey="progress" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
