/**
 * Tests for ProtectedComponents.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ProtectedButton, ProtectedComponent } from '../ProtectedComponents';

const mockCheckPermission = vi.fn();

vi.mock('../../../hooks/useRBAC', () => ({
  useRBAC: vi.fn(() => ({
    checkPermission: mockCheckPermission,
  })),
}));

// MemoryRouter needed for NavLink in ProtectedComponents
import { MemoryRouter } from 'react-router-dom';
const wrap = (ui) => render(React.createElement(MemoryRouter, null, ui));

describe('ProtectedButton', () => {
  it('renders button when user has permission', () => {
    mockCheckPermission.mockReturnValue(true);
    wrap(<ProtectedButton permission="edit">Edit</ProtectedButton>);
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDefined();
  });

  it('renders fallback when user lacks permission (default fallback is null)', () => {
    mockCheckPermission.mockReturnValue(false);
    const { container } = wrap(<ProtectedButton permission="admin.only">Delete</ProtectedButton>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders custom fallback when user lacks permission', () => {
    mockCheckPermission.mockReturnValue(false);
    wrap(
      <ProtectedButton permission="admin.only" fallback={<span>Not allowed</span>}>
        Delete
      </ProtectedButton>
    );
    expect(screen.getByText('Not allowed')).toBeDefined();
  });

  it('button is not disabled when user has permission and disabled prop is false', () => {
    mockCheckPermission.mockReturnValue(true);
    wrap(<ProtectedButton permission="edit">Edit</ProtectedButton>);
    const btn = screen.getByRole('button');
    expect(btn.disabled).toBe(false);
  });

  it('button is disabled when disabled prop is true', () => {
    mockCheckPermission.mockReturnValue(true);
    wrap(
      <ProtectedButton permission="edit" disabled>
        Edit
      </ProtectedButton>
    );
    const btn = screen.getByRole('button');
    expect(btn.disabled).toBe(true);
  });
});

describe('ProtectedComponent', () => {
  it('renders children when user has permission', () => {
    mockCheckPermission.mockReturnValue(true);
    wrap(
      <ProtectedComponent permission="view.data">
        <span>Visible Content</span>
      </ProtectedComponent>
    );
    expect(screen.getByText('Visible Content')).toBeDefined();
  });

  it('renders nothing when user lacks permission', () => {
    mockCheckPermission.mockReturnValue(false);
    const { container } = wrap(
      <ProtectedComponent permission="admin.only">
        <span>Hidden</span>
      </ProtectedComponent>
    );
    expect(screen.queryByText('Hidden')).toBeNull();
  });

  it('renders fallback when user lacks permission', () => {
    mockCheckPermission.mockReturnValue(false);
    wrap(
      <ProtectedComponent permission="admin.only" fallback={<span>Access Denied</span>}>
        <span>Content</span>
      </ProtectedComponent>
    );
    expect(screen.getByText('Access Denied')).toBeDefined();
  });
});
