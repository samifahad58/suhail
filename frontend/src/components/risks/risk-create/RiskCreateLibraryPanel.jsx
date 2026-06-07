import React from 'react';
import { BookOpen } from 'lucide-react';
import { useUI } from '../../../context/useUI';

export default function RiskCreateLibraryPanel({
  riskLibrary,
  librarySearch,
  setLibrarySearch,
  libraryTaxonomyFilter,
  setLibraryTaxonomyFilter,
  modalFormData,
  setModalFormData,
  onLibrarySelect,
}) {
  const { t } = useUI();
  return (
    <div className="rounded-xl border-2 border-sky-200 bg-sky-50 p-4 dark:border-sky-800 dark:bg-sky-950/30">
      <div className="flex items-center gap-2 mb-3">
        <BookOpen className="h-5 w-5 text-sky-600 dark:text-sky-400" />
        <h3 className="text-lg font-semibold text-sky-900 dark:text-sky-100">
          {t('riskRegister.library.title')}
        </h3>
      </div>

      {/* Search + Filter row */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          type="text"
          placeholder={t('riskRegister.library.searchPlaceholder')}
          value={librarySearch}
          onChange={(e) => setLibrarySearch(e.target.value)}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        />
        <select
          value={libraryTaxonomyFilter}
          onChange={(e) => setLibraryTaxonomyFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        >
          <option value="">{t('riskRegister.library.allTaxonomies')}</option>
          {[...new Set(riskLibrary.map((i) => i.risk_taxonomy).filter(Boolean))].map((tax) => (
            <option key={tax} value={tax}>
              {tax}
            </option>
          ))}
        </select>
      </div>

      {/* Library table */}
      <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
        <table className="min-w-full text-xs">
          <thead className="sticky top-0 bg-sky-100 dark:bg-sky-900">
            <tr>
              <th className="px-3 py-2 text-start font-semibold text-sky-800 dark:text-sky-200 w-1/5">
                {t('riskRegister.library.cols.taxonomy')}
              </th>
              <th className="px-3 py-2 text-start font-semibold text-sky-800 dark:text-sky-200 w-1/5">
                {t('riskRegister.library.cols.tactical')}
              </th>
              <th className="px-3 py-2 text-start font-semibold text-sky-800 dark:text-sky-200 w-1/3">
                {t('riskRegister.library.cols.vulnerability')}
              </th>
              <th className="px-3 py-2 text-start font-semibold text-sky-800 dark:text-sky-200 w-1/4">
                {t('riskRegister.library.cols.scenario')}
              </th>
            </tr>
          </thead>
          <tbody>
            {riskLibrary
              .filter((item) => {
                const q = librarySearch.toLowerCase();
                const matchesSearch =
                  !q ||
                  (item.risk_taxonomy || '').toLowerCase().includes(q) ||
                  (item.tactical_risk || '').toLowerCase().includes(q) ||
                  (item.vulnerability || '').toLowerCase().includes(q) ||
                  (item.risk_scenario || '').toLowerCase().includes(q);
                const matchesTaxonomy =
                  !libraryTaxonomyFilter || item.risk_taxonomy === libraryTaxonomyFilter;
                return matchesSearch && matchesTaxonomy;
              })
              .map((item) => {
                const isSelected = String(modalFormData.libraryReference) === String(item.id);
                return (
                  <tr
                    key={item.id}
                    onClick={() => onLibrarySelect(String(item.id))}
                    className={`cursor-pointer border-b border-slate-100 dark:border-slate-700 transition-colors ${
                      isSelected
                        ? 'bg-sky-200 dark:bg-sky-800'
                        : 'hover:bg-sky-50 dark:hover:bg-sky-900/40'
                    }`}
                  >
                    <td className="px-3 py-2 align-top font-medium text-sky-700 dark:text-sky-300">
                      {item.risk_taxonomy || '—'}
                    </td>
                    <td className="px-3 py-2 align-top text-slate-700 dark:text-slate-300">
                      {item.tactical_risk || '—'}
                    </td>
                    <td className="px-3 py-2 align-top text-slate-600 dark:text-slate-400 whitespace-pre-wrap line-clamp-3">
                      {item.vulnerability || '—'}
                    </td>
                    <td className="px-3 py-2 align-top text-slate-600 dark:text-slate-400 line-clamp-3">
                      {item.risk_scenario || '—'}
                    </td>
                  </tr>
                );
              })}
            {riskLibrary.filter((item) => {
              const q = librarySearch.toLowerCase();
              const matchesSearch =
                !q ||
                (item.risk_taxonomy || '').toLowerCase().includes(q) ||
                (item.tactical_risk || '').toLowerCase().includes(q) ||
                (item.vulnerability || '').toLowerCase().includes(q) ||
                (item.risk_scenario || '').toLowerCase().includes(q);
              const matchesTaxonomy =
                !libraryTaxonomyFilter || item.risk_taxonomy === libraryTaxonomyFilter;
              return matchesSearch && matchesTaxonomy;
            }).length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-3 py-4 text-center text-slate-500 dark:text-slate-400"
                >
                  {t('riskRegister.library.noMatch')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalFormData.library_source && (
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-100 px-3 py-2 dark:border-sky-700 dark:bg-sky-900/40">
          <span className="text-sky-600 dark:text-sky-400">✓</span>
          <div className="text-xs text-sky-800 dark:text-sky-200">
            <span className="font-semibold">
              {modalFormData.risk_taxonomy && modalFormData.tactical_risk
                ? `${modalFormData.risk_taxonomy} — ${modalFormData.tactical_risk}`
                : `${t('riskRegister.library.itemPrefix')}${modalFormData.library_source}`}
            </span>{' '}
            {t('riskRegister.library.autoFilledNote')}
          </div>
          <button
            type="button"
            onClick={() =>
              setModalFormData((prev) => ({
                ...prev,
                library_source: '',
                libraryReference: '',
                risk_taxonomy: '',
                tactical_risk: '',
                tacticalRisk: '',
                vulnerability: '',
                risk_scenario: '',
              }))
            }
            className="ms-auto text-sky-500 hover:text-sky-700 dark:text-sky-400"
            title={t('riskRegister.library.clearSelection')}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
