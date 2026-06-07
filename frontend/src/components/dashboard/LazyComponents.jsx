import React, { Suspense } from 'react';
import { lazyWithRetry } from '../../utils/lazyWithRetry';

// Lazy load dashboard components for better performance
const StatCard = lazyWithRetry(() => import('../components/ui/StatCard'));
const PageCard = lazyWithRetry(() => import('../components/ui/PageCard'));
const ExportButton = lazyWithRetry(() => import('../components/ui/ExportButton'));
const Heatmap = lazyWithRetry(() => import('../components/dashboard/Heatmap'));

// Loading fallback for lazy components
export const DashboardLoading = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-slate-600 dark:text-slate-400">جاري تحميل لوحة التحكم...</p>
    </div>
  </div>
);

// Lazy loaded dashboard components wrapper
export const LazyStatCard = (props) => (
  <Suspense
    fallback={
      <div className="h-24 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
    }
  >
    <StatCard {...props} />
  </Suspense>
);

export const LazyPageCard = (props) => (
  <Suspense
    fallback={
      <div className="h-64 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
    }
  >
    <PageCard {...props} />
  </Suspense>
);

export const LazyExportButton = (props) => (
  <Suspense
    fallback={
      <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-100/80 dark:bg-slate-800/50" />
    }
  >
    <ExportButton {...props} />
  </Suspense>
);

export const LazyHeatmap = (props) => (
  <Suspense
    fallback={
      <div className="h-96 animate-pulse rounded-xl bg-slate-100/80 dark:bg-slate-800/50" />
    }
  >
    <Heatmap {...props} />
  </Suspense>
);

export default {
  StatCard: LazyStatCard,
  PageCard: LazyPageCard,
  ExportButton: LazyExportButton,
  Heatmap: LazyHeatmap,
  DashboardLoading,
};
