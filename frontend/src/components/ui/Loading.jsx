import React from 'react';
import { useUI } from '../../context/useUI';

/**
 * LoadingSpinner - Consistent loading component across CRMS
 * Provides multiple sizes and variants for different use cases
 */
export function LoadingSpinner({ size = 'md', variant = 'default', className = '', text = '' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12',
  };

  const variants = {
    default: 'text-blue-600 dark:text-blue-400',
    white: 'text-white',
    subtle: 'text-slate-400 dark:text-slate-600',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="flex flex-col items-center gap-2">
        <svg
          className={`animate-spin ${sizes[size]} ${variants[variant]}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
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
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 0144 12a8 8 0 00-8 8v0c5.523 0 10-4.477 10-9.709z"
          />
        </svg>
        {text && <span className="text-sm text-slate-600 dark:text-slate-400 mt-2">{text}</span>}
      </div>
    </div>
  );
}

/**
 * PageLoading - Full page loading state with skeleton
 */
export function PageLoading() {
  const { t } = useUI();
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-4">
          {/* Header Skeleton */}
          <div className="space-y-2">
            <div className="h-6 w-40 animate-pulse rounded-full bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-4 w-64 animate-pulse rounded-full bg-slate-100/80 dark:bg-slate-900/80" />
          </div>

          {/* KPI Cards Skeleton */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50"
              />
            ))}
          </div>

          {/* Content Skeleton */}
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="h-48 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
              <div className="h-48 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
            </div>
          </div>

          {/* Loading Text */}
          <div className="text-center py-8">
            <LoadingSpinner size="lg" text={t('loading.text')} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * CardLoading - Skeleton for card components
 */
export function CardLoading({ lines = 3 }) {
  return (
    <div className="animate-pulse">
      <div className="h-4 bg-slate-200/80 dark:bg-slate-800 rounded w-3/4 mb-3"></div>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3 bg-slate-100/80 dark:bg-slate-900/80 rounded mb-2"></div>
      ))}
    </div>
  );
}

/**
 * TableLoading - Skeleton for table rows
 */
export function TableLoading({ rows = 5, columns = 4 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex gap-4 p-3 border border-slate-200 dark:border-slate-700 rounded-lg"
        >
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div
              key={colIndex}
              className="h-4 bg-slate-100/80 dark:bg-slate-900/80 rounded flex-1 animate-pulse"
            ></div>
          ))}
        </div>
      ))}
    </div>
  );
}
