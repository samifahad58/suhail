import React from 'react';
import RiskHeader from './RiskHeader';
import RiskAnalyticsCards from './RiskAnalyticsCards';
import RiskFilterBar from './RiskFilterBar';
import RiskRegisterTable from './RiskRegisterTable';
import RiskDetailPanel from './RiskDetailPanel';

/**
 * Main risk register content – orchestrator component.
 * All state/handlers are received via props from useRiskRegister hook.
 * UI is delegated to focused sub-components.
 */
export default function RiskContent(props) {
  const {
    loading,
    appError,
    error,
    importParseError,
    analytics,
    computedKpis,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    assetFilter,
    setAssetFilter,
    scoreFilter,
    setScoreFilter,
    sortBy,
    setSortBy,
    sortDir,
    setSortDir,
    showViewsMenu,
    setShowViewsMenu,
    newViewName,
    setNewViewName,
    views,
    activeViewId,
    showAdvancedFilters,
    setShowAdvancedFilters,
    filterCombinator,
    setFilterCombinator,
    filterRules,
    statusOptions,
    safeAssets,
    ownerOptions,
    safeRisks,
    sortedRisks,
    applyAnalyticsFilter,
    pagedRisks,
    totalPages,
    safePage,
    pageSize,
    setPageSize,
    _page,
    setPage,
    visibleColumns,
    showColumnChooser,
    setShowColumnChooser,
    selectedIds,
    selectedRiskId,
    setSelectedRiskId,
    selectedRisk,
    canPrev,
    canNext,
    selectedCount,
    selectedRisks,
    allOnPageSelected,
    someOnPageSelected,
    resetToDefault,
    updateRule,
    removeRule,
    addFilterRule,
    clearRules,
    saveView,
    loadView,
    deleteView,
    setColumns,
    toggleSelectAllOnPage,
    toggleSelectOne,
    bulkSetStatus,
    bulkChangeOwner,
    bulkDelete,
    exportCsv,
    exportExcel,
    clearSelection,
    deleteRisk,
    handleEditRisk,
    copyRiskId,
    selectPrev,
    selectNext,
    setShowImportModal,
    setShowCreateModal,
  } = props;

  return (
    <>
      <RiskHeader
        setShowImportModal={setShowImportModal}
        setShowCreateModal={setShowCreateModal}
        exportCsv={exportCsv}
        exportExcel={exportExcel}
      />

      <RiskAnalyticsCards
        appError={appError}
        error={error}
        importParseError={importParseError}
        analytics={analytics}
        computedKpis={computedKpis}
        applyAnalyticsFilter={applyAnalyticsFilter}
      />

      <RiskFilterBar
        query={query}
        setQuery={setQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        assetFilter={assetFilter}
        setAssetFilter={setAssetFilter}
        scoreFilter={scoreFilter}
        setScoreFilter={setScoreFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortDir={sortDir}
        setSortDir={setSortDir}
        showViewsMenu={showViewsMenu}
        setShowViewsMenu={setShowViewsMenu}
        newViewName={newViewName}
        setNewViewName={setNewViewName}
        views={views}
        activeViewId={activeViewId}
        showAdvancedFilters={showAdvancedFilters}
        setShowAdvancedFilters={setShowAdvancedFilters}
        filterCombinator={filterCombinator}
        setFilterCombinator={setFilterCombinator}
        filterRules={filterRules}
        statusOptions={statusOptions}
        safeAssets={safeAssets}
        ownerOptions={ownerOptions}
        safeRisks={safeRisks}
        sortedRisks={sortedRisks}
        loading={loading}
        pagedRisks={pagedRisks}
        totalPages={totalPages}
        safePage={safePage}
        pageSize={pageSize}
        setPageSize={setPageSize}
        setPage={setPage}
        visibleColumns={visibleColumns}
        showColumnChooser={showColumnChooser}
        setShowColumnChooser={setShowColumnChooser}
        selectedCount={selectedCount}
        selectedRisks={selectedRisks}
        resetToDefault={resetToDefault}
        updateRule={updateRule}
        removeRule={removeRule}
        addFilterRule={addFilterRule}
        clearRules={clearRules}
        saveView={saveView}
        loadView={loadView}
        deleteView={deleteView}
        setColumns={setColumns}
        bulkSetStatus={bulkSetStatus}
        bulkChangeOwner={bulkChangeOwner}
        bulkDelete={bulkDelete}
        exportCsv={exportCsv}
        clearSelection={clearSelection}
        handleEditRisk={handleEditRisk}
        deleteRisk={deleteRisk}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_420px]">
        <RiskRegisterTable
          pagedRisks={pagedRisks}
          visibleColumns={visibleColumns}
          selectedIds={selectedIds}
          selectedRiskId={selectedRiskId}
          allOnPageSelected={allOnPageSelected}
          someOnPageSelected={someOnPageSelected}
          toggleSelectAllOnPage={toggleSelectAllOnPage}
          toggleSelectOne={toggleSelectOne}
          setSelectedRiskId={setSelectedRiskId}
        />

        <RiskDetailPanel
          selectedRisk={selectedRisk}
          canPrev={canPrev}
          canNext={canNext}
          selectPrev={selectPrev}
          selectNext={selectNext}
          setSelectedRiskId={setSelectedRiskId}
          copyRiskId={copyRiskId}
        />
      </div>
    </>
  );
}
