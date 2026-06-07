import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../utils/riskConstants', () => ({
  bandForScore: (score) => ({
    level: score >= 15 ? 'High' : score >= 8 ? 'Medium' : 'Low',
    color: score >= 15 ? 'red' : 'green',
  }),
}));

import { useRiskFilters } from '../useRiskFilters';

const mockRisks = [
  {
    id: '1',
    riskId: 'R-001',
    title: 'Risk Alpha',
    status: 'Open',
    riskOwner: 'Admin',
    inherentScore: 20,
    residualScore: 18,
    asset: 'Server',
    assetId: '1',
    dueDate: '2026-01-01',
    updatedAt: '2026-03-01',
  },
  {
    id: '2',
    riskId: 'R-002',
    title: 'Risk Beta',
    status: 'Closed',
    riskOwner: 'User',
    inherentScore: 5,
    residualScore: 3,
    asset: 'Database',
    assetId: '2',
    dueDate: '2026-06-01',
    updatedAt: '2026-03-15',
  },
  {
    id: '3',
    riskId: 'R-003',
    title: 'Risk Gamma',
    status: 'Open',
    riskOwner: 'Admin',
    inherentScore: 12,
    residualScore: 8,
    asset: 'App',
    assetId: '3',
    dueDate: '2026-04-01',
    updatedAt: '2026-02-01',
  },
];

function makeState(overrides = {}) {
  const setters = {};
  const fields = {
    query: '',
    statusFilter: '',
    assetFilter: '',
    scoreFilter: '',
    sortBy: 'updatedAt',
    sortDir: 'desc',
    filterRules: [],
    filterCombinator: 'and',
    showAdvancedFilters: false,
    page: 1,
    pageSize: 25,
    visibleColumns: {
      risk: true,
      title: true,
      asset: true,
      status: true,
      inherent: true,
      residual: true,
      owner: true,
      due: true,
    },
    selectedIds: new Set(),
    selectedRiskId: null,
    views: [],
    activeViewId: '',
    newViewName: '',
    showViewsMenu: false,
  };

  const state = { ...fields, safeRisks: mockRisks, ...overrides };

  Object.keys(fields).forEach((f) => {
    const key = `set${f.charAt(0).toUpperCase()}${f.slice(1)}`;
    setters[key] = vi.fn((v) => {
      if (typeof v === 'function') state[f] = v(state[f]);
      else state[f] = v;
    });
  });

  return { ...state, ...setters };
}

describe('useRiskFilters — basic filtering', () => {
  it('returns all risks when no filters active', () => {
    const { result } = renderHook(() => useRiskFilters(makeState()));
    expect(result.current.filteredRisks.length).toBe(3);
  });

  it('filters by status', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ statusFilter: 'Open' })));
    expect(result.current.filteredRisks.length).toBe(2);
    result.current.filteredRisks.forEach((r) => expect(r.status).toBe('Open'));
  });

  it('filters by Closed status', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ statusFilter: 'Closed' })));
    expect(result.current.filteredRisks.length).toBe(1);
    expect(result.current.filteredRisks[0].id).toBe('2');
  });

  it('filters by query (title match)', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ query: 'Alpha' })));
    expect(result.current.filteredRisks.length).toBe(1);
    expect(result.current.filteredRisks[0].title).toContain('Alpha');
  });

  it('query is case-insensitive', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ query: 'alpha' })));
    expect(result.current.filteredRisks.length).toBe(1);
  });

  it('filters by score — high (>=15)', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ scoreFilter: 'high' })));
    expect(result.current.filteredRisks.length).toBe(1);
    expect(result.current.filteredRisks[0].id).toBe('1');
  });

  it('filters by asset', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ assetFilter: '1' })));
    expect(result.current.filteredRisks.length).toBe(1);
    expect(result.current.filteredRisks[0].assetId).toBe('1');
  });

  it('empty status filter shows all', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ statusFilter: '' })));
    expect(result.current.filteredRisks.length).toBe(3);
  });
});

describe('useRiskFilters — sorting', () => {
  it('sorts by inherentScore desc', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ sortBy: 'inherentScore', sortDir: 'desc' }))
    );
    const scores = result.current.sortedRisks.map((r) => Number(r.inherentScore));
    expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
  });

  it('sorts by inherentScore asc', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ sortBy: 'inherentScore', sortDir: 'asc' }))
    );
    const scores = result.current.sortedRisks.map((r) => Number(r.inherentScore));
    expect(scores[0]).toBeLessThanOrEqual(scores[1]);
  });

  it('sorts by residualScore desc', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ sortBy: 'residualScore', sortDir: 'desc' }))
    );
    const scores = result.current.sortedRisks.map((r) => Number(r.residualScore));
    expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
  });

  it('sorts by status asc', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ sortBy: 'status', sortDir: 'asc' }))
    );
    const statuses = result.current.sortedRisks.map((r) => r.status);
    // localeCompare asc — first should be <= second
    expect(statuses[0].localeCompare(statuses[1]) <= 0).toBe(true);
  });
});

describe('useRiskFilters — pagination', () => {
  it('paginates to pageSize 2', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ pageSize: 2 })));
    expect(result.current.pagedRisks.length).toBe(2);
  });

  it('totalPages is correct', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ pageSize: 2 })));
    expect(result.current.totalPages).toBe(2);
  });

  it('page 2 shows remaining items', () => {
    const { result } = renderHook(() => useRiskFilters(makeState({ pageSize: 2, page: 2 })));
    expect(result.current.pagedRisks.length).toBe(1);
  });

  it('filteredRisks length equals total risks when no filter', () => {
    const { result } = renderHook(() => useRiskFilters(makeState()));
    expect(result.current.filteredRisks.length).toBe(3);
  });
});

describe('useRiskFilters — actions', () => {
  it('addFilterRule calls setFilterRules', () => {
    const state = makeState();
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.addFilterRule());
    expect(state.setFilterRules).toHaveBeenCalled();
  });

  it('clearRules calls setFilterRules with []', () => {
    const state = makeState();
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.clearRules());
    expect(state.setFilterRules).toHaveBeenCalledWith([]);
  });

  it('resetToDefault resets query and statusFilter', () => {
    const state = makeState({ query: 'foo', statusFilter: 'Open' });
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.resetToDefault());
    expect(state.setQuery).toHaveBeenCalled();
    expect(state.setStatusFilter).toHaveBeenCalled();
  });

  it('toggleSelectOne calls setSelectedIds', () => {
    const state = makeState();
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.toggleSelectOne('1'));
    expect(state.setSelectedIds).toHaveBeenCalled();
  });

  it('updateRule calls setFilterRules', () => {
    const state = makeState({ filterRules: [{ id: '123', field: 'status', op: 'eq', value: '' }] });
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.updateRule('123', { value: 'Open' }));
    expect(state.setFilterRules).toHaveBeenCalled();
  });

  it('removeRule calls setFilterRules', () => {
    const state = makeState({ filterRules: [{ id: '123', field: 'status', op: 'eq', value: '' }] });
    const { result } = renderHook(() => useRiskFilters(state));
    act(() => result.current.removeRule('123'));
    expect(state.setFilterRules).toHaveBeenCalled();
  });
});

// Regression tests for the production bugs reported in /risks/register:
//   1. Asset filter empties the table because backend exposes only asset_name
//      (M2M -> first().name), so transformed risks have r.asset but no r.assetId.
//   2. Score filter "Low (4-8)" / "Very Low (1-3)" used to leak unscored
//      (score 0) rows because only the upper bound was enforced.
describe('useRiskFilters — production data shape (asset by name, score bands)', () => {
  const prodLikeRisks = [
    {
      id: '1',
      riskId: 'R-001',
      title: 'Ransomware',
      status: 'Open',
      asset: 'Core Banking DB',
      inherentScore: 20,
      residualScore: 15,
    },
    {
      id: '2',
      riskId: 'R-002',
      title: 'Phishing',
      status: 'In Progress',
      asset: 'Email Gateway',
      inherentScore: 6,
      residualScore: 4,
    },
    {
      id: '3',
      riskId: 'R-003',
      title: 'Patch backlog',
      status: 'Open',
      asset: 'Core Banking DB',
      inherentScore: 2,
      residualScore: 1,
    },
    // Unscored risk — should NOT leak into Low/Very Low bands
    {
      id: '4',
      riskId: 'R-004',
      title: 'Unassessed',
      status: 'Open',
      asset: 'Email Gateway',
      inherentScore: 0,
      residualScore: 0,
    },
  ];
  const safeAssets = [
    { id: 5, name: 'Core Banking DB' },
    { id: 7, name: 'Email Gateway' },
  ];

  it('asset filter resolves the dropdown id against safeAssets and matches r.asset (name)', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ safeRisks: prodLikeRisks, safeAssets, assetFilter: '5' }))
    );
    expect(result.current.filteredRisks.map((r) => r.id).sort()).toEqual(['1', '3']);
  });

  it('asset filter still works when filter value is the asset name directly', () => {
    const { result } = renderHook(() =>
      useRiskFilters(
        makeState({ safeRisks: prodLikeRisks, safeAssets, assetFilter: 'Email Gateway' })
      )
    );
    expect(result.current.filteredRisks.map((r) => r.id).sort()).toEqual(['2', '4']);
  });

  it('Very Low (1-3) excludes score=0 rows', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ safeRisks: prodLikeRisks, scoreFilter: 'very_low' }))
    );
    // Only risk 3 has inherentScore=2 (in 1-3). Risk 4 (score 0) must NOT match.
    expect(result.current.filteredRisks.map((r) => r.id)).toEqual(['3']);
  });

  it('Low (4-8) enforces both bounds', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ safeRisks: prodLikeRisks, scoreFilter: 'low' }))
    );
    expect(result.current.filteredRisks.map((r) => r.id)).toEqual(['2']);
  });

  it('High (15+) returns risks with score >= 15', () => {
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ safeRisks: prodLikeRisks, scoreFilter: 'high' }))
    );
    expect(result.current.filteredRisks.map((r) => r.id)).toEqual(['1']);
  });

  it('asset + status filters combine with AND', () => {
    const { result } = renderHook(() =>
      useRiskFilters(
        makeState({
          safeRisks: prodLikeRisks,
          safeAssets,
          assetFilter: '5',
          statusFilter: 'Open',
        })
      )
    );
    expect(result.current.filteredRisks.map((r) => r.id).sort()).toEqual(['1', '3']);
  });

  it('status comparison is case- and whitespace-insensitive', () => {
    const noisy = [{ id: 'a', status: '  open  ', asset: 'X', inherentScore: 0, residualScore: 0 }];
    const { result } = renderHook(() =>
      useRiskFilters(makeState({ safeRisks: noisy, statusFilter: 'Open' }))
    );
    expect(result.current.filteredRisks.length).toBe(1);
  });
});
