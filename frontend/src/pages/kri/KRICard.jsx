/* eslint-disable react-refresh/only-export-components */
// KRICard, ThresholdBar, MiniChart for KRIDashboardPage
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { LineChart, Line, YAxis, ReferenceLine, ResponsiveContainer } from 'recharts';

export const STATUS_COLORS = {
  green: {
    border: 'border-green-500',
    bg: 'bg-green-50 dark:bg-green-900/20',
    dot: 'bg-green-500',
    text: 'text-green-700 dark:text-green-300',
  },
  yellow: {
    border: 'border-yellow-500',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    dot: 'bg-yellow-500',
    text: 'text-yellow-700 dark:text-yellow-300',
  },
  red: {
    border: 'border-red-500',
    bg: 'bg-red-50 dark:bg-red-900/20',
    dot: 'bg-red-500',
    text: 'text-red-700 dark:text-red-300',
  },
  none: {
    border: 'border-gray-300 dark:border-gray-600',
    bg: 'bg-gray-50 dark:bg-gray-800',
    dot: 'bg-gray-400',
    text: 'text-gray-500',
  },
};

const TREND_ICONS = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

function ThresholdBar({ kri }) {
  const max = Math.max(kri.threshold_red * 1.3, kri.current_value || 0, 1);
  const greenPct = (kri.threshold_green / max) * 100;
  const yellowPct = ((kri.threshold_yellow - kri.threshold_green) / max) * 100;
  const redPct = ((kri.threshold_red - kri.threshold_yellow) / max) * 100;
  const valuePct = ((kri.current_value || 0) / max) * 100;

  return (
    <div className="relative mb-3">
      <div className="flex h-3 rounded-full overflow-hidden">
        <div style={{ width: `${Math.max(greenPct, 0)}%` }} className="bg-green-400" />
        <div style={{ width: `${Math.max(yellowPct, 0)}%` }} className="bg-yellow-400" />
        <div style={{ width: `${Math.max(redPct, 0)}%` }} className="bg-red-400" />
        <div className="flex-1 bg-red-600" />
      </div>
      {kri.current_value != null && (
        <div
          className="absolute top-0 h-5 w-0.5 bg-black dark:bg-white"
          style={{ left: `${Math.min(valuePct, 100)}%`, marginTop: '-4px' }}
        />
      )}
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>{kri.threshold_green}</span>
        <span>{kri.threshold_yellow}</span>
        <span>{kri.threshold_red}</span>
      </div>
    </div>
  );
}

function MiniChart({ measurements, thresholds }) {
  if (!measurements?.length) return null;
  return (
    <div className="h-16 mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={measurements}>
          <YAxis hide domain={['auto', 'auto']} />
          <ReferenceLine y={thresholds.threshold_yellow} stroke="#eab308" strokeDasharray="3 3" />
          <ReferenceLine y={thresholds.threshold_red} stroke="#dc2626" strokeDasharray="3 3" />
          <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function KRICard({ kri, onRecordMeasurement, onViewHistory, onEdit, t }) {
  const colors = STATUS_COLORS[kri.current_status] || STATUS_COLORS.none;
  const TrendIcon = TREND_ICONS[kri.trend] || Minus;

  return (
    <div
      className={`rounded-xl border-2 p-4 transition-shadow hover:shadow-lg ${colors.border} ${colors.bg}`}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-900 dark:text-white truncate">{kri.name}</h4>
          <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{kri.risk_title}</p>
        </div>
        <div className="flex items-center gap-2 ms-2">
          <TrendIcon className={`h-4 w-4 ${colors.text}`} />
          <div className={`w-3 h-3 rounded-full ${colors.dot}`} />
        </div>
      </div>

      <div className="text-center my-4">
        <p className="text-3xl font-bold text-slate-900 dark:text-white">
          {kri.current_value != null ? kri.current_value : '—'}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {kri.unit_display} • {kri.frequency_display}
        </p>
      </div>

      <ThresholdBar kri={kri} />
      <MiniChart measurements={kri.recent_measurements} thresholds={kri} />

      <div className="flex gap-2 mt-3">
        <button
          onClick={() => onRecordMeasurement(kri)}
          className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition"
        >
          {t('kri.recordMeasurement')}
        </button>
        <button
          onClick={() => onViewHistory(kri)}
          className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        >
          {t('kri.history')}
        </button>
        <button
          onClick={() => onEdit(kri)}
          className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        >
          {t('common.edit')}
        </button>
      </div>
    </div>
  );
}
