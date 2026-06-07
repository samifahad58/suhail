/**
 * useRiskCRUD.js
 *
 * Handles all create, update, and delete operations for risks in the Risk
 * Register, including:
 *   - Dropdown / reference-data fetching (assets, library, users, criteria)
 *   - Create-modal form submission (handleModalSubmit)
 *   - Edit-modal handlers (handleEditRisk, handleEditModalSubmit)
 *   - Library-item selection helper (handleLibrarySelect)
 *   - Inline form validation (validateModalForm)
 *   - Single-risk delete (deleteRisk)
 *   - Bulk operations (bulkSetStatus, bulkChangeOwner, bulkDelete)
 *   - Copy risk-ID to clipboard (copyRiskId)
 *
 * Receives raw state/setters from useRiskState; returns action handlers only.
 */

import { useCallback, useEffect } from 'react';
import {
  riskAPI,
  riskRegisterAPI,
  assetAPI,
  libraryAPI,
  userAPI,
  criteriaAPI,
  apiUtils,
} from '../services/api';
import { initialModalFormState, normalizeRiskFromApi } from '../components/risks/riskHelpers';

export function useRiskCRUD({
  // App-context
  risks: _risks,
  setRisks,

  // Create-modal state
  showCreateModal: _showCreateModal,
  setShowCreateModal,
  setModalLoading,
  setError,
  validationErrors: _validationErrors,
  setValidationErrors,
  modalFormData,
  setModalFormData,

  // Dropdown state
  setAssets,
  setRiskLibrary,
  setUsers,
  setLikelihoods,
  setImpacts,
  setDropdownLoading,
  setDropdownError,
  riskLibrary,

  // Edit-modal state
  setShowEditModal,
  editingRisk,
  setEditingRisk,
  setEditModalLoading,
  setEditValidationErrors,

  // Selection
  selectedRiskId,
  setSelectedRiskId,
  selectedIds,
  selectedCount,
  clearSelection,

  // Computed
  safeRisks: _safeRisks,
  selectedRisk,
}) {
  // ── Dropdown / reference-data fetch ─────────────────────────────────────

  useEffect(() => {
    const fetchDropdownData = async () => {
      setDropdownLoading(true);
      setDropdownError(null);

      // Use allSettled so a single failing endpoint (e.g. users — 403 for non-admin)
      // doesn't wipe out all the other dropdowns.
      const [assetsRes, libraryRes, usersRes, likelihoodRes, impactRes] = await Promise.allSettled([
        assetAPI.getAssets(),
        libraryAPI.getLibraryItems(),
        userAPI.getUsers(),
        criteriaAPI.getLikelihoodCriteria(),
        criteriaAPI.getImpactCriteria(),
      ]);

      const unwrap = (res, fallback = []) => {
        if (res.status !== 'fulfilled') return fallback;
        const d = res.value;
        return Array.isArray(d) ? d : (d?.results ?? fallback);
      };

      setAssets(unwrap(assetsRes));
      setRiskLibrary(unwrap(libraryRes));
      setUsers(unwrap(usersRes));
      setLikelihoods(
        unwrap(likelihoodRes, [
          { value: 1, name: '1 - Very Rare' },
          { value: 2, name: '2 - Rare' },
          { value: 3, name: '3 - Possible' },
          { value: 4, name: '4 - Likely' },
          { value: 5, name: '5 - Very Likely' },
        ])
      );
      setImpacts(
        unwrap(impactRes, [
          { value: 1, name: '1 - Very Low' },
          { value: 2, name: '2 - Low' },
          { value: 3, name: '3 - Medium' },
          { value: 4, name: '4 - High' },
          { value: 5, name: '5 - Very High' },
        ])
      );

      setDropdownLoading(false);
    };

    fetchDropdownData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Edit-modal handlers ──────────────────────────────────────────────────

  const handleEditRisk = useCallback(
    (risk) => {
      setEditingRisk(risk);
      setEditValidationErrors({});
      setShowEditModal(true);
    },
    [setEditingRisk, setEditValidationErrors, setShowEditModal]
  );

  const handleEditModalSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!editingRisk) return;

      setEditModalLoading(true);
      setEditValidationErrors({});

      try {
        const payload = {
          risk_title: editingRisk.title,
          description: editingRisk.description,
          owner_primary: editingRisk.riskOwner,
          due_date: editingRisk.dueDate,
          implementation_status: editingRisk.status,
          treatment_strategy: editingRisk.treatmentStrategy,
        };

        const updated = await riskAPI.patchRisk(editingRisk.id, payload);
        if (updated) {
          setRisks((prev) =>
            prev.map((r) => (r.id === editingRisk.id ? normalizeRiskFromApi(updated) : r))
          );
          setShowEditModal(false);
          setEditingRisk(null);
        }
      } catch (err) {
        setEditValidationErrors({ submit: err.message || 'Failed to update risk' });
      } finally {
        setEditModalLoading(false);
      }
    },
    [
      editingRisk,
      setRisks,
      setEditModalLoading,
      setEditValidationErrors,
      setShowEditModal,
      setEditingRisk,
    ]
  );

  // ── Library selection helper ─────────────────────────────────────────────

  const handleLibrarySelect = useCallback(
    (libraryItemId) => {
      console.warn('Library item selected:', libraryItemId);
      console.warn('Current riskLibrary data:', riskLibrary);

      // Handle both paginated (results array) and non-paginated (direct array) structures
      const libraryItems = Array.isArray(riskLibrary) ? riskLibrary : riskLibrary.results || [];
      const selectedItem = libraryItems.find((item) => String(item.id) === String(libraryItemId));

      if (!selectedItem) {
        console.warn('No library item found with ID:', libraryItemId);
        console.warn(
          'Available library items:',
          libraryItems.map((item) => ({ id: item.id, title: item.risk_title }))
        );
        return;
      }

      console.warn('Selected library item:', selectedItem);

      setModalFormData((prev) => ({
        ...prev,
        // FK references
        library_reference: libraryItemId,
        libraryReference: libraryItemId,
        library_source: libraryItemId,

        // Independent text copies (new fields) — stored directly on the
        // register so they persist even if the library entry is later deleted.
        risk_taxonomy: selectedItem.risk_taxonomy || prev.risk_taxonomy,
        vulnerability: selectedItem.vulnerability || prev.vulnerability,
        risk_scenario: selectedItem.risk_scenario || prev.risk_scenario,
        tactical_risk: selectedItem.tactical_risk || prev.tactical_risk,

        // Back-compat: keep old camelCase / aliased fields in sync
        tacticalRisk: selectedItem.tactical_risk || prev.tacticalRisk,
        description: selectedItem.risk_scenario || prev.description,
        associated_vulnerability: selectedItem.vulnerability || prev.associated_vulnerability,
        risk_area: selectedItem.risk_taxonomy || prev.risk_area,
      }));
    },
    [riskLibrary, setModalFormData]
  );

  // ── Create-modal form validation ─────────────────────────────────────────

  const validateModalForm = useCallback(() => {
    const errs = {};
    if (!modalFormData.risk_title?.trim()) errs.risk_title = 'Risk title is required';
    // Form stores the selected asset as assetId (single-select), not as assets array
    if (!modalFormData.assetId) errs.assets = 'Asset is required';
    // Form stores the primary owner as riskOwner (camelCase key)
    if (!modalFormData.riskOwner) errs.owner_primary = 'Risk owner is required';

    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  }, [modalFormData, setValidationErrors]);

  // ── Create-risk submission ───────────────────────────────────────────────

  const handleModalSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      if (!validateModalForm()) return;

      try {
        setModalLoading(true);
        setError(null);

        // Critical Django payload formatting with proper integer conversion
        const payload = {
          // Foreign Keys — MUST be integers or null
          assets: modalFormData.assetId ? [parseInt(modalFormData.assetId, 10)] : [],
          risk_owner: modalFormData.riskOwner ? parseInt(modalFormData.riskOwner, 10) : null,
          library_reference: modalFormData.libraryReference
            ? parseInt(modalFormData.libraryReference, 10)
            : null,
          library_source: modalFormData.library_source
            ? parseInt(modalFormData.library_source, 10)
            : null,
          inherent_likelihood: modalFormData.likelihood
            ? parseInt(modalFormData.likelihood, 10)
            : null,
          inherent_impact: modalFormData.impact ? parseInt(modalFormData.impact, 10) : null,
          residual_likelihood: modalFormData.residualLikelihood
            ? parseInt(modalFormData.residualLikelihood, 10)
            : null,
          residual_impact: modalFormData.residualImpact
            ? parseInt(modalFormData.residualImpact, 10)
            : null,

          // String fields — send as strings or null
          risk_title: modalFormData.risk_title || '',
          risk_area: modalFormData.risk_area || null,

          // Independent library text copies
          risk_taxonomy: modalFormData.risk_taxonomy || null,
          vulnerability: modalFormData.vulnerability || null,
          risk_scenario: modalFormData.risk_scenario || null,
          tactical_risk: modalFormData.tactical_risk || modalFormData.tacticalRisk || null,
          description: modalFormData.description || null,
          threat_source: modalFormData.threat_source || null,
          associated_threats: modalFormData.associated_threats || null,
          associated_vulnerability: modalFormData.associated_vulnerability || null,
          current_control_description: modalFormData.current_control_description || null,
          current_control_type: modalFormData.current_control_type || null,
          control_effectiveness: modalFormData.control_effectiveness
            ? parseFloat(modalFormData.control_effectiveness)
            : null,
          assessed_by_primary: modalFormData.assessed_by_primary || null,
          assessed_by_secondary: modalFormData.assessed_by_secondary || null,
          owner_secondary: modalFormData.owner_secondary || null,
          action_plan: modalFormData.action_plan || null,
          treatment_strategy: modalFormData.treatment_strategy || 'Mitigate',
          treatment_control_type: modalFormData.treatment_control_type || null,

          // Date fields — ensure YYYY-MM-DD format or null
          start_date: modalFormData.start_date || null,
          due_date: modalFormData.due_date || null,

          // Other fields
          risk_unique_id: modalFormData.risk_unique_id || null,
          implementation_status: modalFormData.implementation_status || null,
        };

        // Clean up undefined values
        Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

        // Remove fields that shouldn't be sent to Django
        ['inherent_score', 'residual_score', 'inherent_level', 'residual_level', 'risk_id'].forEach(
          (k) => delete payload[k]
        );

        console.warn('Submitting payload to Django:', payload);

        await riskAPI.createRisk(payload);

        // Re-fetch risks list only (not full fetchInitialData which sets loading=true
        // and unmounts the component, causing fetchDropdownData to re-run and fail).
        const freshData = await riskAPI.getRisks();
        const rawList = Array.isArray(freshData)
          ? freshData
          : Array.isArray(freshData?.results)
            ? freshData.results
            : [];
        setRisks(rawList.map(apiUtils.transformRiskData).filter(Boolean));

        setShowCreateModal(false);
        setValidationErrors({});
        setModalFormData(initialModalFormState);

        alert('Risk created successfully!');
      } catch (err) {
        console.error('Risk creation error:', err);

        const data = err?.response?.data || err?.data || null;

        if (data && typeof data === 'object') {
          setValidationErrors(data);
          const errorMessage =
            data.detail || data.message || 'Please fix the validation errors below.';
          setError(errorMessage);
        } else {
          const errorMessage = err?.message || 'Failed to create risk. Please try again.';
          setError(errorMessage);
          alert(errorMessage);
        }
      } finally {
        setModalLoading(false);
      }
    },
    [
      validateModalForm,
      modalFormData,
      setModalLoading,
      setError,
      setRisks,
      setShowCreateModal,
      setValidationErrors,
      setModalFormData,
    ]
  );

  // ── Single-risk delete ───────────────────────────────────────────────────

  const deleteRisk = useCallback(
    async (id) => {
      const ok = window.confirm('Delete this risk? This action cannot be undone.');
      if (!ok) return;
      try {
        await riskAPI.deleteRisk(id);
        setRisks((prev) =>
          Array.isArray(prev) ? prev.filter((r) => String(r.id) !== String(id)) : prev
        );
        if (String(selectedRiskId) === String(id)) setSelectedRiskId(null);
      } catch (e) {
        const status = e?.response?.status;
        const data = e?.response?.data;
        if (status === 409) {
          const detail = data?.detail || 'Cannot delete: related records are blocking deletion.';
          const blocking = data?.blocking_records?.length
            ? '\n\nBlocking records:\n• ' + data.blocking_records.join('\n• ')
            : '';
          alert(`⛔ 409 Conflict — ${detail}${blocking}`);
        } else {
          alert(e?.message || 'Delete failed.');
        }
      }
    },
    [setRisks, selectedRiskId, setSelectedRiskId]
  );

  // ── Bulk operations ──────────────────────────────────────────────────────

  const bulkSetStatus = useCallback(
    async (newStatus) => {
      if (!selectedCount) return;
      try {
        setError(null);
        const ids = Array.from(selectedIds);
        await riskRegisterAPI.bulkUpdate({ ids, action: 'change_status', value: newStatus });
        setRisks((prev) =>
          Array.isArray(prev)
            ? prev.map((r) =>
                selectedIds.has(String(r.id)) ? { ...r, implementation_status: newStatus } : r
              )
            : prev
        );
        clearSelection();
      } catch (e) {
        setError(e?.response?.data?.error || e?.message || 'Bulk update failed');
      }
    },
    [selectedCount, selectedIds, setError, setRisks, clearSelection]
  );

  const bulkChangeOwner = useCallback(
    async (ownerId) => {
      if (!selectedCount || !ownerId) return;
      try {
        setError(null);
        const ids = Array.from(selectedIds);
        await riskRegisterAPI.bulkUpdate({ ids, action: 'change_owner', value: ownerId });
        clearSelection();
      } catch (e) {
        setError(e?.response?.data?.error || e?.message || 'Bulk owner change failed');
      }
    },
    [selectedCount, selectedIds, setError, clearSelection]
  );

  const bulkDelete = useCallback(async () => {
    if (!selectedCount) return;
    const ok = window.confirm(`Delete ${selectedCount} risk(s)? This action cannot be undone.`);
    if (!ok) return;
    try {
      setError(null);
      const ids = Array.from(selectedIds);
      const results = await Promise.allSettled(ids.map((id) => riskAPI.deleteRisk(id)));
      const conflicts = results
        .filter((r) => r.status === 'rejected' && r.reason?.response?.status === 409)
        .map((r) => r.reason?.response?.data?.detail || 'Conflict');
      if (conflicts.length > 0) {
        alert(`⛔ ${conflicts.length} risk(s) could not be deleted:\n\n${conflicts.join('\n')}`);
      }
      setRisks((prev) =>
        Array.isArray(prev) ? prev.filter((r) => !selectedIds.has(String(r.id))) : prev
      );
      if (selectedRiskId && selectedIds.has(String(selectedRiskId))) setSelectedRiskId(null);
      clearSelection();
    } catch (e) {
      setError(e?.message || 'Bulk delete failed');
    }
  }, [
    selectedCount,
    selectedIds,
    setError,
    setRisks,
    selectedRiskId,
    setSelectedRiskId,
    clearSelection,
  ]);

  // ── Clipboard helper ─────────────────────────────────────────────────────

  const copyRiskId = useCallback(async () => {
    if (!selectedRisk) return;
    const text = selectedRisk.riskId || selectedRisk.id;
    try {
      await navigator.clipboard.writeText(String(text));
    } catch {
      return;
    }
  }, [selectedRisk]);

  return {
    handleEditRisk,
    handleEditModalSubmit,
    handleLibrarySelect,
    validateModalForm,
    handleModalSubmit,
    deleteRisk,
    bulkSetStatus,
    bulkChangeOwner,
    bulkDelete,
    copyRiskId,
  };
}
