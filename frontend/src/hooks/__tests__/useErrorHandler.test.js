/**
 * Tests for useErrorHandler hook
 */
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useErrorHandler } from '../useErrorHandler';

describe('useErrorHandler', () => {
  it('initializes with null error', () => {
    const { result } = renderHook(() => useErrorHandler());
    expect(result.current.error).toBeNull();
  });

  it('returns handleError and clearError functions', () => {
    const { result } = renderHook(() => useErrorHandler());
    expect(typeof result.current.handleError).toBe('function');
    expect(typeof result.current.clearError).toBe('function');
  });

  it('sets error for 500 status', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ response: { status: 500 } });
    });
    expect(result.current.error).toBeTruthy();
    expect(typeof result.current.error).toBe('string');
  });

  it('sets error for 401 status', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ response: { status: 401 } });
    });
    expect(result.current.error).toBeTruthy();
  });

  it('sets error for 403 status', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ response: { status: 403 } });
    });
    expect(result.current.error).toBeTruthy();
  });

  it('sets error for 404 status', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ response: { status: 404 } });
    });
    expect(result.current.error).toBeTruthy();
  });

  it('sets error for 422 status', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ response: { status: 422 } });
    });
    expect(result.current.error).toBeTruthy();
  });

  it('uses response.data.detail for other status codes', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({
        response: { status: 400, data: { detail: 'Bad request details' } },
      });
    });
    expect(result.current.error).toContain('Bad request details');
  });

  it('sets error when request was made but no response', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ request: {} });
    });
    expect(result.current.error).toBeTruthy();
  });

  it('uses error.message for other errors', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ message: 'Custom error' });
    });
    expect(result.current.error).toBe('Custom error');
  });

  it('returns error message string', () => {
    const { result } = renderHook(() => useErrorHandler());
    let returnedMessage;
    act(() => {
      returnedMessage = result.current.handleError({ message: 'Test error' });
    });
    expect(returnedMessage).toBe('Test error');
  });

  it('clearError resets error to null', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ message: 'Error' });
    });
    expect(result.current.error).toBeTruthy();
    act(() => {
      result.current.clearError();
    });
    expect(result.current.error).toBeNull();
  });

  it('accepts context parameter in handleError', () => {
    const { result } = renderHook(() => useErrorHandler());
    act(() => {
      result.current.handleError({ message: 'Context error' }, 'test-context');
    });
    expect(result.current.error).toBe('Context error');
  });
});
