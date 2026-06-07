/**
 * Tests for roles.js constants
 */
import { describe, it, expect } from 'vitest';
import { USER_ROLES, ROLE_DISPLAY_NAMES, ROLE_ENGLISH_NAMES, ROLE_COLORS } from '../roles';

describe('USER_ROLES', () => {
  it('has ADMIN role', () => expect(USER_ROLES.ADMIN).toBe('admin'));
  it('has GRC_MANAGER role', () => expect(USER_ROLES.GRC_MANAGER).toBe('grc_manager'));
  it('has RISK_ANALYST role', () => expect(USER_ROLES.RISK_ANALYST).toBe('risk_analyst'));
  it('has AUDITOR role', () => expect(USER_ROLES.AUDITOR).toBe('auditor'));
  it('has at least 5 roles', () =>
    expect(Object.keys(USER_ROLES).length).toBeGreaterThanOrEqual(5));
});

describe('ROLE_DISPLAY_NAMES', () => {
  it('all roles have Arabic display names', () => {
    Object.values(USER_ROLES).forEach((role) => {
      expect(ROLE_DISPLAY_NAMES[role]).toBeDefined();
      expect(ROLE_DISPLAY_NAMES[role].length).toBeGreaterThan(0);
    });
  });
});

describe('ROLE_ENGLISH_NAMES', () => {
  it('admin has English name', () => {
    expect(ROLE_ENGLISH_NAMES[USER_ROLES.ADMIN]).toBe('System Administrator');
  });
  it('all roles have English names', () => {
    Object.values(USER_ROLES).forEach((role) => {
      expect(ROLE_ENGLISH_NAMES[role]).toBeDefined();
    });
  });
});

describe('ROLE_COLORS', () => {
  it('admin has color config', () => {
    const colors = ROLE_COLORS[USER_ROLES.ADMIN];
    expect(colors).toBeDefined();
    expect(colors).toHaveProperty('bg');
    expect(colors).toHaveProperty('text');
    expect(colors).toHaveProperty('badge');
  });
  it('all roles have color configs', () => {
    Object.values(USER_ROLES).forEach((role) => {
      expect(ROLE_COLORS[role]).toBeDefined();
    });
  });
});
