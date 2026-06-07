import { useState, useMemo } from 'react';
import { Camera, X, Loader2, AlertTriangle } from 'lucide-react';
import { snapshotAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

export default function TakeSnapshotModal({ onClose, onCreated }) {
  const { t } = useUI();
  const now = new Date();
  const [form, setForm] = useState({
    period: `Q${Math.ceil((now.getMonth() + 1) / 3)}-${now.getFullYear()}`,
    label: '',
    purpose: 'quarterly_review',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const purposeOptions = useMemo(
    () => [
      { value: 'quarterly_review', label: t('riskMaturity.purpose.quarterlyReview') },
      { value: 'annual_review', label: t('riskMaturity.purpose.annualReview') },
      { value: 'external_audit', label: t('riskMaturity.purpose.externalAudit') },
      { value: 'internal_audit', label: t('riskMaturity.purpose.internalAudit') },
      { value: 'ad_hoc', label: t('riskMaturity.purpose.adHoc') },
    ],
    [t]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.period.trim()) {
      setError(t('riskMaturity.modal.periodRequired'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const snapshot = await snapshotAPI.createSnapshot(form);
      onCreated(snapshot);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || t('riskMaturity.error.snapshot'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40">
              <Camera className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('riskMaturity.modal.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('riskMaturity.modal.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('riskMaturity.modal.periodName')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.period}
              onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))}
              placeholder="Q1-2026"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('riskMaturity.modal.versionLabel')}
            </label>
            <input
              type="text"
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('riskMaturity.modal.purpose')}
            </label>
            <select
              value={form.purpose}
              onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            >
              {purposeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {t('riskMaturity.modal.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed py-2.5 text-sm font-medium text-white transition-colors flex items-center justify-center gap-2 shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              {loading ? t('riskMaturity.modal.saving') : t('riskMaturity.modal.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
