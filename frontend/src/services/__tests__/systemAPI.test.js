/**
 * Tests for systemAPI.js
 *
 * systemAPI.js creates its own axios instance (not shared api from ./api).
 * We mock axios at module level so axios.create returns a mock instance.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock must be defined before imports due to hoisting.
// Use vi.hoisted to ensure the mockInstance is available inside vi.mock factory.
const mockInstance = vi.hoisted(() => ({
  get: vi.fn(() => Promise.resolve({ data: [] })),
  post: vi.fn(() => Promise.resolve({ data: {} })),
  put: vi.fn(() => Promise.resolve({ data: {} })),
  patch: vi.fn(() => Promise.resolve({ data: {} })),
  delete: vi.fn(() => Promise.resolve({ data: null })),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock('axios', () => {
  const mockAxios = {
    create: vi.fn(() => mockInstance),
    post: vi.fn(() => Promise.resolve({ data: {} })),
  };
  return { default: mockAxios };
});

import {
  userAPI,
  roleAPI,
  customRoleAPI,
  permissionMatrixAPI,
  permissionsMapAPI,
  groupAPI,
  settingsAPI,
  dashboardAPI,
  logsAPI,
  auditAPI,
  backupAPI,
  departmentAPI,
} from '../systemAPI';

beforeEach(() => {
  vi.clearAllMocks();
  // Reset mocks to default resolution
  mockInstance.get.mockResolvedValue({ data: [] });
  mockInstance.post.mockResolvedValue({ data: {} });
  mockInstance.patch.mockResolvedValue({ data: {} });
  mockInstance.put.mockResolvedValue({ data: {} });
  mockInstance.delete.mockResolvedValue({ data: null });
});

// ── userAPI ───────────────────────────────────────────────────────────────────
describe('userAPI', () => {
  it('getUsers calls GET /users/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ id: 1 }] });
    const result = await userAPI.getUsers();
    expect(mockInstance.get).toHaveBeenCalledWith('/users/', { params: {} });
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getUsers passes params', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [] });
    await userAPI.getUsers({ role: 'admin' });
    expect(mockInstance.get).toHaveBeenCalledWith('/users/', { params: { role: 'admin' } });
  });

  it('getUser calls GET /users/:id/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: { id: 1 } });
    const result = await userAPI.getUser(1);
    expect(mockInstance.get).toHaveBeenCalledWith('/users/1/');
    expect(result).toEqual({ id: 1 });
  });

  it('createUser calls POST /users/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: { id: 2 } });
    const result = await userAPI.createUser({ username: 'test' });
    expect(mockInstance.post).toHaveBeenCalledWith('/users/', { username: 'test' });
    expect(result).toEqual({ id: 2 });
  });

  it('updateUser calls PATCH /users/:id/', async () => {
    mockInstance.patch.mockResolvedValueOnce({ data: { id: 1 } });
    const result = await userAPI.updateUser(1, { email: 'a@b.com' });
    expect(mockInstance.patch).toHaveBeenCalledWith('/users/1/', { email: 'a@b.com' });
    expect(result).toEqual({ id: 1 });
  });

  it('deleteUser calls DELETE /users/:id/ and returns success', async () => {
    mockInstance.delete.mockResolvedValueOnce({ data: null });
    const result = await userAPI.deleteUser(1);
    expect(mockInstance.delete).toHaveBeenCalledWith('/users/1/');
    expect(result).toEqual({ success: true });
  });

  it('changePassword calls POST /users/:id/change_password/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await userAPI.changePassword(1, 'newpass123');
    expect(mockInstance.post).toHaveBeenCalledWith('/users/1/change_password/', {
      new_password: 'newpass123',
    });
  });

  it('bulkStatusUpdate calls POST /users/bulk_status_update/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await userAPI.bulkStatusUpdate([1, 2], true);
    expect(mockInstance.post).toHaveBeenCalledWith('/users/bulk_status_update/', {
      user_ids: [1, 2],
      is_active: true,
    });
  });

  it('bulkAssignRole calls POST /users/bulk_assign_role/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await userAPI.bulkAssignRole([1], 'admin');
    expect(mockInstance.post).toHaveBeenCalledWith('/users/bulk_assign_role/', {
      user_ids: [1],
      role: 'admin',
    });
  });

  it('impersonate calls POST /users/:id/impersonate/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await userAPI.impersonate(5);
    expect(mockInstance.post).toHaveBeenCalledWith('/users/5/impersonate/');
  });
});

// ── roleAPI ───────────────────────────────────────────────────────────────────
describe('roleAPI', () => {
  it('getRoles calls GET /users/roles_summary/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ id: 'admin' }] });
    const result = await roleAPI.getRoles();
    expect(mockInstance.get).toHaveBeenCalledWith('/users/roles_summary/');
    expect(result).toEqual([{ id: 'admin' }]);
  });

  it('getRoles returns fallback array on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('Network error'));
    const result = await roleAPI.getRoles();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty('id');
  });

  it('assignRole calls PATCH /users/:id/', async () => {
    mockInstance.patch.mockResolvedValueOnce({ data: {} });
    await roleAPI.assignRole(1, 'admin');
    expect(mockInstance.patch).toHaveBeenCalledWith('/users/1/', { role: 'admin' });
  });

  it('getPermissions returns empty array', async () => {
    const result = await roleAPI.getPermissions();
    expect(result).toEqual([]);
  });
});

// ── customRoleAPI ─────────────────────────────────────────────────────────────
describe('customRoleAPI', () => {
  it('getAll calls GET /custom-roles/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [] });
    const result = await customRoleAPI.getAll();
    expect(mockInstance.get).toHaveBeenCalledWith('/custom-roles/');
    expect(result).toEqual([]);
  });

  it('create calls POST /custom-roles/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: { id: 1 } });
    await customRoleAPI.create({ name: 'Custom Auditor' });
    expect(mockInstance.post).toHaveBeenCalledWith('/custom-roles/', { name: 'Custom Auditor' });
  });

  it('update calls PATCH /custom-roles/:id/', async () => {
    mockInstance.patch.mockResolvedValueOnce({ data: {} });
    await customRoleAPI.update(1, { name: 'Updated Role' });
    expect(mockInstance.patch).toHaveBeenCalledWith('/custom-roles/1/', { name: 'Updated Role' });
  });

  it('delete calls DELETE /custom-roles/:id/ and returns success', async () => {
    mockInstance.delete.mockResolvedValueOnce({ data: null });
    const result = await customRoleAPI.delete(1);
    expect(mockInstance.delete).toHaveBeenCalledWith('/custom-roles/1/');
    expect(result).toEqual({ success: true });
  });
});

// ── permissionMatrixAPI ───────────────────────────────────────────────────────
describe('permissionMatrixAPI', () => {
  it('getAll calls GET /permission-matrix/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [] });
    const result = await permissionMatrixAPI.getAll();
    expect(mockInstance.get).toHaveBeenCalledWith('/permission-matrix/', { params: {} });
    expect(result).toEqual([]);
  });

  it('bulkSave calls POST /permission-matrix/bulk_save/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await permissionMatrixAPI.bulkSave([{ role: 'admin', perm: 'read' }]);
    expect(mockInstance.post).toHaveBeenCalledWith('/permission-matrix/bulk_save/', {
      entries: [{ role: 'admin', perm: 'read' }],
    });
  });
});

// ── permissionsMapAPI ─────────────────────────────────────────────────────────
describe('permissionsMapAPI', () => {
  it('get calls GET /permissions-map/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: {} });
    await permissionsMapAPI.get();
    expect(mockInstance.get).toHaveBeenCalledWith('/permissions-map/');
  });
});

// ── groupAPI ──────────────────────────────────────────────────────────────────
describe('groupAPI', () => {
  it('getGroups calls GET /groups/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ id: 1 }] });
    const result = await groupAPI.getGroups();
    expect(mockInstance.get).toHaveBeenCalledWith('/groups/');
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getGroups returns empty array on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('fail'));
    const result = await groupAPI.getGroups();
    expect(result).toEqual([]);
  });

  it('createGroup calls POST /groups/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: { id: 1 } });
    await groupAPI.createGroup({ name: 'Risk Team' });
    expect(mockInstance.post).toHaveBeenCalledWith('/groups/', { name: 'Risk Team' });
  });

  it('deleteGroup calls DELETE /groups/:id/ and returns success', async () => {
    mockInstance.delete.mockResolvedValueOnce({ data: null });
    const result = await groupAPI.deleteGroup(1);
    expect(mockInstance.delete).toHaveBeenCalledWith('/groups/1/');
    expect(result).toEqual({ success: true });
  });
});

// ── settingsAPI ───────────────────────────────────────────────────────────────
describe('settingsAPI', () => {
  it('getSettings calls GET /system/settings/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ key: 'theme' }] });
    const result = await settingsAPI.getSettings();
    expect(mockInstance.get).toHaveBeenCalledWith('/system/settings/', { params: {} });
    expect(result).toEqual([{ key: 'theme' }]);
  });

  it('getSettings returns empty array on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('404'));
    const result = await settingsAPI.getSettings();
    expect(result).toEqual([]);
  });

  it('getSetting calls GET /system/settings/:id/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: { id: 1 } });
    const result = await settingsAPI.getSetting(1);
    expect(mockInstance.get).toHaveBeenCalledWith('/system/settings/1/');
    expect(result).toEqual({ id: 1 });
  });

  it('getSetting returns null on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('fail'));
    const result = await settingsAPI.getSetting(99);
    expect(result).toBeNull();
  });

  it('createSetting calls POST /system/settings/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await settingsAPI.createSetting({ key: 'theme', value: 'dark' });
    expect(mockInstance.post).toHaveBeenCalledWith('/system/settings/', {
      key: 'theme',
      value: 'dark',
    });
  });

  it('updateSetting calls POST /system/settings/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await settingsAPI.updateSetting({ key: 'theme', value: 'light' });
    expect(mockInstance.post).toHaveBeenCalledWith('/system/settings/', {
      key: 'theme',
      value: 'light',
    });
  });

  it('bulkUpdateSettings calls POST /system/settings/bulk_update/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await settingsAPI.bulkUpdateSettings([{ key: 'a', value: '1' }]);
    expect(mockInstance.post).toHaveBeenCalledWith('/system/settings/bulk_update/', {
      settings: [{ key: 'a', value: '1' }],
    });
  });

  it('uploadLogo calls POST /system/settings/upload_logo/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await settingsAPI.uploadLogo('base64data');
    expect(mockInstance.post).toHaveBeenCalledWith('/system/settings/upload_logo/', {
      logo: 'base64data',
    });
  });
});

// ── dashboardAPI ──────────────────────────────────────────────────────────────
describe('dashboardAPI', () => {
  it('getDashboardStats returns empty object', async () => {
    const result = await dashboardAPI.getDashboardStats();
    expect(result).toEqual({});
  });

  it('getKPIs calls GET /dashboard/kpis/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: { metric: 5 } });
    const result = await dashboardAPI.getKPIs();
    expect(mockInstance.get).toHaveBeenCalledWith('/dashboard/kpis/');
    expect(result).toEqual({ metric: 5 });
  });

  it('getKPIs returns empty object on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('fail'));
    const result = await dashboardAPI.getKPIs();
    expect(result).toEqual({});
  });
});

// ── logsAPI ───────────────────────────────────────────────────────────────────
describe('logsAPI', () => {
  it('getLogs calls GET /audit-logs/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [] });
    const result = await logsAPI.getLogs();
    expect(mockInstance.get).toHaveBeenCalledWith('/audit-logs/', { params: {} });
    expect(result).toEqual([]);
  });
});

// ── auditAPI (from systemAPI) ─────────────────────────────────────────────────
describe('auditAPI (systemAPI)', () => {
  it('getAuditLogs calls GET /audit-logs/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getAuditLogs();
    expect(mockInstance.get).toHaveBeenCalledWith('/audit-logs/', { params: {} });
  });
});

// ── backupAPI ─────────────────────────────────────────────────────────────────
describe('backupAPI', () => {
  it('getBackups calls GET /system/backups/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ id: 1 }] });
    const result = await backupAPI.getBackups();
    expect(mockInstance.get).toHaveBeenCalledWith('/system/backups/');
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getBackups returns empty array on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('fail'));
    const result = await backupAPI.getBackups();
    expect(result).toEqual([]);
  });

  it('createBackup calls POST /system/backups/create_backup/ with backup_type', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: { id: 1 } });
    await backupAPI.createBackup('incremental');
    expect(mockInstance.post).toHaveBeenCalledWith('/system/backups/create_backup/', {
      backup_type: 'incremental',
    });
  });

  it('createBackup defaults to full backup type', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await backupAPI.createBackup();
    expect(mockInstance.post).toHaveBeenCalledWith('/system/backups/create_backup/', {
      backup_type: 'full',
    });
  });
});

// ── departmentAPI (from systemAPI) ────────────────────────────────────────────
describe('departmentAPI (systemAPI)', () => {
  it('getDepartments calls GET /departments/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: [{ id: 1 }] });
    const result = await departmentAPI.getDepartments();
    expect(mockInstance.get).toHaveBeenCalledWith('/departments/');
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getDepartments returns empty array on error', async () => {
    mockInstance.get.mockRejectedValueOnce(new Error('fail'));
    const result = await departmentAPI.getDepartments();
    expect(result).toEqual([]);
  });

  it('getDepartment calls GET /departments/:id/', async () => {
    mockInstance.get.mockResolvedValueOnce({ data: { id: 1 } });
    const result = await departmentAPI.getDepartment(1);
    expect(mockInstance.get).toHaveBeenCalledWith('/departments/1/');
    expect(result).toEqual({ id: 1 });
  });

  it('createDepartment calls POST /departments/', async () => {
    mockInstance.post.mockResolvedValueOnce({ data: {} });
    await departmentAPI.createDepartment({ name: 'Finance' });
    expect(mockInstance.post).toHaveBeenCalledWith('/departments/', { name: 'Finance' });
  });

  it('updateDepartment calls PATCH /departments/:id/', async () => {
    mockInstance.patch.mockResolvedValueOnce({ data: {} });
    await departmentAPI.updateDepartment(1, { name: 'Finance Dept' });
    expect(mockInstance.patch).toHaveBeenCalledWith('/departments/1/', { name: 'Finance Dept' });
  });

  it('deleteDepartment calls DELETE /departments/:id/ and returns success', async () => {
    mockInstance.delete.mockResolvedValueOnce({ data: null });
    const result = await departmentAPI.deleteDepartment(1);
    expect(mockInstance.delete).toHaveBeenCalledWith('/departments/1/');
    expect(result).toEqual({ success: true });
  });
});
