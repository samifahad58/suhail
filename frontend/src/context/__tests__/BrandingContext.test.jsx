/**
 * Tests for BrandingContext.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { BrandingProvider, useBranding } from '../BrandingContext';

vi.mock('../../services/systemAPI', () => ({
  settingsAPI: {
    getSettings: vi.fn(() => Promise.resolve({ results: [] })),
  },
}));

vi.mock('../AuthContext', () => ({
  useAuth: vi.fn(() => ({ user: null })),
}));

const wrapper = ({ children }) => React.createElement(BrandingProvider, null, children);

describe('BrandingProvider / useBranding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('crms_org_settings');
    localStorage.removeItem('crms_org_logo');
  });

  it('throws when used outside BrandingProvider', () => {
    expect(() => {
      renderHook(() => useBranding());
    }).toThrow('useBranding must be used within a BrandingProvider');
  });

  it('provides branding object', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(result.current.branding).toBeDefined();
    expect(typeof result.current.branding).toBe('object');
  });

  it('provides organization_name in branding', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(result.current.branding.organization_name).toBeDefined();
  });

  it('provides updateBranding function', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(typeof result.current.updateBranding).toBe('function');
  });

  it('provides loadBrandingSettings function', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(typeof result.current.loadBrandingSettings).toBe('function');
  });

  it('updateBranding merges new values', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    act(() => {
      result.current.updateBranding({ organization_name: 'TestOrg' });
    });
    expect(result.current.branding.organization_name).toBe('TestOrg');
  });

  it('hydrates organization_name from localStorage nameEn', () => {
    localStorage.setItem('crms_org_settings', JSON.stringify({ nameEn: 'TestOrg' }));
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(result.current.branding.organization_name).toBe('TestOrg');
  });

  it('falls back to default name when localStorage is empty', () => {
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(result.current.branding.organization_name).toBeDefined();
    expect(result.current.branding.organization_name.length).toBeGreaterThan(0);
  });

  it('handles invalid JSON in localStorage gracefully', () => {
    localStorage.setItem('crms_org_settings', 'invalid-json');
    const { result } = renderHook(() => useBranding(), { wrapper });
    expect(result.current.branding.organization_name).toBeDefined();
  });

  it('sets window.updateBranding on mount', () => {
    const { unmount } = renderHook(() => useBranding(), { wrapper });
    expect(typeof window.updateBranding).toBe('function');
    unmount();
  });

  it('removes window.updateBranding on unmount', () => {
    const { unmount } = renderHook(() => useBranding(), { wrapper });
    unmount();
    expect(window.updateBranding).toBeUndefined();
  });
});
