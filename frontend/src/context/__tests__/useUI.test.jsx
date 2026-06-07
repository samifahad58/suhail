/**
 * Tests for context/useUI.js (UIProvider and useUI hook)
 */
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { UIProvider, useUI } from '../useUI';

// Wrapper that provides UIProvider for hooks that need it
const wrapper = ({ children }) => React.createElement(UIProvider, null, children);

describe('UIProvider / useUI', () => {
  it('throws when used outside UIProvider', () => {
    expect(() => {
      renderHook(() => useUI());
    }).toThrow('useUI must be used within a UIProvider');
  });

  it('provides theme state', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(result.current.theme).toBeDefined();
    expect(['dark', 'light']).toContain(result.current.theme);
  });

  it('provides lang state', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(result.current.lang).toBeDefined();
    expect(['ar', 'en']).toContain(result.current.lang);
  });

  it('provides setTheme function', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(typeof result.current.setTheme).toBe('function');
  });

  it('provides toggleTheme function', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(typeof result.current.toggleTheme).toBe('function');
  });

  it('provides setLang function', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(typeof result.current.setLang).toBe('function');
  });

  it('provides toggleLang function', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(typeof result.current.toggleLang).toBe('function');
  });

  it('provides t (translation) function', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(typeof result.current.t).toBe('function');
  });

  it('setTheme changes theme to light', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setTheme('light');
    });
    expect(result.current.theme).toBe('light');
  });

  it('setTheme changes theme to dark', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setTheme('light');
    });
    act(() => {
      result.current.setTheme('dark');
    });
    expect(result.current.theme).toBe('dark');
  });

  it('setTheme ignores invalid values', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    const initialTheme = result.current.theme;
    act(() => {
      result.current.setTheme('blue');
    });
    expect(result.current.theme).toBe(initialTheme);
  });

  it('toggleTheme switches between dark and light', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setTheme('dark');
    });
    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe('light');
    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe('dark');
  });

  it('setLang changes language to en', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('en');
    });
    expect(result.current.lang).toBe('en');
  });

  it('setLang changes language to ar', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('en');
    });
    act(() => {
      result.current.setLang('ar');
    });
    expect(result.current.lang).toBe('ar');
  });

  it('setLang ignores invalid values', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    const initialLang = result.current.lang;
    act(() => {
      result.current.setLang('fr');
    });
    expect(result.current.lang).toBe(initialLang);
  });

  it('toggleLang switches between ar and en', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('ar');
    });
    act(() => {
      result.current.toggleLang();
    });
    expect(result.current.lang).toBe('en');
    act(() => {
      result.current.toggleLang();
    });
    expect(result.current.lang).toBe('ar');
  });

  it('isRtl is true when lang is ar', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('ar');
    });
    expect(result.current.isRtl).toBe(true);
  });

  it('isRtl is false when lang is en', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('en');
    });
    expect(result.current.isRtl).toBe(false);
  });

  it('t function returns translation for known key', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    act(() => {
      result.current.setLang('ar');
    });
    const translated = result.current.t('nav.dashboard');
    expect(typeof translated).toBe('string');
  });

  it('t function returns key for unknown translation', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    const translated = result.current.t('totally.unknown.key');
    expect(translated).toBe('totally.unknown.key');
  });

  it('t function returns fallback when key not found and fallback provided', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    const translated = result.current.t('unknown.key', 'Fallback Text');
    expect(translated).toBe('Fallback Text');
  });

  it('exposes language alias', () => {
    const { result } = renderHook(() => useUI(), { wrapper });
    expect(result.current.language).toBe(result.current.lang);
  });
});
