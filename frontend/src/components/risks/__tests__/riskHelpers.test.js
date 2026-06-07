import { describe, it, expect } from 'vitest';
import {
  initialModalFormState,
  normalizeRiskFromApi,
  calculateRiskScore,
  getRiskLevel,
  getRiskBadgeColor,
} from '../riskHelpers';

describe('initialModalFormState', () => {
  it('is a non-null object', () => {
    expect(typeof initialModalFormState).toBe('object');
    expect(initialModalFormState).not.toBeNull();
  });

  it('has assetId field defaulting to empty string', () => {
    expect(initialModalFormState.assetId).toBe('');
  });

  it('has treatmentStrategy defaulting to Mitigate', () => {
    expect(initialModalFormState.treatmentStrategy).toBe('Mitigate');
  });

  it('has numeric likelihood and impact defaults', () => {
    expect(typeof initialModalFormState.likelihood).toBe('number');
    expect(typeof initialModalFormState.impact).toBe('number');
  });
});

describe('normalizeRiskFromApi', () => {
  it('returns null for null input', () => {
    expect(normalizeRiskFromApi(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(normalizeRiskFromApi(undefined)).toBeNull();
  });

  it('returns null for non-object input', () => {
    expect(normalizeRiskFromApi('string')).toBeNull();
    expect(normalizeRiskFromApi(42)).toBeNull();
  });

  it('returns the object for valid input', () => {
    const risk = { id: 1, risk_title: 'Test Risk' };
    expect(normalizeRiskFromApi(risk)).toBe(risk);
  });
});

describe('calculateRiskScore', () => {
  it('multiplies likelihood by impact', () => {
    expect(calculateRiskScore(3, 4)).toBe(12);
  });

  it('returns 0 for zero values', () => {
    expect(calculateRiskScore(0, 5)).toBe(0);
  });

  it('handles string number inputs', () => {
    const result = calculateRiskScore('3', '4');
    expect(Number(result)).toBe(12);
  });
});

describe('getRiskLevel', () => {
  it('returns an object with a level property', () => {
    const result = getRiskLevel(12);
    expect(result).toHaveProperty('level');
  });

  it('returns Critical or High for score >= 16', () => {
    const result = getRiskLevel(20);
    expect(['Critical', 'High', 'Very High']).toContain(result.level);
  });

  it('returns Very Low or Low for score <= 3', () => {
    const result = getRiskLevel(2);
    expect(['Very Low', 'Low']).toContain(result.level);
  });
});

describe('getRiskBadgeColor', () => {
  it('returns a non-empty string', () => {
    const result = getRiskBadgeColor(10);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns different colors for different scores', () => {
    const low = getRiskBadgeColor(2);
    const high = getRiskBadgeColor(20);
    expect(low).not.toBe(high);
  });
});
