/**
 * Tests for UIContext.jsx (the UIContext based on UIContextBase)
 * This tests the UIProvider defined in UIContext.jsx that wraps UIContextBase
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React, { useContext } from 'react';
import { renderHook, act } from '@testing-library/react';
import { UIProvider } from '../UIContext';

// Mock the translations module used by UIContext
vi.mock('../../locales/translations', () => ({
  getStoredLanguage: vi.fn(() => 'ar'),
  setStoredLanguage: vi.fn(),
  getStoredTheme: vi.fn(() => 'dark'),
  setStoredTheme: vi.fn(),
  t: vi.fn((lang, key) => key),
}));

// UIContext.jsx exports UIProvider but uses UIContextBase
// We need a hook to consume the context value
import UIContextBase from '../UIContextBase';

function useUIContextBase() {
  return useContext(UIContextBase);
}

const wrapper = ({ children }) => React.createElement(UIProvider, null, children);

describe('UIContext UIProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('crms_theme');
    localStorage.removeItem('crms_lang');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.lang = '';
    document.documentElement.dir = '';
  });

  it('renders children', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(result.current).toBeDefined();
  });

  it('provides theme value', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(result.current.theme).toBeDefined();
    expect(['dark', 'light']).toContain(result.current.theme);
  });

  it('provides language value', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(result.current.language).toBeDefined();
    expect(['ar', 'en']).toContain(result.current.language);
  });

  it('provides setTheme function', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(typeof result.current.setTheme).toBe('function');
  });

  it('provides setLanguage function', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(typeof result.current.setLanguage).toBe('function');
  });

  it('provides t function', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(typeof result.current.t).toBe('function');
  });

  it('provides isRtl boolean', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    expect(typeof result.current.isRtl).toBe('boolean');
  });

  it('setTheme changes theme to light', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setTheme('light');
    });
    expect(result.current.theme).toBe('light');
  });

  it('setTheme changes theme to dark', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setTheme('light');
      result.current.setTheme('dark');
    });
    expect(result.current.theme).toBe('dark');
  });

  it('setTheme ignores invalid values', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    const initial = result.current.theme;
    act(() => {
      result.current.setTheme('blue');
    });
    expect(result.current.theme).toBe(initial);
  });

  it('setLanguage changes language to en', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setLanguage('en');
    });
    expect(result.current.language).toBe('en');
  });

  it('setLanguage changes language to ar', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setLanguage('en');
      result.current.setLanguage('ar');
    });
    expect(result.current.language).toBe('ar');
  });

  it('setLanguage ignores invalid values', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    const initial = result.current.language;
    act(() => {
      result.current.setLanguage('fr');
    });
    expect(result.current.language).toBe(initial);
  });

  it('isRtl is true when language is ar', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setLanguage('ar');
    });
    expect(result.current.isRtl).toBe(true);
  });

  it('isRtl is false when language is en', () => {
    const { result } = renderHook(() => useUIContextBase(), { wrapper });
    act(() => {
      result.current.setLanguage('en');
    });
    expect(result.current.isRtl).toBe(false);
  });
});
