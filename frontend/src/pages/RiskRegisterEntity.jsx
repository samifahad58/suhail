import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useRiskRegister } from '../hooks/useRiskRegister';
import RiskContent from '../components/risks/RiskContent';
import RiskCreateModal from '../components/risks/RiskCreateModal';
import RiskEditModal from '../components/risks/RiskEditModal';
import RiskImportModal from '../components/risks/RiskImportModal';

export default function RiskRegisterEntity() {
  const state = useRiskRegister();
  const location = useLocation();

  // Auto-open create modal when navigated from Risk Library with prefill data
  useEffect(() => {
    const prefill = location.state?.prefill;
    if (!prefill?.fromLibrary) return;
    // Clear nav state so a page refresh doesn't re-open the modal
    window.history.replaceState({}, document.title);
    state.setModalFormData((prev) => ({
      ...prev,
      risk_title: prefill.risk_title || '',
      tactical_risk: prefill.tactical_risk || '',
      tacticalRisk: prefill.tactical_risk || '',
      risk_taxonomy: prefill.risk_taxonomy || '',
      vulnerability: prefill.vulnerability || '',
      risk_scenario: prefill.risk_scenario || '',
      description: prefill.description || '',
      library_source: String(prefill.libraryId || ''),
      libraryReference: String(prefill.libraryId || ''),
      likelihood: prefill.likelihood || 3,
      impact: prefill.impact || 3,
    }));
    state.setShowCreateModal(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <RiskContent {...state} />

      <RiskCreateModal
        show={state.showCreateModal}
        onClose={() => state.setShowCreateModal(false)}
        onSubmit={state.handleModalSubmit}
        onLibrarySelect={state.handleLibrarySelect}
        modalFormData={state.modalFormData}
        setModalFormData={state.setModalFormData}
        validationErrors={state.validationErrors}
        modalLoading={state.modalLoading}
        dropdownLoading={state.dropdownLoading}
        dropdownError={state.dropdownError}
        assets={state.assets}
        riskLibrary={state.riskLibrary}
        librarySearch={state.librarySearch}
        setLibrarySearch={state.setLibrarySearch}
        libraryTaxonomyFilter={state.libraryTaxonomyFilter}
        setLibraryTaxonomyFilter={state.setLibraryTaxonomyFilter}
        users={state.users}
        likelihoods={state.likelihoods}
        impacts={state.impacts}
      />

      <RiskEditModal
        show={state.showEditModal}
        editingRisk={state.editingRisk}
        setEditingRisk={state.setEditingRisk}
        onClose={() => state.setShowEditModal(false)}
        onSubmit={state.handleEditModalSubmit}
        loading={state.editModalLoading}
        validationErrors={state.editValidationErrors}
      />

      <RiskImportModal
        show={state.showImportModal}
        onClose={() => state.setShowImportModal(false)}
        importParseError={state.importParseError}
        importHeaders={state.importHeaders}
        importRows={state.importRows}
        importMapping={state.importMapping}
        setImportMapping={state.setImportMapping}
        importMode={state.importMode}
        setImportMode={state.setImportMode}
        importPreviewCount={state.importPreviewCount}
        setImportPreviewCount={state.setImportPreviewCount}
        importBusy={state.importBusy}
        onImportFile={state.onImportFile}
        onApply={state.applyImport}
      />
    </div>
  );
}
