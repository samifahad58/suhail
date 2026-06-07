import React, { useEffect, useState } from 'react';
import { Target, AlertCircle } from 'lucide-react';
import { vendorAPI } from '../../../services/vendorAPI';
import { useUI } from '../../../context/useUI';

export default function RiskCreateIdentification({
  modalFormData,
  setModalFormData,
  validationErrors,
  setValidationErrors,
  dropdownLoading,
  dropdownError,
  assets,
}) {
  const { t } = useUI();
  const [vendors, setVendors] = useState([]);
  useEffect(() => {
    vendorAPI
      .getVendors()
      .then((data) => {
        setVendors(Array.isArray(data) ? data : data.results || []);
      })
      .catch(() => {});
  }, []);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
        <Target className="h-5 w-5 text-slate-600 dark:text-slate-400" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          {t('riskRegister.identification.title')}
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.assetLabel')} <span className="text-red-500">*</span>
          </label>

          {dropdownLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600"></div>
              <span className="ms-2 text-slate-600 dark:text-slate-400">
                {t('riskRegister.identification.loadingDropdown')}
              </span>
            </div>
          ) : dropdownError ? (
            <div className="flex items-center justify-center py-8">
              <AlertCircle className="h-5 w-5 text-red-500 me-2" />
              <span className="text-red-600">{dropdownError}</span>
            </div>
          ) : (
            <select
              value={modalFormData.assetId || ''}
              onChange={(e) => {
                setModalFormData((prev) => ({ ...prev, assetId: e.target.value }));
                setValidationErrors((prev) => ({ ...prev, assets: undefined }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-slate-900 bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:bg-slate-800 dark:text-white ${validationErrors.assets ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 dark:border-slate-600'}`}
            >
              <option value="">{t('riskRegister.identification.assetPlaceholder')}</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name}
                </option>
              ))}
            </select>
          )}
          {validationErrors.assets && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{validationErrors.assets}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.relatedVendor')}
          </label>
          <select
            value={modalFormData.vendor || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({ ...prev, vendor: e.target.value || null }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="">{t('riskRegister.identification.noVendor')}</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.name_ar ? `(${v.name_ar})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.riskTitle')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={modalFormData.risk_title || ''}
            onChange={(e) => {
              setModalFormData((prev) => ({ ...prev, risk_title: e.target.value }));
              setValidationErrors((prev) => ({ ...prev, risk_title: undefined }));
            }}
            className={`w-full rounded-lg border px-3 py-2 text-slate-900 placeholder-slate-400 bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:bg-slate-800 dark:text-white ${validationErrors.risk_title ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 dark:border-slate-600'}`}
          />
          {validationErrors.risk_title && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {validationErrors.risk_title}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.riskArea')}
          </label>
          <select
            value={modalFormData.risk_area || ''}
            onChange={(e) => setModalFormData((prev) => ({ ...prev, risk_area: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="">{t('riskRegister.identification.riskAreaPlaceholder')}</option>
            <option value="Operational">
              {t('riskRegister.identification.areas.operational')}
            </option>
            <option value="Financial">{t('riskRegister.identification.areas.financial')}</option>
            <option value="Compliance">{t('riskRegister.identification.areas.compliance')}</option>
            <option value="Strategic">{t('riskRegister.identification.areas.strategic')}</option>
            <option value="Reputational">
              {t('riskRegister.identification.areas.reputational')}
            </option>
            <option value="Technical">{t('riskRegister.identification.areas.technical')}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.tacticalRisk')}
          </label>
          <input
            type="text"
            value={modalFormData.tactical_risk || modalFormData.tacticalRisk || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({
                ...prev,
                tactical_risk: e.target.value,
                tacticalRisk: e.target.value,
              }))
            }
            className={`w-full rounded-lg border px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:text-white bg-white dark:bg-slate-800 ${
              modalFormData.library_source && modalFormData.tactical_risk
                ? 'border-sky-400 ring-1 ring-sky-300'
                : 'border-slate-300 dark:border-slate-600'
            }`}
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.riskTaxonomy')}
            {modalFormData.library_source && modalFormData.risk_taxonomy && (
              <span className="px-1.5 py-0.5 text-xs rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300">
                {t('riskRegister.identification.fromLibrary')}
              </span>
            )}
          </label>
          <input
            type="text"
            placeholder={t('riskRegister.identification.riskTaxonomyPlaceholder')}
            value={modalFormData.risk_taxonomy || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({ ...prev, risk_taxonomy: e.target.value }))
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:text-white bg-white dark:bg-slate-800 ${
              modalFormData.library_source && modalFormData.risk_taxonomy
                ? 'border-sky-400 ring-1 ring-sky-300'
                : 'border-slate-300 dark:border-slate-600'
            }`}
          />
        </div>
      </div>

      {/* Library auto-fill text fields */}
      {(modalFormData.library_source ||
        modalFormData.vulnerability ||
        modalFormData.risk_scenario) && (
        <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50/50 p-3 space-y-3 dark:border-sky-800 dark:bg-sky-950/20">
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wide">
            {t('riskRegister.identification.libraryEditable')}
          </p>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.identification.vulnerability')}
              {modalFormData.library_source && modalFormData.vulnerability && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300">
                  {t('riskRegister.identification.fromLibrary')}
                </span>
              )}
            </label>
            <textarea
              rows={3}
              placeholder={t('riskRegister.identification.vulnerabilityPlaceholder')}
              value={modalFormData.vulnerability || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, vulnerability: e.target.value }))
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:text-white bg-white dark:bg-slate-800 ${
                modalFormData.library_source && modalFormData.vulnerability
                  ? 'border-sky-400 ring-1 ring-sky-300'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.identification.riskScenario')}
              {modalFormData.library_source && modalFormData.risk_scenario && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300">
                  {t('riskRegister.identification.fromLibrary')}
                </span>
              )}
            </label>
            <textarea
              rows={3}
              placeholder={t('riskRegister.identification.riskScenarioPlaceholder')}
              value={modalFormData.risk_scenario || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, risk_scenario: e.target.value }))
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:text-white bg-white dark:bg-slate-800 ${
                modalFormData.library_source && modalFormData.risk_scenario
                  ? 'border-sky-400 ring-1 ring-sky-300'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
          </div>
        </div>
      )}

      <div className="mt-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.associatedThreats')}
          </label>
          <textarea
            value={modalFormData.associated_threats || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({ ...prev, associated_threats: e.target.value }))
            }
            rows={3}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.associatedVulnerability')}
          </label>
          <textarea
            value={modalFormData.associated_vulnerability || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({
                ...prev,
                associated_vulnerability: e.target.value,
              }))
            }
            rows={3}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.threatSource')}
          </label>
          <input
            type="text"
            value={modalFormData.threatSource || ''}
            onChange={(e) =>
              setModalFormData((prev) => ({ ...prev, threatSource: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            {t('riskRegister.identification.description')}
          </label>
          <textarea
            value={modalFormData.description || ''}
            onChange={(e) => setModalFormData((prev) => ({ ...prev, description: e.target.value }))}
            rows={3}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>
    </div>
  );
}
