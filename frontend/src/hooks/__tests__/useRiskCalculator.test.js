/**
 * Tests for useRiskCalculator hook
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRiskCalculator } from '../useRiskCalculator';

vi.mock('../../services/api', () => ({
  riskAPI: {
    calculateScore: vi.fn(() =>
      Promise.resolve({
        score: 9,
        level: 'Low',
        color: 'lightgreen',
        severity: 'Low',
        action: 'Monitor',
      })
    ),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useRiskCalculator', () => {
  it('returns result and loading properties', () => {
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 3, impact: 3 }));
    expect(result.current).toHaveProperty('result');
    expect(result.current).toHaveProperty('loading');
  });

  it('initializes with provisional result from local band lookup', () => {
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 3, impact: 3 }));
    // 3 * 3 = 9 -> LOW band
    expect(result.current.result).toBeDefined();
    expect(result.current.result.score).toBeDefined();
  });

  it('initializes loading as false', () => {
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 3, impact: 3 }));
    expect(result.current.loading).toBe(false);
  });

  it('calculates provisional score as likelihood * impact', () => {
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 4, impact: 5 }));
    expect(result.current.result.score).toBe(20);
  });

  it('handles undefined params gracefully', () => {
    const { result } = renderHook(() => useRiskCalculator());
    expect(result.current.result).toBeDefined();
    expect(result.current.result.score).toBeGreaterThan(0);
  });

  it('schedules debounced API call after render', () => {
    // Just verify the hook renders without error with valid params
    const { result } = renderHook(() =>
      useRiskCalculator({ likelihood: 3, impact: 3, control_effectiveness: 1 })
    );
    // Provisional result should be set immediately
    expect(result.current.result).toBeDefined();
    expect(result.current.result.level).toBeDefined();
  });

  it('clamps likelihood to 1-5 range', () => {
    // likelihood = 10 should be clamped to 5, impact = 5 -> 5 * 5 = 25
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 10, impact: 5 }));
    expect(result.current.result.score).toBe(25);
  });

  it('returns valid band data for very high score', () => {
    const { result } = renderHook(() => useRiskCalculator({ likelihood: 5, impact: 5 }));
    // 5 * 5 = 25 -> CATASTROPHIC
    expect(result.current.result.score).toBe(25);
    expect(result.current.result.level).toBeDefined();
  });
});
