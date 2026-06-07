import React from 'react';
import { Database } from 'lucide-react';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import { PageCard, SeverityBadge } from '../components/ui';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { CardGridSkeleton } from '../components/common/PageSkeletons';

export default function AssetsPage() {
  const { assets, loading, error, fetchInitialData } = useApp();
  const { t } = useUI();

  if (loading) return <CardGridSkeleton cards={6} />;

  if (error) {
    return <ErrorState message={error} onRetry={fetchInitialData} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('assets.title')}</h2>
        <p className="mt-1 text-slate-500 dark:text-slate-400">{t('assets.subtitle')}</p>
      </div>

      {assets.length === 0 ? (
        <EmptyState title="لا توجد أصول" message="لم يتم تسجيل أي أصول في النظام بعد" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900/50 dark:hover:border-slate-600"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-400">
                  <Database className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 dark:text-white">{asset.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <SeverityBadge value={asset.criticality} />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-700/60 dark:text-slate-400">
                      {asset.category}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">C</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-300">{asset.c}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">I</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-300">{asset.i}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">A</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-300">{asset.a}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
