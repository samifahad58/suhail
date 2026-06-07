// FilterPill and KpiCard widgets for GRC Calendar
import { TYPES } from './grcCalendarConfig';

// ── FilterPill ────────────────────────────────────────────────────────────────
export function FilterPill({ typeKey, active, count, onToggle, t }) {
  const cfg = TYPES[typeKey];
  const TypeIcon = cfg.icon;

  return (
    <button
      type="button"
      onClick={() => onToggle(typeKey)}
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition select-none',
        active
          ? `${cfg.bgLight} ${cfg.bgDark} border-current`
          : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 bg-transparent',
      ].join(' ')}
    >
      <TypeIcon className="h-3.5 w-3.5" />
      {t(`calendar.type.${typeKey}`)}
      {count > 0 && (
        <span
          className={[
            'ml-0.5 rounded-full px-1.5 text-[10px] font-bold',
            active ? 'bg-white/60 dark:bg-black/30' : 'bg-slate-200 dark:bg-slate-700',
          ].join(' ')}
        >
          {count}
        </span>
      )}
    </button>
  );
}

// ── KpiCard ───────────────────────────────────────────────────────────────────
export function KpiCard({ label, value, icon: Icon, variant = 'default' }) {
  const variants = {
    default: 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300',
    amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300',
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    violet: 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
  };

  return (
    <div
      className={`flex items-center gap-3 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-700 ${variants[variant]}`}
    >
      <Icon className="h-5 w-5 shrink-0 opacity-70" />
      <div>
        <p className="text-2xl font-bold leading-none">{value}</p>
        <p className="text-[11px] font-medium opacity-70 mt-0.5">{label}</p>
      </div>
    </div>
  );
}
