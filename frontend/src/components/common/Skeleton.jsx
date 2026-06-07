/**
 * Skeleton — T-601
 * Atomic skeleton components for consistent pulse-loading states across CRMS.
 * All components support light + dark mode via Tailwind.
 */

/* ── atom ── */
export function SkeletonBox({ className = '' }) {
  return <div className={`animate-pulse rounded bg-slate-200 dark:bg-slate-700 ${className}`} />;
}

/* ── text line ── */
export function SkeletonText({ className = '' }) {
  return <SkeletonBox className={`h-4 ${className}`} />;
}

/* ── circle (icon / avatar) ── */
export function SkeletonAvatar({ className = '' }) {
  return <SkeletonBox className={`rounded-full ${className}`} />;
}

/* ── small pill badge ── */
export function SkeletonBadge({ className = '' }) {
  return <SkeletonBox className={`h-5 w-16 rounded-full ${className}`} />;
}

/* ── button shape ── */
export function SkeletonButton({ className = '' }) {
  return <SkeletonBox className={`h-9 rounded-lg ${className}`} />;
}

/* ── KPI stat card ── */
export function SkeletonKpi() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-9 w-20" />
          <SkeletonBox className="h-3 w-16" />
        </div>
        <SkeletonBox className="h-12 w-12 rounded-xl" />
      </div>
    </div>
  );
}

/* ── generic content card ── */
export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div
      className={`space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700/60 dark:bg-slate-900/60 ${className}`}
    >
      <SkeletonBox className="h-5 w-40" />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonText key={i} className={i % 2 === 0 ? 'w-full' : 'w-4/5'} />
      ))}
    </div>
  );
}

/* ── table skeleton ── */
export function SkeletonTable({ rows = 5, columns = 5 }) {
  return (
    <div className="space-y-1">
      {/* Header */}
      <div className="flex gap-3 px-4 py-2">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonBox key={i} className="h-3 flex-1" style={i === 0 ? { maxWidth: '6rem' } : {}} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="flex items-center gap-3 rounded-lg border border-slate-100 px-4 py-3 dark:border-slate-800"
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <SkeletonBox
              key={colIdx}
              className="h-4 flex-1"
              style={
                colIdx === 0
                  ? { maxWidth: '8rem' }
                  : colIdx === columns - 1
                    ? { maxWidth: '5rem' }
                    : {}
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ── chart area placeholder ── */
export function SkeletonChart({ height = 'h-52', className = '' }) {
  return (
    <div
      className={`${height} animate-pulse overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 ${className}`}
    >
      {/* Fake bars to give visual shape */}
      <div className="flex h-full items-end gap-2 px-6 pb-4">
        {[55, 70, 45, 85, 60, 90, 50].map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-slate-200 dark:bg-slate-700"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/* ── label + input form field ── */
export function SkeletonFormField() {
  return (
    <div className="space-y-1.5">
      <SkeletonBox className="h-3.5 w-28" />
      <SkeletonBox className="h-10 w-full rounded-lg" />
    </div>
  );
}
