import { ShieldOff, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Forbidden403Page() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 px-4 text-center">
      {/* Icon */}
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 ring-8 ring-red-50 dark:ring-red-900/10">
        <ShieldOff className="h-12 w-12 text-red-500 dark:text-red-400" />
      </div>

      {/* Code */}
      <p className="text-6xl font-extrabold text-red-500 dark:text-red-400 tracking-tight">403</p>

      {/* Title */}
      <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
        غير مصرح لك بالوصول
      </h1>

      {/* Description */}
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        هذه الصفحة محجوزة لمديري النظام فقط. إذا كنت تعتقد أن هذا خطأ، تواصل مع مسؤول النظام.
      </p>

      {/* Divider */}
      <div className="my-8 h-px w-48 bg-slate-200 dark:bg-slate-700" />

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
        >
          <ArrowRight className="h-4 w-4" />
          العودة للوحة التحكم
        </button>
        <button
          onClick={() => navigate(-1)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all"
        >
          الصفحة السابقة
        </button>
      </div>
    </div>
  );
}
