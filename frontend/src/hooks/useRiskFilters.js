/**
 * useRiskFilters.js
 *
 * Encapsulates all filter, search, sort, pagination, column-visibility, and
 * saved-view logic for the Risk Register.  Receives raw state/setters from
 * useRiskState and returns computed lists (filteredRisks, sortedRisks,
 * pagedRisks) together with the action handlers that mutate filter state.
 *
 * No API calls are made here; all work is pure in-memory transformation.
 */

import { useCallback, useMemo } from 'react';
import { bandForScore } from '../utils/riskConstants';

export function useRiskFilters({
  safeRisks,
  safeAssets,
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
  filterRules,
  setFilterRules,
  filterCombinator,
  setFilterCombinator,
  showAdvancedFilters: _showAdvancedFilters,
  setShowAdvancedFilters,
  page,
  setPage,
  pageSize,
  setPageSize,
  visibleColumns,
  setVisibleColumns,
  selectedIds,
  setSelectedIds,
  selectedRiskId,
  setSelectedRiskId,
  views,
  setViews,
  activeViewId,
  setActiveViewId,
  newViewName,
  setNewViewName,
  showViewsMenu: _showViewsMenu,
  setShowViewsMenu,
}) {
  // ── Filter-rule helpers ─────────────────────────────────────────────────

  const addFilterRule = useCallback(() => {
    setFilterRules((prev) => {
      const next = Array.isArray(prev) ? [...prev] : [];
      next.push({
        id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
        field: 'status',
        op: 'eq',
        value: '',
      });
      return next;
    });
  }, [setFilterRules]);

  const updateRule = useCallback(
    (id, patch) => {
      setFilterRules((prev) =>
        (Array.isArray(prev) ? prev : []).map((r) =>
          String(r.id) === String(id) ? { ...r, ...patch } : r
        )
      );
    },
    [setFilterRules]
  );

  const removeRule = useCallback(
    (id) => {
      setFilterRules((prev) =>
        Array.isArray(prev) ? prev.filter((r) => String(r.id) !== String(id)) : []
      );
    },
    [setFilterRules]
  );

  const clearRules = useCallback(() => setFilterRules([]), [setFilterRules]);

  // ── evaluateRule (pure – no closure over state) ─────────────────────────

  const evaluateRule = useCallback((risk, rule) => {
    if (!rule || typeof rule !== 'object') return true;

    const field = String(rule.field || '');
    const op = String(rule.op || '');
    const value = rule.value;

    const norm = (s) =>
      String(s ?? '')
        .trim()
        .toLowerCase();
    const TEXT_FIELDS = ['status', 'asset', 'owner', 'title', 'level'];
    const isText = TEXT_FIELDS.includes(field);

    const getFieldValue = () => {
      if (field === 'status') return String(risk?.status || '');
      if (field === 'asset') return String(risk?.asset || risk?.assetId || '');
      if (field === 'owner') return String(risk?.riskOwner || '');
      if (field === 'title') return String(risk?.title || '');
      if (field === 'score') return Number(risk?.residualScore ?? risk?.inherentScore ?? 0);
      if (field === 'level') {
        const b = bandForScore(Number(risk?.residualScore ?? risk?.inherentScore ?? 0));
        return String(b.level || '');
      }
      if (field === 'due') return risk?.dueDate ? String(risk.dueDate) : '';
      return '';
    };

    const fv = getFieldValue();
    const vv = value === null || value === undefined ? '' : String(value);

    if (op === 'eq') return isText ? norm(fv) === norm(vv) : String(fv) === vv;
    if (op === 'neq') return isText ? norm(fv) !== norm(vv) : String(fv) !== vv;
    if (op === 'contains') return String(fv).toLowerCase().includes(vv.toLowerCase());
    if (op === 'gte') return Number(fv) >= Number(value);
    if (op === 'lte') return Number(fv) <= Number(value);
    if (op === 'before') return fv && vv ? new Date(String(fv)) < new Date(vv) : true;
    if (op === 'after') return fv && vv ? new Date(String(fv)) > new Date(vv) : true;

    return true;
  }, []);

  // ── applyAnalyticsFilter ────────────────────────────────────────────────

  const applyAnalyticsFilter = useCallback(
    ({ type, value }) => {
      if (type === 'status') {
        setStatusFilter(value === '—' ? '' : String(value));
        setPage(1);
        return;
      }

      if (type === 'owner') {
        const v = value === '—' ? '' : String(value);
        setFilterRules((prev) => {
          const next = Array.isArray(prev) ? prev.filter((r) => r.field !== 'owner') : [];
          if (v)
            next.push({
              id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
              field: 'owner',
              op: 'eq',
              value: v,
            });
          return next;
        });
        setShowAdvancedFilters(true);
        setPage(1);
        return;
      }

      if (type === 'level') {
        const v = value === '—' ? '' : String(value);
        setFilterRules((prev) => {
          const next = Array.isArray(prev) ? prev.filter((r) => r.field !== 'level') : [];
          if (v)
            next.push({
              id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
              field: 'level',
              op: 'eq',
              value: v,
            });
          return next;
        });
        setShowAdvancedFilters(true);
        setPage(1);
      }
    },
    [setStatusFilter, setFilterRules, setShowAdvancedFilters, setPage]
  );

  // ── Computed lists ───────────────────────────────────────────────────────

  const filteredRisks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const norm = (s) =>
      String(s ?? '')
        .trim()
        .toLowerCase();

    // Score-band ranges enforce both lower and upper bounds so missing/zero
    // scores can't leak into "Low"/"Very Low" and so the band labels in the
    // UI match the filter semantics exactly.
    let minScore = null;
    let maxScore = null;
    if (scoreFilter === 'very_low') {
      minScore = 1;
      maxScore = 3;
    } else if (scoreFilter === 'low') {
      minScore = 4;
      maxScore = 8;
    } else if (scoreFilter === 'high') {
      minScore = 15;
    } else if (scoreFilter === 'severe') {
      minScore = 20;
    }

    // The asset dropdown sends asset IDs as values, but the backend
    // serializer only exposes asset_name (M2M -> first().name) so the
    // transformed risk has r.asset = name and no r.assetId. Build an
    // id -> name lookup from safeAssets so we can compare by either.
    const af = String(assetFilter ?? '').trim();
    const assetIdToName = new Map();
    (Array.isArray(safeAssets) ? safeAssets : []).forEach((a) => {
      if (a && a.id != null) assetIdToName.set(String(a.id), String(a.name ?? ''));
    });
    const afNameLower = af ? norm(assetIdToName.get(af) ?? '') : '';
    const afLower = norm(af);

    const statusNeedle = norm(statusFilter);

    const base = safeRisks.filter((r) => {
      if (statusFilter && norm(r.status) !== statusNeedle) return false;

      if (af) {
        const rId = String(r.assetId ?? r.asset_id ?? '');
        const rNameLower = norm(r.asset);
        const idMatch = rId !== '' && rId === af;
        // Match by resolved name (af was an id we recognized) or by raw
        // name (in case the caller stores asset name directly in af).
        const nameMatch =
          (afNameLower && rNameLower === afNameLower) || (afLower && rNameLower === afLower);
        if (!idMatch && !nameMatch) return false;
      }

      if (minScore !== null || maxScore !== null) {
        const s = Number(r.inherentScore ?? r.residualScore ?? 0);
        if (minScore !== null && s < minScore) return false;
        if (maxScore !== null && s > maxScore) return false;
      }
      if (!q) return true;

      const haystack = [
        r.riskId,
        r.id,
        r.title,
        r.asset,
        r.riskOwner,
        r.status,
        r.treatmentStrategy,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    const rules = Array.isArray(filterRules) ? filterRules.filter((r) => r && r.field && r.op) : [];
    if (!rules.length) return base;

    const comb = String(filterCombinator || 'and').toLowerCase();
    return base.filter((risk) => {
      const results = rules.map((rule) => evaluateRule(risk, rule));
      return comb === 'or' ? results.some(Boolean) : results.every(Boolean);
    });
  }, [
    safeRisks,
    safeAssets,
    query,
    statusFilter,
    assetFilter,
    scoreFilter,
    filterRules,
    filterCombinator,
    evaluateRule,
  ]);

  const sortedRisks = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    const getValue = (r) => {
      switch (sortBy) {
        case 'riskId':
          return String(r.riskId || r.id || '');
        case 'asset':
          return String(r.asset || '');
        case 'status':
          return String(r.status || '');
        case 'inherentScore':
          return Number(r.inherentScore || 0);
        case 'residualScore':
          return Number(r.residualScore || 0);
        case 'dueDate':
          return r.dueDate ? String(r.dueDate) : '';
        default:
          return r.updatedAt ? String(r.updatedAt) : '';
      }
    };

    return [...filteredRisks].sort((a, b) => {
      const va = getValue(a);
      const vb = getValue(b);
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return (
        String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' }) *
        dir
      );
    });
  }, [filteredRisks, sortBy, sortDir]);

  const totalPages = useMemo(() => {
    const ps = Math.max(1, Number(pageSize) || 25);
    return Math.max(1, Math.ceil(sortedRisks.length / ps));
  }, [sortedRisks.length, pageSize]);

  const safePage = useMemo(() => Math.min(Math.max(1, page), totalPages), [page, totalPages]);

  const pagedRisks = useMemo(() => {
    const ps = Math.max(1, Number(pageSize) || 25);
    const start = (safePage - 1) * ps;
    return sortedRisks.slice(start, start + ps);
  }, [sortedRisks, pageSize, safePage]);

  // ── Selection helpers ────────────────────────────────────────────────────

  const selectedCount = useMemo(() => selectedIds.size, [selectedIds]);

  const selectedRisks = useMemo(() => {
    if (!selectedCount) return [];
    return sortedRisks.filter((r) => selectedIds.has(String(r.id)));
  }, [sortedRisks, selectedIds, selectedCount]);

  const allOnPageSelected = useMemo(() => {
    if (!pagedRisks.length) return false;
    return pagedRisks.every((r) => selectedIds.has(String(r.id)));
  }, [pagedRisks, selectedIds]);

  const someOnPageSelected = useMemo(() => {
    if (!pagedRisks.length) return false;
    return pagedRisks.some((r) => selectedIds.has(String(r.id)));
  }, [pagedRisks, selectedIds]);

  const toggleSelectOne = useCallback(
    (id) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        const key = String(id);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    },
    [setSelectedIds]
  );

  const toggleSelectAllOnPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const keys = pagedRisks.map((r) => String(r.id));
      const shouldSelect = !keys.every((k) => next.has(k));
      keys.forEach((k) => {
        if (shouldSelect) next.add(k);
        else next.delete(k);
      });
      return next;
    });
  }, [setSelectedIds, pagedRisks]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), [setSelectedIds]);

  // ── Column-chooser helper ────────────────────────────────────────────────

  const setColumns = useCallback(
    (updater) => {
      setVisibleColumns((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          localStorage.setItem('crms_risk_register_columns', JSON.stringify(next));
        } catch {
          return next;
        }
        return next;
      });
    },
    [setVisibleColumns]
  );

  // ── Detail-pane navigation ───────────────────────────────────────────────

  const currentIndex = useMemo(() => {
    if (!selectedRiskId) return -1;
    return sortedRisks.findIndex((r) => String(r.id) === String(selectedRiskId));
  }, [sortedRisks, selectedRiskId]);

  const canPrev = currentIndex > 0;
  const canNext = currentIndex >= 0 && currentIndex < sortedRisks.length - 1;

  const selectPrev = useCallback(() => {
    if (!canPrev) return;
    const prev = sortedRisks[currentIndex - 1];
    if (prev) setSelectedRiskId(prev.id);
  }, [canPrev, sortedRisks, currentIndex, setSelectedRiskId]);

  const selectNext = useCallback(() => {
    if (!canNext) return;
    const next = sortedRisks[currentIndex + 1];
    if (next) setSelectedRiskId(next.id);
  }, [canNext, sortedRisks, currentIndex, setSelectedRiskId]);

  // ── Saved-views ──────────────────────────────────────────────────────────

  const defaultViewState = useMemo(
    () => ({
      query: '',
      statusFilter: '',
      assetFilter: '',
      scoreFilter: '',
      sortBy: 'updatedAt',
      sortDir: 'desc',
      pageSize: 25,
      page: 1,
      filterCombinator: 'and',
      filterRules: [],
      visibleColumns: {
        risk: true,
        title: true,
        asset: true,
        inherent: true,
        residual: true,
        status: true,
        owner: true,
        due: true,
      },
    }),
    []
  );

  const getCurrentViewState = useCallback(
    () => ({
      query,
      statusFilter,
      assetFilter,
      scoreFilter,
      sortBy,
      sortDir,
      pageSize,
      page,
      filterCombinator,
      filterRules,
      visibleColumns,
    }),
    [
      query,
      statusFilter,
      assetFilter,
      scoreFilter,
      sortBy,
      sortDir,
      pageSize,
      page,
      filterCombinator,
      filterRules,
      visibleColumns,
    ]
  );

  const applyViewState = useCallback(
    (state) => {
      const s = state && typeof state === 'object' ? state : defaultViewState;
      setQuery(String(s.query ?? defaultViewState.query));
      setStatusFilter(String(s.statusFilter ?? defaultViewState.statusFilter));
      setAssetFilter(String(s.assetFilter ?? defaultViewState.assetFilter));
      setScoreFilter(String(s.scoreFilter ?? defaultViewState.scoreFilter));
      setSortBy(String(s.sortBy ?? defaultViewState.sortBy));
      setSortDir(String(s.sortDir ?? defaultViewState.sortDir));
      setPageSize(Number(s.pageSize ?? defaultViewState.pageSize));
      setPage(Number(s.page ?? defaultViewState.page));
      setFilterCombinator(String(s.filterCombinator ?? defaultViewState.filterCombinator));
      setFilterRules(Array.isArray(s.filterRules) ? s.filterRules : defaultViewState.filterRules);
      setVisibleColumns(
        s.visibleColumns && typeof s.visibleColumns === 'object'
          ? s.visibleColumns
          : defaultViewState.visibleColumns
      );
      try {
        localStorage.setItem(
          'crms_risk_register_columns',
          JSON.stringify(
            s.visibleColumns && typeof s.visibleColumns === 'object'
              ? s.visibleColumns
              : defaultViewState.visibleColumns
          )
        );
      } catch {
        return;
      }
    },
    [
      defaultViewState,
      setQuery,
      setStatusFilter,
      setAssetFilter,
      setScoreFilter,
      setSortBy,
      setSortDir,
      setPageSize,
      setPage,
      setFilterCombinator,
      setFilterRules,
      setVisibleColumns,
    ]
  );

  const persistViews = useCallback(
    (next) => {
      setViews(next);
      try {
        localStorage.setItem('crms_risk_register_views', JSON.stringify(next));
      } catch {
        return;
      }
    },
    [setViews]
  );

  const saveView = useCallback(() => {
    const name = String(newViewName || '').trim();
    if (!name) return;
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const view = { id, name, state: getCurrentViewState(), createdAt: new Date().toISOString() };
    const next = [view, ...(Array.isArray(views) ? views : [])];
    persistViews(next);
    setActiveViewId(id);
    setNewViewName('');
  }, [newViewName, getCurrentViewState, views, persistViews, setActiveViewId, setNewViewName]);

  const loadView = useCallback(
    (id) => {
      const v = (Array.isArray(views) ? views : []).find((x) => String(x.id) === String(id));
      if (!v) return;
      applyViewState(v.state);
      setActiveViewId(String(v.id));
      setShowViewsMenu(false);
    },
    [views, applyViewState, setActiveViewId, setShowViewsMenu]
  );

  const deleteView = useCallback(
    (id) => {
      const next = (Array.isArray(views) ? views : []).filter((v) => String(v.id) !== String(id));
      persistViews(next);
      if (String(activeViewId) === String(id)) setActiveViewId('');
    },
    [views, persistViews, activeViewId, setActiveViewId]
  );

  const resetToDefault = useCallback(() => {
    applyViewState(defaultViewState);
    setSelectedRiskId(null);
    setSelectedIds(new Set());
    setActiveViewId('');
  }, [applyViewState, defaultViewState, setSelectedRiskId, setSelectedIds, setActiveViewId]);

  return {
    // Computed lists
    filteredRisks,
    sortedRisks,
    pagedRisks,
    totalPages,
    safePage,

    // Selection
    selectedCount,
    selectedRisks,
    allOnPageSelected,
    someOnPageSelected,
    toggleSelectOne,
    toggleSelectAllOnPage,
    clearSelection,

    // Column chooser
    setColumns,

    // Navigation
    currentIndex,
    canPrev,
    canNext,
    selectPrev,
    selectNext,

    // Filter rule helpers
    addFilterRule,
    updateRule,
    removeRule,
    clearRules,
    evaluateRule,
    applyAnalyticsFilter,

    // Views
    applyViewState,
    saveView,
    loadView,
    deleteView,
    resetToDefault,
    defaultViewState,
    getCurrentViewState,
  };
}
