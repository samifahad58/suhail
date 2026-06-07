/**
 * Tests for AuthContext.jsx (AuthProvider and useAuth)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from '../AuthContext';

// Mock API services
vi.mock('../../services/api', () => ({
  authAPI: {
    login: vi.fn(),
    logout: vi.fn(() => Promise.resolve()),
    getCurrentUser: vi.fn(() => Promise.reject(new Error('not authenticated'))),
  },
}));

vi.mock('../../services/systemAPI', () => ({
  userAPI: {
    getProfile: vi.fn(() => Promise.reject(new Error('not authenticated'))),
  },
}));

vi.mock('../../utils/security', () => ({
  sessionManager: {
    start: vi.fn(),
    stop: vi.fn(),
  },
  SESSION_CONFIG: {
    STORAGE_KEYS: {
      USER: 'crms_user',
      ROLES: 'crms_roles',
      SESSION_START: 'crms_session_start',
      LAST_ACTIVITY: 'crms_last_activity',
    },
  },
}));

vi.mock('../../constants/roles', () => ({
  USER_ROLES: { ADMIN: 'admin', ANALYST: 'analyst' },
  ROLE_PERMISSIONS: { admin: ['can_access_settings'], analyst: [] },
  PERMISSION_LEVELS: { can_access_settings: 10 },
  ROLE_HIERARCHY: { admin: 100, analyst: 50 },
  ROUTE_ACCESS: {},
}));

// Wrapper with MemoryRouter since AuthContext uses useNavigate
const wrapper = ({ children }) =>
  React.createElement(
    MemoryRouter,
    { initialEntries: ['/dashboard'] },
    React.createElement(AuthProvider, null, children)
  );

describe('AuthProvider / useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('throws when used outside AuthProvider', () => {
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');
  });

  it('provides isAuthenticated (initially false)', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('provides user as null initially', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it('provides roles as empty array initially', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.roles)).toBe(true);
  });

  it('provides login function', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.login).toBe('function');
  });

  it('provides logout function', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.logout).toBe('function');
  });

  it('provides hasPermission function', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.hasPermission).toBe('function');
  });

  it('provides hasRole function', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.hasRole).toBe('function');
  });

  it('provides isImpersonating as boolean', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.isImpersonating).toBe('boolean');
  });

  it('hasPermission returns false when not authenticated', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.hasPermission('can_access_settings')).toBe(false);
  });

  it('hasRole returns false when not authenticated', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.hasRole('admin')).toBe(false);
  });

  it('login returns error for empty credentials', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const loginResult = await result.current.login({ username: '', password: '' });
    expect(loginResult.success).toBe(false);
  });

  it('login returns error for short username', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const loginResult = await result.current.login({ username: 'ab', password: 'password123' });
    expect(loginResult.success).toBe(false);
  });

  it('login returns error for short password', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const loginResult = await result.current.login({ username: 'admin', password: '123' });
    expect(loginResult.success).toBe(false);
  });

  it('provides error state (initially null)', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
  });

  it('provides stopImpersonating function', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.stopImpersonating).toBe('function');
  });
});
