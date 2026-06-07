import React from 'react';
import { Filter, Calendar } from 'lucide-react';

const DATE_RANGES = [
  { value: 'last_30', label: 'آخر 30 يومًا' },
  { value: 'last_90', label: 'آخر 90 يومًا' },
  { value: 'year_to_date', label: 'منذ بداية السنة' },
];

export function ReportsFiltersBar({ filters, onChange, departments, criticalities }) {
  const handleChange = (key) => (event) => {
    onChange({ ...filters, [key]: event.target.value });
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm shadow-slate-200/60 ring-1 ring-slate-100/60 backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-black/20 dark:ring-slate-800/80">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
        <Filter className="h-4 w-4 text-sky-500" />
        <span>مرشحات عامة للتقارير</span>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex min-w-[180px] flex-1 flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            النطاق الزمني
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-sm dark:border-slate-700/70 dark:bg-slate-900/70">
            <Calendar className="h-4 w-4 text-slate-400" />
            <select
              value={filters.dateRange}
              onChange={handleChange('dateRange')}
              className="flex-1 border-none bg-transparent text-xs text-slate-700 outline-none dark:text-slate-100"
            >
              {DATE_RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex min-w-[180px] flex-1 flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            الإدارة
          </label>
          <select
            value={filters.department}
            onChange={handleChange('department')}
            className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs text-slate-700 outline-none ring-slate-100 focus:ring-2 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-800"
          >
            {departments.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-[180px] flex-1 flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            أهمية الخطر
          </label>
          <select
            value={filters.criticality}
            onChange={handleChange('criticality')}
            className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs text-slate-700 outline-none ring-slate-100 focus:ring-2 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-800"
          >
            {criticalities.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default ReportsFiltersBar;
