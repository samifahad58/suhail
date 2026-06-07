import { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2 } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

const FIELD_LABELS = {
  title: 'العنوان',
  content: 'المحتوى / الوصف',
  description: 'الوصف',
  policy_type: 'نوع السياسة',
  priority: 'الأولوية',
  version: 'رقم الإصدار',
  status: 'الحالة',
};

function DiffField({ label, oldVal, newVal }) {
  return (
    <div className="mb-4">
      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">{label}</h4>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3">
          <span className="block text-[11px] font-semibold text-red-500 mb-1">الإصدار السابق</span>
          <p className="text-sm text-red-800 dark:text-red-300 line-through whitespace-pre-wrap break-words">
            {oldVal || '(فارغ)'}
          </p>
        </div>
        <div className="rounded-lg border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800 p-3">
          <span className="block text-[11px] font-semibold text-green-500 mb-1">
            الإصدار الجديد
          </span>
          <p className="text-sm text-green-800 dark:text-green-300 whitespace-pre-wrap break-words">
            {newVal || '(فارغ)'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function VersionCompare({ versionA, versionB, onClose }) {
  const { lang } = useUI();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await complianceAPI.compareVersions(versionA.id, versionB.id);
        setResult(data);
      } catch {
        setError('فشل تحميل المقارنة');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [versionA.id, versionB.id]);

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : '—';

  const diffEntries = result ? Object.entries(result.differences || {}) : [];

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-[90] p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-3xl my-8 border dark:border-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-slate-700">
          <div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">مقارنة الإصدارات</h3>
            <p className="text-sm text-slate-400 mt-0.5">
              v{versionA.version_number} ({formatDate(versionA.published_at)}) ← v
              {versionB.version_number} ({formatDate(versionB.published_at)})
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {loading && (
            <div className="flex items-center justify-center py-12 gap-2 text-slate-400">
              <Loader2 className="animate-spin h-5 w-5" />
              <span className="text-sm">جاري تحليل الفروقات…</span>
            </div>
          )}

          {error && <p className="text-center text-sm text-red-500 py-8">{error}</p>}

          {!loading && !error && diffEntries.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
              <p className="font-medium text-slate-700 dark:text-slate-200">الإصداران متطابقان</p>
              <p className="text-sm text-slate-400">لا توجد فروقات بين هذين الإصدارين.</p>
            </div>
          )}

          {!loading && !error && diffEntries.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-4">{diffEntries.length} حقل مختلف</p>
              {diffEntries.map(([field, diff]) => (
                <DiffField
                  key={field}
                  label={FIELD_LABELS[field] || field}
                  oldVal={diff.old}
                  newVal={diff.new}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
