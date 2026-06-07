import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('../../context/useApp', () => ({
  useApp: () => ({
    risks: [
      {
        id: '1',
        title: 'Risk A',
        status: 'Open',
        inherentScore: 20,
        residualScore: 15,
        riskOwner: 'Admin',
      },
      {
        id: '2',
        title: 'Risk B',
        status: 'Closed',
        inherentScore: 5,
        residualScore: 3,
        riskOwner: 'User',
      },
    ],
    setRisks: vi.fn(),
    loading: false,
    error: null,
    overdueCount: 2,
    fetchInitialData: vi.fn(),
  }),
}));

vi.mock('../../components/risks/riskHelpers', () => ({
  initialModalFormState: {
    risk_title: '',
    description: '',
    likelihood: 1,
    impact: 1,
    treatmentStrategy: 'Mitigate',
    assetId: '',
  },
}));

vi.mock('../../utils/riskConstants', () => ({
  bandForScore: (score) => ({
    level: score >= 15 ? 'High' : score >= 8 ? 'Medium' : 'Low',
    color: score >= 15 ? 'red' : 'green',
  }),
}));

import { useRiskState } from '../useRiskState';

describe('useRiskState', () => {
  it('returns safeRisks as array', () => {
    const { result } = renderHook(() => useRiskState());
    expect(Array.isArray(result.current.safeRisks)).toBe(true);
  });

  it('safeRisks has correct length', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.safeRisks.length).toBe(2);
  });

  it('computes total KPI correctly', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.computedKpis.total).toBe(2);
  });

  it('computes overdue KPI from overdueCount', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.computedKpis.overdue).toBe(2);
  });

  it('computes highInherent count (score >= 15)', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.computedKpis.highInherent).toBe(1);
  });

  it('computes highResidual count (score >= 15)', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.computedKpis.highResidual).toBe(1);
  });

  it('analytics.byStatus is non-empty', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.analytics.byStatus.length).toBeGreaterThan(0);
  });

  it('analytics.byOwner is non-empty', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.analytics.byOwner.length).toBeGreaterThan(0);
  });

  it('analytics.byLevel is non-empty', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.analytics.byLevel.length).toBeGreaterThan(0);
  });

  it('initializes showCreateModal to false', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.showCreateModal).toBe(false);
  });

  it('initializes showEditModal to false', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.showEditModal).toBe(false);
  });

  it('initializes showImportModal to false', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.showImportModal).toBe(false);
  });

  it('initializes query as empty string', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.query).toBe('');
  });

  it('initializes statusFilter as empty string', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.statusFilter).toBe('');
  });

  it('initializes sortBy as updatedAt', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.sortBy).toBe('updatedAt');
  });

  it('initializes sortDir as desc', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.sortDir).toBe('desc');
  });

  it('initializes page as 1', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.page).toBe(1);
  });

  it('initializes pageSize as 25', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.pageSize).toBe(25);
  });

  it('returns setter functions', () => {
    const { result } = renderHook(() => useRiskState());
    expect(typeof result.current.setQuery).toBe('function');
    expect(typeof result.current.setStatusFilter).toBe('function');
    expect(typeof result.current.setShowCreateModal).toBe('function');
    expect(typeof result.current.setPage).toBe('function');
    expect(typeof result.current.setSortBy).toBe('function');
    expect(typeof result.current.setSortDir).toBe('function');
  });

  it('returns ownerOptions derived from risks', () => {
    const { result } = renderHook(() => useRiskState());
    expect(Array.isArray(result.current.ownerOptions)).toBe(true);
    expect(result.current.ownerOptions).toContain('Admin');
    expect(result.current.ownerOptions).toContain('User');
  });

  it('returns statusOptions derived from risks', () => {
    const { result } = renderHook(() => useRiskState());
    expect(Array.isArray(result.current.statusOptions)).toBe(true);
    expect(result.current.statusOptions).toContain('Open');
    expect(result.current.statusOptions).toContain('Closed');
  });

  it('returns assetNameToId as Map', () => {
    const { result } = renderHook(() => useRiskState());
    expect(result.current.assetNameToId instanceof Map).toBe(true);
  });
});
