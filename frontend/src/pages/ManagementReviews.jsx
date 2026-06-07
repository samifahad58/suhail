import React from 'react';
import { PageCard } from '../components/ui';

const REVIEWS = [
  {
    id: 'REV-2026-Q1',
    title: 'مراجعة مخاطر الربع الأول 2026',
    date: '2026-01-15',
    outcome: 'اعتماد عتبة مخاطر جديدة للأصول الحرجة مع رفع بعض الحدود لمواءمة شهية المخاطر.',
  },
  {
    id: 'REV-2025-Q4',
    title: 'مراجعة مخاطر الربع الرابع 2025',
    date: '2025-10-20',
    outcome: 'طلب خطط معالجة إضافية للمخاطر العالية، والاستمرار في مراقبة الاستثناءات المعتمدة.',
  },
  {
    id: 'REV-2025-MID',
    title: 'مراجعة نصف سنوية لبرنامج GRC',
    date: '2025-06-10',
    outcome:
      'تأكيد مواءمة برنامج GRC مع متطلبات NCA، واعتماد خارطة طريق لتحسين الامتثال في مجال المرونة.',
  },
];

export default function ManagementReviewsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">مراجعات الإدارة</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          اجتماعات إدارة عليا لمراجعة وضع المخاطر وشهية المخاطر وفعالية برنامج GRC.
        </p>
      </div>

      <PageCard
        title="سجل مراجعات الإدارة"
        subtitle="توثيق قرارات الإدارة العليا المتعلقة بالمخاطر والامتثال."
      >
        <div className="space-y-3">
          {REVIEWS.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-right shadow-sm shadow-slate-200/60 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-black/10"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {rev.id}
                </span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {rev.title}
                </h3>
                <span className="ms-auto text-xs text-slate-500 dark:text-slate-400">
                  التاريخ: {rev.date}
                </span>
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-300">{rev.outcome}</p>
            </div>
          ))}
        </div>
      </PageCard>
    </div>
  );
}
