/**
 * Tests for authAPI.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock axios (used directly by authAPI for login/fetchCsrfToken)
const mockAxios = vi.hoisted(() => ({
  post: vi.fn(() => Promise.resolve({ data: { token: 'abc' } })),
  get: vi.fn(() => Promise.resolve({ data: {} })),
  create: vi.fn(() => ({
    get: vi.fn(),
    post: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  })),
}));

vi.mock('axios', () => ({ default: mockAxios }));

// Mock the shared api instance from ./api
vi.mock('../api', () => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: {} })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: null })),
  },
  API_BASE_URL: '/api',
  getCsrfToken: vi.fn(() => 'csrf-token'),
}));

import { api } from '../api';
import { authAPI, userAPI, notificationAPI } from '../authAPI';

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({ data: {} });
  api.post.mockResolvedValue({ data: {} });
  api.put.mockResolvedValue({ data: {} });
  api.patch.mockResolvedValue({ data: {} });
  api.delete.mockResolvedValue({ data: null });
  mockAxios.post.mockResolvedValue({ data: { token: 'abc' } });
  mockAxios.get.mockResolvedValue({ data: {} });
});

// ── authAPI ───────────────────────────────────────────────────────────────────
describe('authAPI', () => {
  it('login calls axios.post to /api/auth/token/ with credentials', async () => {
    mockAxios.post.mockResolvedValueOnce({ data: { access: 'tok' } });
    const result = await authAPI.login({ username: 'admin', password: 'pass' });
    expect(mockAxios.post).toHaveBeenCalledWith(
      '/api/auth/token/',
      { username: 'admin', password: 'pass' },
      expect.objectContaining({ withCredentials: true })
    );
    expect(result).toEqual({ access: 'tok' });
  });

  it('logout calls api.post auth/logout/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await authAPI.logout();
    expect(api.post).toHaveBeenCalledWith('auth/logout/');
  });

  it('logout resolves even if api.post throws', async () => {
    api.post.mockRejectedValueOnce(new Error('fail'));
    await expect(authAPI.logout()).resolves.toBeUndefined();
  });

  it('getCurrentUser calls GET user/', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 1, username: 'admin' } });
    const result = await authAPI.getCurrentUser();
    expect(api.get).toHaveBeenCalledWith('user/');
    expect(result).toEqual({ id: 1, username: 'admin' });
  });

  it('fetchCsrfToken calls axios.get /api/auth/csrf/', async () => {
    mockAxios.get.mockResolvedValueOnce({ data: {} });
    await authAPI.fetchCsrfToken();
    expect(mockAxios.get).toHaveBeenCalledWith(
      '/api/auth/csrf/',
      expect.objectContaining({ withCredentials: true })
    );
  });
});

// ── userAPI (from authAPI.js) ─────────────────────────────────────────────────
describe('userAPI (authAPI)', () => {
  it('getUsers calls GET users/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    const result = await userAPI.getUsers();
    expect(api.get).toHaveBeenCalledWith('users/', { params: {} });
    expect(result).toEqual([]);
  });

  it('getProfile calls GET user/', async () => {
    api.get.mockResolvedValueOnce({ data: { username: 'admin' } });
    const result = await userAPI.getProfile();
    expect(api.get).toHaveBeenCalledWith('user/');
    expect(result).toEqual({ username: 'admin' });
  });

  it('updateProfile calls PUT user/', async () => {
    api.put.mockResolvedValueOnce({ data: { username: 'updated' } });
    const result = await userAPI.updateProfile({ username: 'updated' });
    expect(api.put).toHaveBeenCalledWith('user/', { username: 'updated' });
    expect(result).toEqual({ username: 'updated' });
  });

  it('changePassword calls POST users/:id/change_password/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await userAPI.changePassword(1, { new_password: 'NewPass1!' });
    expect(api.post).toHaveBeenCalledWith('users/1/change_password/', {
      new_password: 'NewPass1!',
    });
  });
});

// ── notificationAPI ───────────────────────────────────────────────────────────
describe('notificationAPI', () => {
  it('getAll calls GET notifications/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    const result = await notificationAPI.getAll({ unread: true });
    expect(api.get).toHaveBeenCalledWith('notifications/', { params: { unread: true } });
    expect(result).toEqual([]);
  });

  it('get calls GET notifications/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 1 } });
    await notificationAPI.get(1);
    expect(api.get).toHaveBeenCalledWith('notifications/1/');
  });

  it('markRead calls PATCH notifications/:id/ with is_read: true', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await notificationAPI.markRead(1);
    expect(api.patch).toHaveBeenCalledWith('notifications/1/', { is_read: true });
  });

  it('markAllRead calls POST notifications/mark_all_read/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await notificationAPI.markAllRead();
    expect(api.post).toHaveBeenCalledWith('notifications/mark_all_read/');
  });

  it('clearAll calls DELETE notifications/clear_all/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await notificationAPI.clearAll();
    expect(api.delete).toHaveBeenCalledWith('notifications/clear_all/');
  });

  it('getSummary calls GET notifications/summary/', async () => {
    api.get.mockResolvedValueOnce({ data: { unread: 5 } });
    const result = await notificationAPI.getSummary();
    expect(api.get).toHaveBeenCalledWith('notifications/summary/');
    expect(result).toEqual({ unread: 5 });
  });

  it('delete calls DELETE notifications/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await notificationAPI.delete(1);
    expect(api.delete).toHaveBeenCalledWith('notifications/1/');
  });
});
