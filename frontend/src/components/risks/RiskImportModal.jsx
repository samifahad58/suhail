import React from 'react';
import { X } from 'lucide-react';
import { coerceMaybeNumber } from './riskHelpers';
import { useUI } from '../../context/useUI';

export default function RiskImportModal({
  show,
  onClose,
  importParseError: _importParseError,
  importHeaders,
  importRows,
  importMapping,
  setImportMapping,
  importMode,
  setImportMode,
  importPreviewCount,
  setImportPreviewCount,
  importBusy,
  onImportFile,
  onApply,
}) {
  const { t } = useUI();
  if (!show) return null;

  const FIELD_LABELS = [
    ['riskId', t('riskRegister.importModal.fields.riskId')],
    ['title', t('riskRegister.importModal.fields.title')],
    ['description', t('riskRegister.importModal.fields.description')],
    ['status', t('riskRegister.importModal.fields.status')],
    ['owner', t('riskRegister.importModal.fields.owner')],
    ['asset', t('riskRegister.importModal.fields.asset')],
    ['dueDate', t('riskRegister.importModal.fields.dueDate')],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const file = e.dataTransfer?.files?.[0];
        if (file) onImportFile(file);
      }}
    >
      <div className="flex w-full max-w-5xl max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-700">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('riskRegister.importModal.title')}
            </h2>
            <div className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {t('riskRegister.importModal.dropHint')}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportFile(file);
                e.target.value = '';
              }}
              className="text-sm"
            />
            <select
              value={importMode}
              onChange={(e) => setImportMode(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="merge">{t('riskRegister.importModal.modeMerge')}</option>
              <option value="add">{t('riskRegister.importModal.modeAdd')}</option>
            </select>
          </div>
          {!importHeaders.length ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-6 text-sm text-slate-500 dark:border-slate-700">
              {t('riskRegister.importModal.noFile')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-950">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  {t('riskRegister.importModal.columnMapping')}
                </div>
                <div className="space-y-2">
                  {FIELD_LABELS.map(([key, label]) => (
                    <div key={key} className="grid grid-cols-[140px_1fr] items-center gap-2">
                      <div className="text-sm text-slate-700 dark:text-slate-200">{label}</div>
                      <select
                        value={importMapping?.[key] || ''}
                        onChange={(e) =>
                          setImportMapping((p) => ({ ...(p || {}), [key]: e.target.value }))
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="">{t('riskRegister.importModal.none')}</option>
                        {importHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-950">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t('riskRegister.importModal.preview').replace('{count}', importRows.length)}
                  </div>
                  <select
                    value={importPreviewCount}
                    onChange={(e) => setImportPreviewCount(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {[5, 10, 25].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-start">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                        {importHeaders.slice(0, 8).map((h) => (
                          <th key={h} className="px-3 py-2">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importRows.slice(0, importPreviewCount).map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-slate-100 text-sm dark:border-slate-800"
                        >
                          {importHeaders.slice(0, 8).map((h) => (
                            <td key={h} className="px-3 py-2">
                              {String(coerceMaybeNumber(row?.[h]) ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('riskRegister.importModal.cancel')}
            </button>
            <button
              type="button"
              disabled={importBusy || !importRows.length}
              onClick={onApply}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {importBusy
                ? t('riskRegister.importModal.importing')
                : t('riskRegister.importModal.import')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
