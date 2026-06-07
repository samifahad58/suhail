/**
 * Tests for dashboardAPI.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: {} })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: null })),
  },
}));

import { api } from '../api';
import { dashboardAPI, executiveReportAPI, searchAPI } from '../dashboardAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('dashboardAPI', () => {
  it('getSummary calls GET dashboard/summary/', async () => {
    api.get.mockResolvedValueOnce({ data: { total: 10 } });
    const result = await dashboardAPI.getSummary();
    expect(api.get).toHaveBeenCalledWith('dashboard/summary/');
    expect(result).toEqual({ data: { total: 10 } });
  });

  it('invalidateCache calls POST dashboard/invalidate-cache/', async () => {
    api.post.mockResolvedValueOnce({ data: { ok: true } });
    const result = await dashboardAPI.invalidateCache();
    expect(api.post).toHaveBeenCalledWith('dashboard/invalidate-cache/');
    expect(result).toEqual({ data: { ok: true } });
  });
});

describe('executiveReportAPI', () => {
  it('generate calls GET executive-report/', async () => {
    api.get.mockResolvedValueOnce({ data: { report: 'data' } });
    const result = await executiveReportAPI.generate();
    expect(api.get).toHaveBeenCalledWith('executive-report/', { params: {} });
    expect(result).toEqual({ report: 'data' });
  });

  it('generate passes params', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await executiveReportAPI.generate({ period: 'Q1' });
    expect(api.get).toHaveBeenCalledWith('executive-report/', { params: { period: 'Q1' } });
  });
});

describe('searchAPI', () => {
  it('search calls GET search/ with q, module, and limit params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await searchAPI.search('test query');
    expect(api.get).toHaveBeenCalledWith('search/', {
      params: { q: 'test query', module: '', limit: 20 },
    });
  });

  it('search passes custom module and limit', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await searchAPI.search('query', 'risks', 10);
    expect(api.get).toHaveBeenCalledWith('search/', {
      params: { q: 'query', module: 'risks', limit: 10 },
    });
  });
});
