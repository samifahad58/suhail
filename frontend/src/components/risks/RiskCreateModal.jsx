import React from 'react';
import { X } from 'lucide-react';
import { useUI } from '../../context/useUI';
import RiskCreateLibraryPanel from './risk-create/RiskCreateLibraryPanel';
import RiskCreateIdentification from './risk-create/RiskCreateIdentification';
import RiskCreateScoring from './risk-create/RiskCreateScoring';
import RiskCreateTreatment from './risk-create/RiskCreateTreatment';

export default function RiskCreateModal({
  show,
  onClose,
  onSubmit,
  onLibrarySelect,
  modalFormData,
  setModalFormData,
  validationErrors,
  setValidationErrors = () => {},
  modalLoading,
  dropdownLoading,
  dropdownError,
  assets,
  riskLibrary,
  librarySearch,
  setLibrarySearch,
  libraryTaxonomyFilter,
  setLibraryTaxonomyFilter,
  users,
  likelihoods,
  impacts,
}) {
  const { t } = useUI();
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex w-full max-w-5xl max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-700">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.createModal.title')}
          </h2>
          <button
            type="button"
            onClick={() => onClose()}
            className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {Object.keys(validationErrors || {}).length > 0 && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
              <p className="font-semibold mb-1">{t('riskRegister.createModal.fixErrors')}</p>
              <ul className="list-disc list-inside space-y-0.5">
                {Object.values(validationErrors).map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={onSubmit}>
            <div className="space-y-6">
              <RiskCreateLibraryPanel
                riskLibrary={riskLibrary}
                librarySearch={librarySearch}
                setLibrarySearch={setLibrarySearch}
                libraryTaxonomyFilter={libraryTaxonomyFilter}
                setLibraryTaxonomyFilter={setLibraryTaxonomyFilter}
                modalFormData={modalFormData}
                setModalFormData={setModalFormData}
                onLibrarySelect={onLibrarySelect}
              />

              <RiskCreateIdentification
                modalFormData={modalFormData}
                setModalFormData={setModalFormData}
                validationErrors={validationErrors}
                setValidationErrors={setValidationErrors}
                dropdownLoading={dropdownLoading}
                dropdownError={dropdownError}
                assets={assets}
              />

              <RiskCreateScoring
                modalFormData={modalFormData}
                setModalFormData={setModalFormData}
                likelihoods={likelihoods}
                impacts={impacts}
              />

              <RiskCreateTreatment
                modalFormData={modalFormData}
                setModalFormData={setModalFormData}
                validationErrors={validationErrors}
                setValidationErrors={setValidationErrors}
                users={users}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 mt-6 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onClose()}
                className="rounded-lg px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t('riskRegister.createModal.cancel')}
              </button>
              <button
                type="submit"
                disabled={modalLoading}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                {modalLoading
                  ? t('riskRegister.createModal.saving')
                  : t('riskRegister.createModal.save')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
