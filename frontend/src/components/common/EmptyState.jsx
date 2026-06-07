import React from 'react';

const EmptyState = ({
  title = 'لا توجد بيانات',
  message = 'لم يتم العثور على أي عناصر',
  icon,
  action,
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div
      aria-hidden="true"
      className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 shadow-inner"
    >
      {icon || (
        <svg
          aria-hidden="true"
          className="w-10 h-10 text-slate-400 dark:text-slate-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
      )}
    </div>
    <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1.5">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">{message}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
