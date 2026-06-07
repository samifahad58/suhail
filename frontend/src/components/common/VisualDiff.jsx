import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useUI } from '../../context/useUI';

/**
 * VisualDiff — visual before/after diff for AuditLog entries.
 * Props:
 *   oldValues  {object|null} — old_values from AuditLog (already a dict)
 *   newValues  {object|null} — new_values from AuditLog
 *   compact    {boolean}     — show count only (for table rows)
 */
const formatValue = (val) => {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? '✓' : '✗';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
};

// Keys to skip — internal ids, timestamps, noisy fields
const SKIP_KEYS = new Set(['updated_at', 'created_at', 'date', 'last_login', 'password']);

export default function VisualDiff({ oldValues, newValues, compact = false }) {
  const { t } = useUI();

  const changedKeys = useMemo(() => {
    const oldObj = typeof oldValues === 'object' && oldValues !== null ? oldValues : {};
    const newObj = typeof newValues === 'object' && newValues !== null ? newValues : {};
    const allKeys = [...new Set([...Object.keys(oldObj), ...Object.keys(newObj)])];
    return allKeys.filter((key) => {
      if (SKIP_KEYS.has(key)) return false;
      return JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key]);
    });
  }, [oldValues, newValues]);

  if (!oldValues && !newValues) return null;

  if (compact) {
    if (changedKeys.length === 0) return null;
    return (
      <span className="inline-flex items-center gap-1 text-xs text-violet-500 dark:text-violet-400 font-medium">
        <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
        {changedKeys.length} {t('diff.fieldsChanged')}
      </span>
    );
  }

  const oldObj = typeof oldValues === 'object' && oldValues !== null ? oldValues : {};
  const newObj = typeof newValues === 'object' && newValues !== null ? newValues : {};

  if (changedKeys.length === 0) {
    return <p className="text-xs text-slate-400 dark:text-slate-500">{t('diff.noChanges')}</p>;
  }

  return (
    <div className="space-y-2" dir="ltr">
      {changedKeys.map((key) => {
        const oldVal = oldObj[key];
        const newVal = newObj[key];
        const rawLabel = t(`fields.${key}`);
        const label = rawLabel === `fields.${key}` ? key : rawLabel;

        return (
          <div key={key} className="flex items-start gap-2 text-xs">
            {/* Field name */}
            <span
              className="w-36 shrink-0 font-medium text-slate-500 dark:text-slate-400 truncate text-right"
              title={label}
            >
              {label}
            </span>

            <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
              {/* Old value */}
              {oldVal !== undefined && (
                <span
                  className="inline-block max-w-[200px] truncate rounded border border-red-200 bg-red-50 px-2 py-0.5 text-red-700 line-through dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
                  title={formatValue(oldVal)}
                >
                  {formatValue(oldVal)}
                </span>
              )}

              <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />

              {/* New value */}
              {newVal !== undefined && (
                <span
                  className="inline-block max-w-[200px] truncate rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400"
                  title={formatValue(newVal)}
                >
                  {formatValue(newVal)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
