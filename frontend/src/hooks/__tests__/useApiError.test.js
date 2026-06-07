/**
 * Tests for useApiError hook
 */
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useApiError } from '../useApiError';

describe('useApiError', () => {
  it('returns handleApiError function', () => {
    const { result } = renderHook(() => useApiError());
    expect(typeof result.current.handleApiError).toBe('function');
  });

  it('returns undefined for CanceledError (cancelled requests)', () => {
    const { result } = renderHook(() => useApiError());
    const error = { name: 'CanceledError' };
    const message = result.current.handleApiError(error);
    expect(message).toBeUndefined();
  });

  it('returns Arabic message for 400 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 400 } });
    expect(typeof message).toBe('string');
    expect(message.length).toBeGreaterThan(0);
  });

  it('returns Arabic message for 401 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 401 } });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for 403 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 403 } });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for 404 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 404 } });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for 422 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 422 } });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for 429 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 429 } });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for 500 status', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ response: { status: 500 } });
    expect(typeof message).toBe('string');
  });

  it('uses response.data.detail for unknown status codes', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({
      response: { status: 418, data: { detail: 'I am a teapot' } },
    });
    expect(message).toContain('teapot');
  });

  it('returns Arabic message for NETWORK_ERROR', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ code: 'NETWORK_ERROR' });
    expect(typeof message).toBe('string');
  });

  it('returns Arabic message for TIMEOUT', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({ code: 'TIMEOUT' });
    expect(typeof message).toBe('string');
  });

  it('returns default message for unknown error', () => {
    const { result } = renderHook(() => useApiError());
    const message = result.current.handleApiError({});
    expect(typeof message).toBe('string');
    expect(message.length).toBeGreaterThan(0);
  });
});
