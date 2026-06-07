/**
 * AsyncState — wraps a chunk of UI in the four canonical async states:
 *
 *   loading  → render <skeleton/> (or a default 3-row skeleton)
 *   error    → render error message + "إعادة المحاولة" CTA
 *   empty    → render the supplied <emptyComponent/>
 *   ready    → render children (the happy-path content)
 *
 * Colors come from src/lib/design-tokens.ts — no inline color literals.
 * Skeleton row classes are the canonical:
 *     bg-slate-100 dark:bg-slate-800/60 animate-pulse
 *
 * Usage:
 *   <AsyncState
 *     loading={loading}
 *     error={error}
 *     empty={items.length === 0}
 *     onRetry={refresh}
 *     emptyComponent={<MyEmpty/>}
 *   >
 *     <ul>{items.map(...)}</ul>
 *   </AsyncState>
 */
import { AlertCircle, RefreshCw } from 'lucide-react';

export function SkeletonRows({ count = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            {message || 'حدث خطأ غير متوقع'}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              إعادة المحاولة
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AsyncState({
  loading,
  error,
  empty,
  onRetry,
  loadingComponent,
  errorComponent,
  emptyComponent,
  children,
}) {
  if (loading) return loadingComponent ?? <SkeletonRows />;
  if (error) {
    return (
      errorComponent ?? (
        <ErrorState
          message={typeof error === 'string' ? error : error?.message}
          onRetry={onRetry}
        />
      )
    );
  }
  if (empty) return emptyComponent ?? null;
  return children;
}
