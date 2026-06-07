import React from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import { useUI } from '../../context/useUI';

/**
 * Page-level header: title, subtitle, and action buttons (Import / Export / Add Risk).
 */
export default function RiskHeader({
  setShowImportModal,
  setShowCreateModal,
  exportCsv,
  exportExcel,
}) {
  const { t } = useUI();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          {t('riskRegister.header.title')}
        </h1>

        <div className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {t('riskRegister.header.subtitle')}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowImportModal(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Upload className="h-4 w-4" />
          {t('riskRegister.actions.importCsv')}
        </button>

        <button
          type="button"
          onClick={() => exportCsv()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          {t('riskRegister.actions.exportCsv')}
        </button>

        <button
          type="button"
          onClick={() => exportExcel()}
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
        >
          <Download className="h-4 w-4" />
          {t('riskRegister.actions.exportExcel')}
        </button>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
        >
          <Plus className="h-4 w-4" />
          {t('riskRegister.actions.addRisk')}
        </button>
      </div>
    </div>
  );
}
