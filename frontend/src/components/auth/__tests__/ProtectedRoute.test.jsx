/**
 * Tests for ProtectedRoute.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from '../ProtectedRoute';

const mockCheckPermission = vi.fn(() => true);
const mockCheckMinimumRole = vi.fn(() => true);

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    isAuthenticated: false,
    user: null,
    loading: false,
  })),
}));

vi.mock('../../../hooks/useRBAC', () => ({
  useRBAC: vi.fn(() => ({
    checkPermission: mockCheckPermission,
    checkMinimumRole: mockCheckMinimumRole,
  })),
}));

import { useAuth } from '../../../context/AuthContext';

const renderInRouter = (ui) => render(React.createElement(MemoryRouter, null, ui));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading spinner when loading is true', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null, loading: true });
    renderInRouter(
      <ProtectedRoute>
        <div>Protected</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('redirects to /login when not authenticated', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null, loading: false });
    const { container } = renderInRouter(
      <ProtectedRoute>
        <div>Protected</div>
      </ProtectedRoute>
    );
    // Navigate renders nothing in MemoryRouter test
    expect(container.querySelector('div > div')).toBeNull();
  });

  it('renders children when authenticated without required permissions', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    renderInRouter(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Protected Content')).toBeDefined();
  });

  it('renders children when authenticated and has required permissions', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    mockCheckPermission.mockReturnValue(true);
    renderInRouter(
      <ProtectedRoute requiredPermissions={['view.dashboard']}>
        <div>Protected Content</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Protected Content')).toBeDefined();
  });

  it('shows access denied when required permission missing', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    mockCheckPermission.mockReturnValue(false);
    renderInRouter(
      <ProtectedRoute requiredPermissions={['admin.only']}>
        <div>Protected</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Access Denied')).toBeDefined();
  });

  it('shows access denied when minimum role not met', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    mockCheckMinimumRole.mockReturnValue(false);
    renderInRouter(
      <ProtectedRoute minimumRole="admin">
        <div>Protected</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Access Denied')).toBeDefined();
  });

  it('renders children when minimum role is met', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    mockCheckMinimumRole.mockReturnValue(true);
    renderInRouter(
      <ProtectedRoute minimumRole="analyst">
        <div>Role Content</div>
      </ProtectedRoute>
    );
    expect(screen.getByText('Role Content')).toBeDefined();
  });
});

describe('PublicRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading when loading is true', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null, loading: true });
    renderInRouter(
      <PublicRoute>
        <div>Login Form</div>
      </PublicRoute>
    );
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('renders children when not authenticated', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null, loading: false });
    renderInRouter(
      <PublicRoute>
        <div>Login Form</div>
      </PublicRoute>
    );
    expect(screen.getByText('Login Form')).toBeDefined();
  });

  it('redirects when already authenticated', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 }, loading: false });
    const { container: _container } = renderInRouter(
      <PublicRoute>
        <div>Login Form</div>
      </PublicRoute>
    );
    expect(screen.queryByText('Login Form')).toBeNull();
  });
});
