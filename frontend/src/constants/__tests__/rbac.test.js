/**
 * Tests for rbac.js constants and helper functions
 */
import { describe, it, expect } from 'vitest';
import {
  ROLES,
  ROLE_HIERARCHY,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLE_DISPLAY_NAMES,
  ROLE_ICONS,
  hasPermission,
  hasAnyPermission,
  hasMinimumRole,
  canAccessResource,
  getAccessibleMenuItems,
} from '../rbac';

describe('ROLES', () => {
  it('has ADMIN role', () => expect(ROLES.ADMIN).toBe('admin'));
  it('has GRC_MANAGER role', () => expect(ROLES.GRC_MANAGER).toBe('grc_manager'));
  it('has RISK_ANALYST role', () => expect(ROLES.RISK_ANALYST).toBe('risk_analyst'));
  it('has AUDITOR role', () => expect(ROLES.AUDITOR).toBe('auditor'));
  it('has VIEWER role', () => expect(ROLES.VIEWER).toBe('viewer'));
  it('has at least 5 roles', () => expect(Object.keys(ROLES).length).toBeGreaterThanOrEqual(5));
});

describe('ROLE_HIERARCHY', () => {
  it('admin has highest level', () => {
    const levels = Object.values(ROLE_HIERARCHY);
    expect(ROLE_HIERARCHY[ROLES.ADMIN]).toBe(Math.max(...levels));
  });
  it('viewer has lowest level', () => {
    const levels = Object.values(ROLE_HIERARCHY);
    expect(ROLE_HIERARCHY[ROLES.VIEWER]).toBe(Math.min(...levels));
  });
  it('admin > auditor', () => {
    expect(ROLE_HIERARCHY[ROLES.ADMIN]).toBeGreaterThan(ROLE_HIERARCHY[ROLES.AUDITOR]);
  });
});

describe('PERMISSIONS', () => {
  it('contains risks.view', () => expect(PERMISSIONS['risks.view']).toBeDefined());
  it('contains system.settings', () => expect(PERMISSIONS['system.settings']).toBeDefined());
  it('has at least 10 permissions', () =>
    expect(Object.keys(PERMISSIONS).length).toBeGreaterThanOrEqual(10));
});

describe('hasPermission', () => {
  it('returns false for null role', () => expect(hasPermission(null, 'risks.view')).toBe(false));
  it('returns false for null permission', () =>
    expect(hasPermission(ROLES.ADMIN, null)).toBe(false));
  it('admin has risks.view', () => expect(hasPermission(ROLES.ADMIN, 'risks.view')).toBe(true));
  it('admin has system.settings', () =>
    expect(hasPermission(ROLES.ADMIN, 'system.settings')).toBe(true));
  it('risk_analyst has risks.view', () =>
    expect(hasPermission(ROLES.RISK_ANALYST, 'risks.view')).toBe(true));
  it('viewer lacks system.settings', () =>
    expect(hasPermission(ROLES.VIEWER, 'system.settings')).toBe(false));
  it('unknown role returns false', () =>
    expect(hasPermission('unknown', 'risks.view')).toBe(false));
});

describe('hasAnyPermission', () => {
  it('returns false for null role', () =>
    expect(hasAnyPermission(null, ['risks.view'])).toBe(false));
  it('returns false for null permissions', () =>
    expect(hasAnyPermission(ROLES.ADMIN, null)).toBe(false));
  it('returns false for non-array', () =>
    expect(hasAnyPermission(ROLES.ADMIN, 'risks.view')).toBe(false));
  it('viewer has risks.view', () =>
    expect(hasAnyPermission(ROLES.VIEWER, ['risks.view', 'system.settings'])).toBe(true));
  it('viewer lacks system perms', () =>
    expect(hasAnyPermission(ROLES.VIEWER, ['system.settings', 'users.delete'])).toBe(false));
});

describe('hasMinimumRole', () => {
  it('returns false for null role', () => expect(hasMinimumRole(null, ROLES.VIEWER)).toBe(false));
  it('returns false for null min', () => expect(hasMinimumRole(ROLES.ADMIN, null)).toBe(false));
  it('admin meets viewer minimum', () =>
    expect(hasMinimumRole(ROLES.ADMIN, ROLES.VIEWER)).toBe(true));
  it('viewer meets viewer minimum', () =>
    expect(hasMinimumRole(ROLES.VIEWER, ROLES.VIEWER)).toBe(true));
  it('viewer fails admin minimum', () =>
    expect(hasMinimumRole(ROLES.VIEWER, ROLES.ADMIN)).toBe(false));
});

describe('canAccessResource', () => {
  it('admin can view risks', () =>
    expect(canAccessResource(ROLES.ADMIN, 'risks', 'view')).toBe(true));
  it('admin can delete risks', () =>
    expect(canAccessResource(ROLES.ADMIN, 'risks', 'delete')).toBe(true));
  it('viewer cannot delete risks', () =>
    expect(canAccessResource(ROLES.VIEWER, 'risks', 'delete')).toBe(false));
  it('defaults to view', () => expect(canAccessResource(ROLES.VIEWER, 'risks')).toBe(true));
});

describe('getAccessibleMenuItems', () => {
  it('returns object with menu sections', () => {
    const menu = getAccessibleMenuItems(ROLES.ADMIN);
    expect(typeof menu).toBe('object');
    expect(menu).toHaveProperty('workspace');
    expect(menu).toHaveProperty('riskManagement');
  });
  it('admin has dashboard access', () => {
    const menu = getAccessibleMenuItems(ROLES.ADMIN);
    expect(menu.workspace.dashboard).toBe(true);
  });
  it('viewer has dashboard access', () => {
    const menu = getAccessibleMenuItems(ROLES.VIEWER);
    expect(menu.workspace.dashboard).toBe(true);
  });
});

describe('ROLE_DISPLAY_NAMES', () => {
  it('admin display name is System Administrator', () => {
    expect(ROLE_DISPLAY_NAMES[ROLES.ADMIN]).toBe('System Administrator');
  });
  it('all roles have display names', () => {
    Object.values(ROLES).forEach((role) => {
      expect(ROLE_DISPLAY_NAMES[role]).toBeDefined();
    });
  });
});

describe('ROLE_ICONS', () => {
  it('all roles have icons', () => {
    Object.values(ROLES).forEach((role) => {
      expect(ROLE_ICONS[role]).toBeDefined();
    });
  });
});
