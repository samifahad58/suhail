/**
 * Tests for AdminLayout.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminLayout from '../AdminLayout';

const mockLogout = vi.fn();

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    hasPermission: vi.fn(() => true),
    hasRole: vi.fn(() => true),
    logout: mockLogout,
  })),
  USER_ROLES: { ADMIN: 'admin' },
}));

vi.mock('../../constants/roles', () => ({
  USER_ROLES: { ADMIN: 'admin' },
}));

vi.mock('../../../constants/roles', () => ({
  USER_ROLES: { ADMIN: 'admin' },
}));

vi.mock('../../common/SuhailLogo', () => ({
  default: () => React.createElement('div', { 'data-testid': 'suhail-logo' }),
}));

const renderWithRouter = (ui, { initialEntries = ['/admin'] } = {}) => {
  return render(React.createElement(MemoryRouter, { initialEntries }, ui));
};

describe('AdminLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without errors', () => {
    const { container } = renderWithRouter(<AdminLayout />);
    expect(container).toBeDefined();
  });

  it('renders the sidebar', () => {
    const { container } = renderWithRouter(<AdminLayout />);
    expect(container.querySelector('aside')).toBeTruthy();
  });

  it('renders navigation links', () => {
    renderWithRouter(<AdminLayout />);
    // Check for some expected nav items
    expect(screen.getByText('Dashboard')).toBeDefined();
  });

  it('renders User Management link', () => {
    renderWithRouter(<AdminLayout />);
    expect(screen.getByText('User Management')).toBeDefined();
  });

  it('renders logout button', () => {
    renderWithRouter(<AdminLayout />);
    expect(screen.getByText('تسجيل الخروج')).toBeDefined();
  });

  it('calls logout when logout button clicked', () => {
    renderWithRouter(<AdminLayout />);
    const logoutBtn = screen.getByText('تسجيل الخروج');
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalled();
  });

  it('renders title prop when provided', () => {
    renderWithRouter(<AdminLayout title="Custom Title" />);
    expect(screen.getByText('Custom Title')).toBeDefined();
  });

  it('renders default title when title not provided', () => {
    renderWithRouter(<AdminLayout />);
    const els = screen.getAllByText('لوحة التحكم');
    expect(els.length).toBeGreaterThan(0);
  });

  it('renders admin badge when user has admin access', () => {
    renderWithRouter(<AdminLayout />);
    expect(screen.getByText('مدير النظام')).toBeDefined();
  });

  it('renders risk management section', () => {
    renderWithRouter(<AdminLayout />);
    expect(screen.getByText('إدارة المخاطر والحوكمة')).toBeDefined();
  });
});
