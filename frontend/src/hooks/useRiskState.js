/**
 * useRiskState.js
 *
 * Owns all local state declarations and pure derived/selector values for the
 * Risk Register feature.  No side-effects, no API calls – only useState /
 * useMemo plus lightweight helpers that derive values from state.
 *
 * Consumed by useRiskRegister.js (the barrel) which threads the returned
 * state and setters into the other focused hooks.
 */

import { useMemo, useState } from 'react';
import { useApp } from '../context/useApp';
import { bandForScore } from '../utils/riskConstants';
import { initialModalFormState } from '../components/risks/riskHelpers';

export function useRiskState() {
  const {
    risks,
    setRisks,
    loading,
    error: appError,
    overdueCount,
    fetchInitialData: _fetchInitialData,
  } = useApp();

  // ── Create-modal state ──────────────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [modalFormData, setModalFormData] = useState(initialModalFormState);

  // ── Dropdown / reference-data state ────────────────────────────────────
  const [assets, setAssets] = useState([]);
  const [riskLibrary, setRiskLibrary] = useState([]);
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryTaxonomyFilter, setLibraryTaxonomyFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [likelihoods, setLikelihoods] = useState([]);
  const [impacts, setImpacts] = useState([]);
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [dropdownError, setDropdownError] = useState(null);

  // ── Edit-modal state ────────────────────────────────────────────────────
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRisk, setEditingRisk] = useState(null);
  const [editModalLoading, setEditModalLoading] = useState(false);
  const [editValidationErrors, setEditValidationErrors] = useState({});

  // ── Filter / search / sort state ────────────────────────────────────────
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assetFilter, setAssetFilter] = useState('');
  const [scoreFilter, setScoreFilter] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [selectedRiskId, setSelectedRiskId] = useState(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filterCombinator, setFilterCombinator] = useState('and');
  const [filterRules, setFilterRules] = useState([]);

  // ── Saved-views state ───────────────────────────────────────────────────
  const [views, setViews] = useState([]);
  const [activeViewId, setActiveViewId] = useState('');
  const [newViewName, setNewViewName] = useState('');
  const [showViewsMenu, setShowViewsMenu] = useState(false);

  // ── Import-modal state ──────────────────────────────────────────────────
  const [showImportModal, setShowImportModal] = useState(false);
  const [importParseError, setImportParseError] = useState('');
  const [importHeaders, setImportHeaders] = useState([]);
  const [importRows, setImportRows] = useState([]);
  const [importMapping, setImportMapping] = useState({});
  const [importMode, setImportMode] = useState('merge');
  const [importBusy, setImportBusy] = useState(false);
  const [importPreviewCount, setImportPreviewCount] = useState(5);

  // ── Selection / pagination / column-chooser state ───────────────────────
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [showColumnChooser, setShowColumnChooser] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const raw = localStorage.getItem('crms_risk_register_columns');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      return null;
    }
    return {
      risk: true,
      title: true,
      asset: true,
      inherent: true,
      residual: true,
      status: true,
      owner: true,
      due: true,
    };
  });

  // ── Pure derived / selector values ──────────────────────────────────────
  const safeRisks = useMemo(() => (Array.isArray(risks) ? risks : []), [risks]);

  const safeAssets = useMemo(() => (Array.isArray(assets) ? assets : []), [assets]);

  const assetNameToId = useMemo(() => {
    const map = new Map();
    safeAssets.forEach((a) => {
      if (!a) return;
      map.set(String(a.id), String(a.id));
      if (a.name) map.set(String(a.name).trim().toLowerCase(), String(a.id));
    });
    return map;
  }, [safeAssets]);

  const ownerOptions = useMemo(() => {
    const set = new Set();
    safeRisks.forEach((r) => r?.riskOwner && set.add(r.riskOwner));
    return Array.from(set);
  }, [safeRisks]);

  const statusOptions = useMemo(() => {
    const set = new Set();
    safeRisks.forEach((r) => r?.status && set.add(r.status));
    return Array.from(set);
  }, [safeRisks]);

  const computedKpis = useMemo(() => {
    const total = safeRisks.length;
    const highInherent = safeRisks.filter((r) => Number(r.inherentScore || 0) >= 15).length;
    const highResidual = safeRisks.filter((r) => Number(r.residualScore || 0) >= 15).length;
    return {
      total,
      overdue: Number(overdueCount || 0),
      highInherent,
      highResidual,
    };
  }, [safeRisks, overdueCount]);

  const analytics = useMemo(() => {
    const byStatus = new Map();
    const byOwner = new Map();
    const byLevel = new Map();
    const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);

    safeRisks.forEach((r) => {
      bump(byStatus, r?.status || '—');
      bump(byOwner, r?.riskOwner || '—');
      const b = bandForScore(Number(r?.residualScore ?? r?.inherentScore ?? 0));
      bump(byLevel, b.level || '—');
    });

    const toTop = (m, n) =>
      Array.from(m.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, n);

    return {
      byStatus: toTop(byStatus, 6),
      byOwner: toTop(byOwner, 6),
      byLevel: toTop(byLevel, 6),
    };
  }, [safeRisks]);

  return {
    // App-context passthrough
    risks,
    setRisks,
    loading,
    appError,
    overdueCount,

    // Create-modal
    showCreateModal,
    setShowCreateModal,
    modalLoading,
    setModalLoading,
    error,
    setError,
    validationErrors,
    setValidationErrors,
    modalFormData,
    setModalFormData,

    // Dropdown data
    assets,
    setAssets,
    riskLibrary,
    setRiskLibrary,
    librarySearch,
    setLibrarySearch,
    libraryTaxonomyFilter,
    setLibraryTaxonomyFilter,
    users,
    setUsers,
    likelihoods,
    setLikelihoods,
    impacts,
    setImpacts,
    dropdownLoading,
    setDropdownLoading,
    dropdownError,
    setDropdownError,

    // Edit-modal
    showEditModal,
    setShowEditModal,
    editingRisk,
    setEditingRisk,
    editModalLoading,
    setEditModalLoading,
    editValidationErrors,
    setEditValidationErrors,

    // Filter / search / sort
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
    selectedRiskId,
    setSelectedRiskId,
    showAdvancedFilters,
    setShowAdvancedFilters,
    filterCombinator,
    setFilterCombinator,
    filterRules,
    setFilterRules,

    // Saved-views
    views,
    setViews,
    activeViewId,
    setActiveViewId,
    newViewName,
    setNewViewName,
    showViewsMenu,
    setShowViewsMenu,

    // Import-modal
    showImportModal,
    setShowImportModal,
    importParseError,
    setImportParseError,
    importHeaders,
    setImportHeaders,
    importRows,
    setImportRows,
    importMapping,
    setImportMapping,
    importMode,
    setImportMode,
    importBusy,
    setImportBusy,
    importPreviewCount,
    setImportPreviewCount,

    // Selection / pagination / columns
    selectedIds,
    setSelectedIds,
    pageSize,
    setPageSize,
    page,
    setPage,
    showColumnChooser,
    setShowColumnChooser,
    visibleColumns,
    setVisibleColumns,

    // Pure derived values
    safeRisks,
    safeAssets,
    assetNameToId,
    ownerOptions,
    statusOptions,
    computedKpis,
    analytics,
  };
}
