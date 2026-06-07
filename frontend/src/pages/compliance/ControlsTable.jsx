// Controls table with loading/empty states

export default function ControlsTable({ entriesLoading, filtered, extraKeys, t }) {
  if (entriesLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <svg className="h-7 w-7 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
        {t('controlsLibrary.noResults')}
      </p>
    );
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr
          className="border-b border-slate-200 bg-slate-50 text-start
          dark:border-slate-700 dark:bg-slate-700/50"
        >
          <th
            className="whitespace-nowrap px-4 py-3 text-xs font-semibold
            uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            {t('controlsLibrary.colId')}
          </th>
          <th
            className="px-4 py-3 text-xs font-semibold uppercase tracking-wide
            text-slate-500 dark:text-slate-400"
          >
            {t('controlsLibrary.colTitle')}
          </th>
          <th
            className="px-4 py-3 text-xs font-semibold uppercase tracking-wide
            text-slate-500 dark:text-slate-400"
          >
            {t('controlsLibrary.colDesc')}
          </th>
          <th
            className="whitespace-nowrap px-4 py-3 text-xs font-semibold
            uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            {t('controlsLibrary.colDomain')}
          </th>
          {extraKeys.map((k) => (
            <th
              key={k}
              className="px-4 py-3 text-xs font-semibold uppercase
              tracking-wide text-slate-500 dark:text-slate-400"
            >
              {k}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
        {filtered.map((entry) => (
          <tr
            key={entry.id}
            className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
          >
            <td
              className="whitespace-nowrap px-4 py-3 font-mono text-xs
              font-medium text-blue-600 dark:text-blue-400"
            >
              {entry.control_id || '—'}
            </td>
            <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 max-w-xs">
              {entry.title || '—'}
            </td>
            <td
              className="px-4 py-3 text-slate-600 dark:text-slate-400
              max-w-md whitespace-pre-wrap leading-relaxed"
            >
              {entry.description || '—'}
            </td>
            <td className="whitespace-nowrap px-4 py-3">
              {entry.domain ? (
                <span
                  className="inline-flex rounded-full bg-indigo-100 px-2.5 py-0.5
                  text-xs font-medium text-indigo-700
                  dark:bg-indigo-900/40 dark:text-indigo-300"
                >
                  {entry.domain}
                </span>
              ) : (
                '—'
              )}
            </td>
            {extraKeys.map((k) => (
              <td
                key={k}
                className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-[160px] truncate"
              >
                {String(entry.extra_fields?.[k] ?? '—')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
