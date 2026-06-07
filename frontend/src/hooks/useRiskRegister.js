/**
 * useRiskRegister.js  —  barrel / orchestration hook
 *
 * This file is intentionally thin.  Its sole job is to:
 *   1. Instantiate all local state via useRiskState
 *   2. Wire that state into the four focused sub-hooks
 *   3. Re-export a single flat object so existing consumers see no API change
 *
 * Do NOT add business logic here — put it in the appropriate sub-hook:
 *   - useRiskState.js     state declarations + pure derived values
 *   - useRiskFilters.js   filter / search / sort / pagination / views
 *   - useRiskCRUD.js      create, update, delete, bulk ops
 *   - useRiskImport.js    CSV/XLSX import and export
 */

import { useEffect, useMemo } from 'react';
import { useRiskState } from './useRiskState';
import { useRiskFilters } from './useRiskFilters';
import { useRiskCRUD } from './useRiskCRUD';
import { useRiskImport } from './useRiskImport';

export function useRiskRegister() {
  // ── 1. All state ─────────────────────────────────────────────────────────
  const state = useRiskState();

  // ── 2. Views persistence: load saved views from localStorage on mount ────
  useEffect(() => {
    try {
      const raw = localStorage.getItem('crms_risk_register_views');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      state.setViews(parsed);
    } catch {
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 3. Filter / sort / pagination / views ────────────────────────────────
  const filters = useRiskFilters({
    safeRisks: state.safeRisks,
    safeAssets: state.safeAssets,
    query: state.query,
    setQuery: state.setQuery,
    statusFilter: state.statusFilter,
    setStatusFilter: state.setStatusFilter,
    assetFilter: state.assetFilter,
    setAssetFilter: state.setAssetFilter,
    scoreFilter: state.scoreFilter,
    setScoreFilter: state.setScoreFilter,
    sortBy: state.sortBy,
    setSortBy: state.setSortBy,
    sortDir: state.sortDir,
    setSortDir: state.setSortDir,
    filterRules: state.filterRules,
    setFilterRules: state.setFilterRules,
    filterCombinator: state.filterCombinator,
    setFilterCombinator: state.setFilterCombinator,
    showAdvancedFilters: state.showAdvancedFilters,
    setShowAdvancedFilters: state.setShowAdvancedFilters,
    page: state.page,
    setPage: state.setPage,
    pageSize: state.pageSize,
    setPageSize: state.setPageSize,
    visibleColumns: state.visibleColumns,
    setVisibleColumns: state.setVisibleColumns,
    selectedIds: state.selectedIds,
    setSelectedIds: state.setSelectedIds,
    selectedRiskId: state.selectedRiskId,
    setSelectedRiskId: state.setSelectedRiskId,
    views: state.views,
    setViews: state.setViews,
    activeViewId: state.activeViewId,
    setActiveViewId: state.setActiveViewId,
    newViewName: state.newViewName,
    setNewViewName: state.setNewViewName,
    showViewsMenu: state.showViewsMenu,
    setShowViewsMenu: state.setShowViewsMenu,
  });

  // selectedRisk needs sortedRisks — derive it here after filters are ready
  const selectedRisk = useMemo(() => {
    if (!state.selectedRiskId) return null;
    return filters.sortedRisks.find((r) => String(r.id) === String(state.selectedRiskId)) || null;
  }, [filters.sortedRisks, state.selectedRiskId]);

  // ── 4. CRUD operations ───────────────────────────────────────────────────
  const crud = useRiskCRUD({
    risks: state.risks,
    setRisks: state.setRisks,
    showCreateModal: state.showCreateModal,
    setShowCreateModal: state.setShowCreateModal,
    setModalLoading: state.setModalLoading,
    setError: state.setError,
    validationErrors: state.validationErrors,
    setValidationErrors: state.setValidationErrors,
    modalFormData: state.modalFormData,
    setModalFormData: state.setModalFormData,
    setAssets: state.setAssets,
    setRiskLibrary: state.setRiskLibrary,
    setUsers: state.setUsers,
    setLikelihoods: state.setLikelihoods,
    setImpacts: state.setImpacts,
    setDropdownLoading: state.setDropdownLoading,
    setDropdownError: state.setDropdownError,
    riskLibrary: state.riskLibrary,
    setShowEditModal: state.setShowEditModal,
    editingRisk: state.editingRisk,
    setEditingRisk: state.setEditingRisk,
    setEditModalLoading: state.setEditModalLoading,
    setEditValidationErrors: state.setEditValidationErrors,
    selectedRiskId: state.selectedRiskId,
    setSelectedRiskId: state.setSelectedRiskId,
    selectedIds: state.selectedIds,
    selectedCount: filters.selectedCount,
    clearSelection: filters.clearSelection,
    safeRisks: state.safeRisks,
    selectedRisk,
  });

  // ── 5. Import / export ───────────────────────────────────────────────────
  const importExport = useRiskImport({
    setShowImportModal: state.setShowImportModal,
    setImportParseError: state.setImportParseError,
    setImportHeaders: state.setImportHeaders,
    setImportRows: state.setImportRows,
    setImportMapping: state.setImportMapping,
    importRows: state.importRows,
    importMapping: state.importMapping,
    importMode: state.importMode,
    setImportBusy: state.setImportBusy,
    setError: state.setError,
    setRisks: state.setRisks,
    safeRisks: state.safeRisks,
    assetNameToId: state.assetNameToId,
    sortedRisks: filters.sortedRisks,
  });

  // ── 6. Return flat object (identical shape to the original hook) ─────────
  return {
    // App context
    risks: state.risks,
    loading: state.loading,
    appError: state.appError,
    overdueCount: state.overdueCount,

    // Dropdown data
    assets: state.assets,
    riskLibrary: state.riskLibrary,
    librarySearch: state.librarySearch,
    setLibrarySearch: state.setLibrarySearch,
    libraryTaxonomyFilter: state.libraryTaxonomyFilter,
    setLibraryTaxonomyFilter: state.setLibraryTaxonomyFilter,
    users: state.users,
    likelihoods: state.likelihoods,
    impacts: state.impacts,
    dropdownLoading: state.dropdownLoading,
    dropdownError: state.dropdownError,

    // Modals
    showCreateModal: state.showCreateModal,
    setShowCreateModal: state.setShowCreateModal,
    showEditModal: state.showEditModal,
    setShowEditModal: state.setShowEditModal,
    showImportModal: state.showImportModal,
    setShowImportModal: state.setShowImportModal,

    // Form
    modalFormData: state.modalFormData,
    setModalFormData: state.setModalFormData,
    validationErrors: state.validationErrors,
    modalLoading: state.modalLoading,
    error: state.error,
    setError: state.setError,

    // Edit modal
    editingRisk: state.editingRisk,
    setEditingRisk: state.setEditingRisk,
    editModalLoading: state.editModalLoading,
    editValidationErrors: state.editValidationErrors,

    // Filters & sort
    query: state.query,
    setQuery: state.setQuery,
    statusFilter: state.statusFilter,
    setStatusFilter: state.setStatusFilter,
    assetFilter: state.assetFilter,
    setAssetFilter: state.setAssetFilter,
    scoreFilter: state.scoreFilter,
    setScoreFilter: state.setScoreFilter,
    sortBy: state.sortBy,
    setSortBy: state.setSortBy,
    sortDir: state.sortDir,
    setSortDir: state.setSortDir,
    showAdvancedFilters: state.showAdvancedFilters,
    setShowAdvancedFilters: state.setShowAdvancedFilters,
    filterCombinator: state.filterCombinator,
    setFilterCombinator: state.setFilterCombinator,
    filterRules: state.filterRules,

    // Views
    views: state.views,
    activeViewId: state.activeViewId,
    newViewName: state.newViewName,
    setNewViewName: state.setNewViewName,
    showViewsMenu: state.showViewsMenu,
    setShowViewsMenu: state.setShowViewsMenu,

    // Selection & pagination
    selectedIds: state.selectedIds,
    selectedRiskId: state.selectedRiskId,
    setSelectedRiskId: state.setSelectedRiskId,
    pageSize: state.pageSize,
    setPageSize: state.setPageSize,
    page: state.page,
    setPage: state.setPage,
    showColumnChooser: state.showColumnChooser,
    setShowColumnChooser: state.setShowColumnChooser,
    visibleColumns: state.visibleColumns,

    // Import state
    importParseError: state.importParseError,
    importHeaders: state.importHeaders,
    importRows: state.importRows,
    importMapping: state.importMapping,
    setImportMapping: state.setImportMapping,
    importMode: state.importMode,
    setImportMode: state.setImportMode,
    importPreviewCount: state.importPreviewCount,
    setImportPreviewCount: state.setImportPreviewCount,
    importBusy: state.importBusy,

    // Computed / derived
    safeRisks: state.safeRisks,
    safeAssets: state.safeAssets,
    filteredRisks: filters.filteredRisks,
    sortedRisks: filters.sortedRisks,
    pagedRisks: filters.pagedRisks,
    totalPages: filters.totalPages,
    safePage: filters.safePage,
    selectedRisk,
    computedKpis: state.computedKpis,
    analytics: state.analytics,
    statusOptions: state.statusOptions,
    ownerOptions: state.ownerOptions,
    selectedCount: filters.selectedCount,
    selectedRisks: filters.selectedRisks,
    allOnPageSelected: filters.allOnPageSelected,
    someOnPageSelected: filters.someOnPageSelected,
    currentIndex: filters.currentIndex,
    canPrev: filters.canPrev,
    canNext: filters.canNext,

    // CRUD handlers
    handleEditRisk: crud.handleEditRisk,
    handleEditModalSubmit: crud.handleEditModalSubmit,
    handleLibrarySelect: crud.handleLibrarySelect,
    validateModalForm: crud.validateModalForm,
    handleModalSubmit: crud.handleModalSubmit,
    deleteRisk: crud.deleteRisk,
    bulkSetStatus: crud.bulkSetStatus,
    bulkChangeOwner: crud.bulkChangeOwner,
    bulkDelete: crud.bulkDelete,
    copyRiskId: crud.copyRiskId,

    // Filter / view handlers
    addFilterRule: filters.addFilterRule,
    updateRule: filters.updateRule,
    removeRule: filters.removeRule,
    clearRules: filters.clearRules,
    saveView: filters.saveView,
    loadView: filters.loadView,
    deleteView: filters.deleteView,
    resetToDefault: filters.resetToDefault,
    applyAnalyticsFilter: filters.applyAnalyticsFilter,
    toggleSelectOne: filters.toggleSelectOne,
    toggleSelectAllOnPage: filters.toggleSelectAllOnPage,
    clearSelection: filters.clearSelection,
    setColumns: filters.setColumns,
    selectPrev: filters.selectPrev,
    selectNext: filters.selectNext,

    // Import / export handlers
    onImportFile: importExport.onImportFile,
    applyImport: importExport.applyImport,
    exportCsv: importExport.exportCsv,
    exportExcel: importExport.exportExcel,
  };
}
