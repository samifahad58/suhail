// ScoreGauge and ThresholdCard display components

export function ScoreGauge({ label, value, max = 25 }) {
  const pct = Math.min(100, (value / max) * 100);
  const acceptPct = pct;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <span className="font-bold text-slate-700 dark:text-slate-200">
          {value} / {max}
        </span>
      </div>
      <div className="relative h-5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
        <div
          className="absolute h-full bg-emerald-400 dark:bg-emerald-500"
          style={{ width: `${acceptPct}%` }}
        />
        <div
          className="absolute h-full bg-red-400 dark:bg-red-500"
          style={{ left: `${acceptPct}%`, right: 0 }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white drop-shadow">
          الحد: {value}
        </span>
      </div>
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>مقبول</span>
        <span>غير مقبول</span>
      </div>
    </div>
  );
}

export function ThresholdCard({ label, limit, current, color = 'blue' }) {
  const exceeded = current !== null && current > limit;
  const colorMap = {
    blue: 'text-blue-600 dark:text-blue-400',
    orange: 'text-orange-600 dark:text-orange-400',
    red: 'text-red-600 dark:text-red-400',
  };
  return (
    <div
      className={`rounded-xl border p-4 ${exceeded ? 'border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-900/20' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
        {exceeded && (
          <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
            تجاوز!
          </span>
        )}
      </div>
      <div className="flex items-end gap-2">
        <span className={`text-2xl font-bold ${colorMap[color]}`}>{limit}</span>
        {current !== null && (
          <span className="text-sm text-slate-400 mb-0.5">الحالي: {current}</span>
        )}
      </div>
    </div>
  );
}
