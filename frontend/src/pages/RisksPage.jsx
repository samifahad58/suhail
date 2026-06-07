import React from 'react';
import RiskRegister from '../components/risks/RiskRegister';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';

export default function RisksPage() {
  const { t } = useUI();
  const {
    assets,
    library,
    risks,
    formData,
    setFormData,
    addToLibrary,
    addRiskToRegister,
    onRiskStatusChange,
    updateRisk,
  } = useApp();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t('riskRegister.pageTitle')}
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">{t('riskRegister.pageSubtitle')}</p>
      </div>

      {/* Risk Register Component */}
      <RiskRegister
        assets={assets}
        library={library}
        risks={risks}
        formData={formData}
        setFormData={setFormData}
        addToLibrary={addToLibrary}
        addRiskToRegister={addRiskToRegister}
        onRiskStatusChange={onRiskStatusChange}
        updateRisk={updateRisk}
      />
    </div>
  );
}
