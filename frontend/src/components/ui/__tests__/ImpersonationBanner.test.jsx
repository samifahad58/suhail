/**
 * Tests for ImpersonationBanner.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ImpersonationBanner, { BANNER_HEIGHT } from '../ImpersonationBanner';

const mockStopImpersonating = vi.fn();

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    isImpersonating: false,
    impersonationTarget: null,
    stopImpersonating: mockStopImpersonating,
  })),
}));

vi.mock('../../../context/useUI', () => ({
  useUI: vi.fn(() => ({
    t: (key) => key,
  })),
}));

import { useAuth } from '../../../context/AuthContext';

describe('ImpersonationBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('BANNER_HEIGHT is a number', () => {
    expect(typeof BANNER_HEIGHT).toBe('number');
    expect(BANNER_HEIGHT).toBeGreaterThan(0);
  });

  it('renders nothing when not impersonating', () => {
    useAuth.mockReturnValue({
      isImpersonating: false,
      impersonationTarget: null,
      stopImpersonating: mockStopImpersonating,
    });
    const { container } = render(<ImpersonationBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when impersonationTarget is null even if isImpersonating is true', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: null,
      stopImpersonating: mockStopImpersonating,
    });
    const { container } = render(<ImpersonationBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders banner when impersonating', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: 'John Doe', username: 'jdoe', role: 'admin' },
      stopImpersonating: mockStopImpersonating,
    });
    const { container } = render(<ImpersonationBanner />);
    expect(container.firstChild).toBeTruthy();
  });

  it('displays target fullName when available', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: 'Jane Smith', username: 'jsmith', role: null },
      stopImpersonating: mockStopImpersonating,
    });
    render(<ImpersonationBanner />);
    expect(screen.getByText('Jane Smith')).toBeDefined();
  });

  it('falls back to username when fullName is not available', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: '', username: 'jsmith', role: null },
      stopImpersonating: mockStopImpersonating,
    });
    render(<ImpersonationBanner />);
    expect(screen.getByText('jsmith')).toBeDefined();
  });

  it('displays role badge when role is provided', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: 'Admin User', username: 'admin', role: 'superuser' },
      stopImpersonating: mockStopImpersonating,
    });
    render(<ImpersonationBanner />);
    expect(screen.getByText('superuser')).toBeDefined();
  });

  it('calls stopImpersonating when exit button is clicked', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: 'John Doe', username: 'jdoe', role: 'admin' },
      stopImpersonating: mockStopImpersonating,
    });
    render(<ImpersonationBanner />);
    const exitBtn = screen.getByRole('button');
    fireEvent.click(exitBtn);
    expect(mockStopImpersonating).toHaveBeenCalledOnce();
  });

  it('has role alert on the banner', () => {
    useAuth.mockReturnValue({
      isImpersonating: true,
      impersonationTarget: { fullName: 'John', username: 'j', role: null },
      stopImpersonating: mockStopImpersonating,
    });
    render(<ImpersonationBanner />);
    expect(screen.getByRole('alert')).toBeDefined();
  });
});
