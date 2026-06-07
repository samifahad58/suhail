/**
 * Tests for usePagination hook
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import usePagination from '../usePagination';

describe('usePagination', () => {
  let mockFetch;

  beforeEach(() => {
    mockFetch = vi.fn();
  });

  it('initializes with default state', () => {
    mockFetch.mockResolvedValue([]);
    const { result } = renderHook(() => usePagination(mockFetch));
    expect(result.current.data).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.pagination.currentPage).toBe(1);
    expect(result.current.pagination.pageSize).toBe(50);
  });

  it('sets loading to true during fetch', async () => {
    let resolve;
    mockFetch.mockReturnValue(
      new Promise((res) => {
        resolve = res;
      })
    );
    const { result } = renderHook(() => usePagination(mockFetch));

    act(() => {
      result.current.fetchPage(1);
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {
      resolve([]);
    });
  });

  it('sets data from paginated envelope (results)', async () => {
    const paginatedResponse = {
      results: [{ id: 1 }, { id: 2 }],
      count: 2,
      total_pages: 1,
      current_page: 1,
      page_size: 50,
    };
    mockFetch.mockResolvedValueOnce(paginatedResponse);
    const { result } = renderHook(() => usePagination(mockFetch));

    await act(async () => {
      await result.current.fetchPage(1);
    });

    expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
    expect(result.current.pagination.totalCount).toBe(2);
    expect(result.current.loading).toBe(false);
  });

  it('sets data from plain array response', async () => {
    mockFetch.mockResolvedValueOnce([{ id: 1 }, { id: 2 }, { id: 3 }]);
    const { result } = renderHook(() => usePagination(mockFetch));

    await act(async () => {
      await result.current.fetchPage(1);
    });

    expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(result.current.pagination.totalCount).toBe(3);
  });

  it('handles raw axios response with .data property', async () => {
    mockFetch.mockResolvedValueOnce({
      data: {
        results: [{ id: 5 }],
        count: 1,
        total_pages: 1,
        current_page: 1,
      },
    });
    const { result } = renderHook(() => usePagination(mockFetch));

    await act(async () => {
      await result.current.fetchPage(1);
    });

    expect(result.current.data).toEqual([{ id: 5 }]);
  });

  it('sets error on fetch failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    const { result } = renderHook(() => usePagination(mockFetch));

    await act(async () => {
      await result.current.fetchPage(1);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it('passes page and pageSize to fetchFunction', async () => {
    mockFetch.mockResolvedValueOnce([]);
    const { result } = renderHook(() => usePagination(mockFetch, 25));

    await act(async () => {
      await result.current.fetchPage(2, 25, { status: 'open' });
    });

    expect(mockFetch).toHaveBeenCalledWith({ page: 2, page_size: 25, status: 'open' });
  });

  it('goToPage calls fetchPage with given page number', async () => {
    mockFetch.mockResolvedValue([]);
    const { result } = renderHook(() => usePagination(mockFetch));

    await act(async () => {
      await result.current.goToPage(3);
    });

    expect(mockFetch).toHaveBeenCalledWith(expect.objectContaining({ page: 3 }));
  });

  it('uses custom defaultPageSize', () => {
    mockFetch.mockResolvedValue([]);
    const { result } = renderHook(() => usePagination(mockFetch, 10));
    expect(result.current.pagination.pageSize).toBe(10);
  });
});
