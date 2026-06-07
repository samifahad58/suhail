/**
 * Tests for useRBAC hook
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRBAC } from '../useRBAC';

// Mock the AuthContext
const mockAuthContext = {
  user: { id: 1, username: 'admin' },
  roles: ['admin'],
  isAuthenticated: true,
};

vi.mock('../../context/AuthContext', () => ({
  default: {
    // createContext result - need _currentValue for useContext mock
  },
}));

// Override useContext to return mockAuthContext for AuthContext
import { useContext } from 'react';
vi.mock('react', async () => {
  const actual = await vi.importActual('react');
  return {
    ...actual,
    useContext: vi.fn((_ctx) => {
      // Return mockAuthContext for AuthContext
      return mockAuthContext;
    }),
  };
});

describe('useRBAC hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock to return admin context
    useContext.mockImplementation(() => mockAuthContext);
  });

  it('returns user from context', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.user).toEqual(mockAuthContext.user);
  });

  it('returns roles from context', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.roles).toEqual(['admin']);
  });

  it('returns userRole as first role', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.userRole).toBe('admin');
  });

  it('isAuthorized is true when authenticated with a role', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.isAuthorized).toBe(true);
  });

  it('isAuthorized is false when not authenticated', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.isAuthorized).toBe(false);
  });

  it('userRole is null when roles is empty', () => {
    useContext.mockImplementation(() => ({
      user: { id: 1 },
      roles: [],
      isAuthenticated: true,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.userRole).toBeNull();
  });

  it('getRoleInfo returns null when no role', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.getRoleInfo()).toBeNull();
  });

  it('getRoleInfo returns role info when role exists', () => {
    const { result } = renderHook(() => useRBAC());
    const info = result.current.getRoleInfo();
    expect(info).toBeDefined();
    expect(info.role).toBe('admin');
    expect(info.displayName).toBeDefined();
  });

  it('checkPermission returns false when not authorized', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.checkPermission('some.permission')).toBe(false);
  });

  it('getAccessibleMenus returns empty object when not authorized', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.getAccessibleMenus()).toEqual({});
  });

  it('can returns fallback when permission denied', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.can('some.permission', 'fallback')).toBe('fallback');
  });

  it('canAction returns false as default when permission denied', () => {
    useContext.mockImplementation(() => ({
      user: null,
      roles: [],
      isAuthenticated: false,
    }));
    const { result } = renderHook(() => useRBAC());
    expect(result.current.canAction('some.permission')).toBe(false);
  });

  it('exports ROLES constant', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.ROLES).toBeDefined();
  });

  it('exports ROLE_DISPLAY_NAMES constant', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.ROLE_DISPLAY_NAMES).toBeDefined();
  });

  it('exports ROLE_ICONS constant', () => {
    const { result } = renderHook(() => useRBAC());
    expect(result.current.ROLE_ICONS).toBeDefined();
  });
});
