/**
 * Tests for theme.js
 */
import { describe, it, expect } from 'vitest';
import { ENTERPRISE_COLORS, getEnterpriseBadgeClass, THEME } from '../theme';

describe('ENTERPRISE_COLORS', () => {
  it('has Very High color', () => {
    expect(ENTERPRISE_COLORS['Very High']).toBeDefined();
    expect(ENTERPRISE_COLORS['Very High']).toContain('bg-');
  });
  it('has High color', () => expect(ENTERPRISE_COLORS['High']).toBeDefined());
  it('has Moderate color', () => expect(ENTERPRISE_COLORS['Moderate']).toBeDefined());
  it('has Minor color', () => expect(ENTERPRISE_COLORS['Minor']).toBeDefined());
  it('has Very Low color', () => expect(ENTERPRISE_COLORS['Very Low']).toBeDefined());
});

describe('getEnterpriseBadgeClass', () => {
  it('returns badge class for known level', () => {
    const result = getEnterpriseBadgeClass('High');
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });
  it('returns Moderate fallback for unknown level', () => {
    const result = getEnterpriseBadgeClass('Unknown');
    expect(result).toBe(ENTERPRISE_COLORS['Moderate']);
  });
  it('returns correct class for Very High', () => {
    const result = getEnterpriseBadgeClass('Very High');
    expect(result).toBe(ENTERPRISE_COLORS['Very High']);
  });
});

describe('THEME', () => {
  it('has primary color', () => expect(THEME.primary).toBeDefined());
  it('has success color', () => expect(THEME.success).toBeDefined());
  it('has warning color', () => expect(THEME.warning).toBeDefined());
  it('has danger color', () => expect(THEME.danger).toBeDefined());
});
