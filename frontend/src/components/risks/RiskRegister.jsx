import React from 'react';
import RiskForm from './RiskFormEntity';
import RiskTable from './RiskTable';
/**
 * RiskRegister – CRMS Risk Register view (NFCRM)
 * Combines RiskForm (with auto Inherent Risk) and RiskTable (data grid).
 */
function RiskRegister({
  assets,
  library,
  risks,
  formData,
  onFormChange,
  onAddRisk,
  onStatusChange,
}) {
  return (
    <div className="flex flex-col gap-6">
      <RiskForm
        assets={assets}
        library={library}
        formData={formData}
        onFormChange={onFormChange}
        onSubmit={onAddRisk}
      />
      <RiskTable risks={risks} onStatusChange={onStatusChange} />
    </div>
  );
}

export default RiskRegister;
