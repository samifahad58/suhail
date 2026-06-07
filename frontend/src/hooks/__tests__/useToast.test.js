import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToast } from '../useToast';

describe('useToast', () => {
  it('returns toasts array and toast object', () => {
    const { result } = renderHook(() => useToast());
    expect(Array.isArray(result.current.toasts)).toBe(true);
    expect(typeof result.current.toast).toBe('object');
  });

  it('starts with empty toasts', () => {
    const { result } = renderHook(() => useToast());
    expect(result.current.toasts).toHaveLength(0);
  });

  it('toast has success, error, info methods', () => {
    const { result } = renderHook(() => useToast());
    expect(typeof result.current.toast.success).toBe('function');
    expect(typeof result.current.toast.error).toBe('function');
    expect(typeof result.current.toast.info).toBe('function');
  });

  it('adds a toast on success()', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.toast.success('Operation successful');
    });
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].message).toBe('Operation successful');
    expect(result.current.toasts[0].type).toBe('success');
  });

  it('adds a toast on error()', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.toast.error('Something went wrong');
    });
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].type).toBe('error');
  });

  it('adds a toast on info()', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.toast.info('FYI');
    });
    expect(result.current.toasts[0].type).toBe('info');
  });

  it('each toast has an id', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.toast.success('msg');
    });
    expect(result.current.toasts[0].id).toBeTruthy();
  });

  it('accumulates multiple toasts', () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      result.current.toast.success('First');
      result.current.toast.error('Second');
    });
    expect(result.current.toasts).toHaveLength(2);
  });
});
