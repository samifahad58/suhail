/**
 * PageSkeletons — T-601
 * Page-specific loading skeletons that match the real layout of each page.
 * Import the relevant skeleton and render it instead of a spinner.
 */
import {
  SkeletonBox,
  SkeletonText,
  SkeletonBadge,
  SkeletonKpi,
  SkeletonCard,
  SkeletonTable,
  SkeletonChart,
  SkeletonFormField,
} from './Skeleton';

/* ── shared helpers ── */

function PageHeaderSkeleton({ withAction = false }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBox className="h-7 w-52" />
        <SkeletonBox className="h-4 w-80" />
      </div>
      {withAction && <SkeletonBox className="h-9 w-32 rounded-lg" />}
    </div>
  );
}

function FilterBarSkeleton({ filters = 3 }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {Array.from({ length: filters }).map((_, i) => (
        <SkeletonBox key={i} className="h-9 w-28 rounded-lg" />
      ))}
      <SkeletonBox className="ms-auto h-9 w-32 rounded-lg" />
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   TABLE PAGE SKELETON
   Used by: AuditPlanningPage, AuditFindingsPage, PolicyManagement
   ════════════════════════════════════════════════════════════════════════════ */
export function TablePageSkeleton({ rows = 6, columns = 5, withAction = true }) {
  return (
    <div className="space-y-5">
      <PageHeaderSkeleton withAction={withAction} />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="mb-4 space-y-2">
          <SkeletonBox className="h-5 w-36" />
          <SkeletonBox className="h-3.5 w-60" />
        </div>
        <FilterBarSkeleton filters={3} />
        <div className="mt-4">
          <SkeletonTable rows={rows} columns={columns} />
        </div>
      </div>
    </div>
  );
}

/* ── inline-only table skeleton (for loading inside an existing card) ── */
export function TableInCardSkeleton({ rows = 5, columns = 5 }) {
  return <SkeletonTable rows={rows} columns={columns} />;
}

/* ════════════════════════════════════════════════════════════════════════════
   CARD GRID SKELETON
   Used by: AssetsPage
   ════════════════════════════════════════════════════════════════════════════ */
export function CardGridSkeleton({ cards = 6 }) {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700/60 dark:bg-slate-900/60"
          >
            <div className="flex items-start gap-3">
              <SkeletonBox className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBox className="h-4 w-36" />
                <div className="flex gap-2">
                  <SkeletonBadge />
                  <SkeletonBadge className="w-12" />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="space-y-1">
                      <SkeletonBox className="h-3 w-4" />
                      <SkeletonBox className="h-4 w-8" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   HEATMAP SKELETON
   Used by: HeatmapPage
   ════════════════════════════════════════════════════════════════════════════ */
export function HeatmapSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonKpi key={i} />
        ))}
      </div>
      {/* Heatmap grid placeholder */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
        <SkeletonBox className="mb-4 h-5 w-40" />
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 25 }).map((_, i) => (
            <SkeletonBox key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   LIBRARY SKELETON
   Used by: LibraryPage
   ════════════════════════════════════════════════════════════════════════════ */
export function LibrarySkeleton({ rows = 8 }) {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
        <FilterBarSkeleton filters={2} />
        <div className="mt-4 space-y-2">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-lg border border-slate-100 px-4 py-3 dark:border-slate-800"
            >
              <SkeletonBox className="h-4 w-6 rounded" />
              <SkeletonBox className="h-4 flex-1" />
              <SkeletonBadge />
              <SkeletonBox className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   AUDIT OVERVIEW SKELETON
   Used by: AuditPage
   ════════════════════════════════════════════════════════════════════════════ */
export function AuditOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonKpi key={i} />
        ))}
      </div>
      {/* Two-column panels */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
          <SkeletonBox className="mb-4 h-5 w-36" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <SkeletonBox className="h-8 w-8 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <SkeletonBox className="h-3.5 w-48" />
                  <SkeletonBox className="h-3 w-28" />
                </div>
                <SkeletonBadge />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
          <SkeletonBox className="mb-4 h-5 w-36" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <SkeletonBox className="h-8 w-8 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <SkeletonBox className="h-3.5 w-44" />
                  <SkeletonBox className="h-3 w-24" />
                </div>
                <SkeletonBadge className="w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   CHART PAGE SKELETON
   Used by: TrendAnalyticsPage
   ════════════════════════════════════════════════════════════════════════════ */
export function ChartPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header + controls */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-52" />
          <SkeletonBox className="h-4 w-80" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-24 rounded-lg" />
          <SkeletonBox className="h-9 w-28 rounded-lg" />
          <SkeletonBox className="h-9 w-32 rounded-lg" />
        </div>
      </div>
      {/* Summary KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonKpi key={i} />
        ))}
      </div>
      {/* Two chart columns */}
      <div className="grid gap-5 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60"
          >
            <SkeletonBox className="mb-4 h-5 w-36" />
            <SkeletonChart height="h-48" />
          </div>
        ))}
      </div>
      {/* Full-width chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
        <SkeletonBox className="mb-4 h-5 w-36" />
        <SkeletonChart height="h-48" />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   SETTINGS SKELETON
   Used by: SettingsPage
   ════════════════════════════════════════════════════════════════════════════ */
export function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      {/* Tab bar */}
      <div className="flex gap-2">
        {[1, 2, 3].map((i) => (
          <SkeletonBox key={i} className="h-10 w-28 rounded-lg" />
        ))}
      </div>
      {/* Form card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
        <SkeletonBox className="mb-6 h-5 w-44" />
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonFormField key={i} />
          ))}
        </div>
        <SkeletonBox className="mt-6 h-10 w-32 rounded-lg" />
      </div>
    </div>
  );
}
