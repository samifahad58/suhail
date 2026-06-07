/**
 * System Administration API Service
 * GRC Platform — admin & system management calls
 *
 * Base URL mapping (matches backend risks/urls.py router):
 *   Users              →  /api/users/
 *   Departments        →  /api/departments/
 *   Audit Logs         →  /api/audit-logs/
 *   Groups             →  /api/groups/
 *   Custom Roles       →  /api/custom-roles/
 *   Permission Matrix  →  /api/permission-matrix/
 *   Roles Summary      →  /api/users/roles_summary/
 */

import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'https://crms-project-production.up.railway.app/api');

const getCsrfToken = () => {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? match[1] : null;
};

// Single axios instance for all system/admin calls — cookie-based auth
const systemAPI = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  withCredentials: true, // Send HttpOnly auth cookies automatically
  headers: { 'Content-Type': 'application/json' },
});

// Attach CSRF token for state-changing requests
systemAPI.interceptors.request.use(
  (config) => {
    const method = (config.method || '').toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrf = getCsrfToken();
      if (csrf) config.headers['X-CSRFToken'] = csrf;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// On 401: attempt silent cookie refresh once, then redirect to login
systemAPI.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await axios.post(
          `${API_BASE}/auth/token/refresh/`,
          {},
          { withCredentials: true, headers: { 'X-CSRFToken': getCsrfToken() } }
        );
        return systemAPI(originalRequest);
      } catch {
        ['crms_user', 'crms_roles', 'crms_session_start', 'crms_last_activity'].forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch {
            /* ignore */
          }
        });
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── User Management API  →  /api/users/ ──────────────────────────────────────
export const userAPI = {
  getUsers: async (params = {}) => {
    const response = await systemAPI.get('/users/', { params });
    return response.data;
  },

  getUser: async (id) => {
    const response = await systemAPI.get(`/users/${id}/`);
    return response.data;
  },

  createUser: async (userData) => {
    const response = await systemAPI.post('/users/', userData);
    return response.data;
  },

  updateUser: async (id, userData) => {
    const response = await systemAPI.patch(`/users/${id}/`, userData);
    return response.data;
  },

  deleteUser: async (id) => {
    await systemAPI.delete(`/users/${id}/`);
    return { success: true };
  },

  changePassword: async (userId, newPassword) => {
    const response = await systemAPI.post(`/users/${userId}/change_password/`, {
      new_password: newPassword,
    });
    return response.data;
  },

  bulkStatusUpdate: async (userIds, isActive) => {
    const response = await systemAPI.post('/users/bulk_status_update/', {
      user_ids: userIds,
      is_active: isActive,
    });
    return response.data;
  },

  bulkAssignRole: async (userIds, role) => {
    const response = await systemAPI.post('/users/bulk_assign_role/', { user_ids: userIds, role });
    return response.data;
  },

  /** POST /api/users/{id}/impersonate/ — superuser only */
  impersonate: async (userId) => {
    const response = await systemAPI.post(`/users/${userId}/impersonate/`);
    return response.data;
  },
};

// ── Role API — uses new roles_summary endpoint ────────────────────────────────
export const roleAPI = {
  /** GET /api/users/roles_summary/ — returns [{id, name_en, user_count}, ...] */
  getRoles: async () => {
    try {
      const response = await systemAPI.get('/users/roles_summary/');
      return response.data;
    } catch {
      // Fallback: return hardcoded roles with 0 counts
      return [
        { id: 'admin', name_en: 'System Administrator', user_count: 0 },
        { id: 'grc_manager', name_en: 'GRC Manager / CISO', user_count: 0 },
        { id: 'governance_specialist', name_en: 'Governance Specialist', user_count: 0 },
        { id: 'risk_analyst', name_en: 'Risk Analyst', user_count: 0 },
        { id: 'risk_owner', name_en: 'Risk Owner', user_count: 0 },
        { id: 'compliance_specialist', name_en: 'Compliance Specialist', user_count: 0 },
        { id: 'auditor', name_en: 'Auditor', user_count: 0 },
      ];
    }
  },

  /** Assign role by patching the user's role field */
  assignRole: async (userId, role) => {
    const response = await systemAPI.patch(`/users/${userId}/`, { role });
    return response.data;
  },

  getPermissions: async () => [],
};

// ── Custom Roles API  →  /api/custom-roles/ ──────────────────────────────────
export const customRoleAPI = {
  getAll: async () => {
    const response = await systemAPI.get('/custom-roles/');
    return response.data;
  },

  create: async (data) => {
    const response = await systemAPI.post('/custom-roles/', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await systemAPI.patch(`/custom-roles/${id}/`, data);
    return response.data;
  },

  delete: async (id) => {
    await systemAPI.delete(`/custom-roles/${id}/`);
    return { success: true };
  },
};

// ── Permission Matrix API  →  /api/permission-matrix/ ────────────────────────
export const permissionMatrixAPI = {
  getAll: async (params = {}) => {
    const response = await systemAPI.get('/permission-matrix/', { params });
    return response.data;
  },

  bulkSave: async (entries) => {
    const response = await systemAPI.post('/permission-matrix/bulk_save/', { entries });
    return response.data;
  },
};

export const permissionsMapAPI = {
  /** GET /api/permissions-map/ — full visual role-permission map (admin only) */
  get: async () => {
    const response = await systemAPI.get('/permissions-map/');
    return response.data;
  },
};

// ── Groups API  →  /api/groups/ ──────────────────────────────────────────────
export const groupAPI = {
  getGroups: async () => {
    try {
      const response = await systemAPI.get('/groups/');
      return response.data;
    } catch {
      return [];
    }
  },

  createGroup: async (data) => {
    const response = await systemAPI.post('/groups/', data);
    return response.data;
  },

  deleteGroup: async (id) => {
    await systemAPI.delete(`/groups/${id}/`);
    return { success: true };
  },
};

// ── System Settings API — not yet exposed on backend (silent fallback) ────────
export const settingsAPI = {
  getSettings: async (params = {}) => {
    try {
      const response = await systemAPI.get('/system/settings/', { params });
      return response.data;
    } catch (error) {
      if (error?.response?.status !== 404) {
        console.error('Error fetching settings:', error);
      }
      return [];
    }
  },

  getSetting: async (id) => {
    try {
      const response = await systemAPI.get(`/system/settings/${id}/`);
      return response.data;
    } catch {
      return null;
    }
  },

  createSetting: async (settingData) => {
    const response = await systemAPI.post('/system/settings/', settingData);
    return response.data;
  },

  updateSetting: async (settingData) => {
    const response = await systemAPI.post('/system/settings/', settingData);
    return response.data;
  },

  bulkUpdateSettings: async (settings) => {
    const response = await systemAPI.post('/system/settings/bulk_update/', { settings });
    return response.data;
  },

  uploadLogo: async (logoData) => {
    const response = await systemAPI.post('/system/settings/upload_logo/', { logo: logoData });
    return response.data;
  },
};

// ── Dashboard API ─────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getDashboardStats: async () => ({}),

  getKPIs: async () => {
    try {
      const response = await systemAPI.get('/dashboard/kpis/');
      return response.data;
    } catch {
      return {};
    }
  },
};

// ── Logs / Audit API  →  /api/audit-logs/ ────────────────────────────────────
export const logsAPI = {
  getLogs: async (params = {}) => {
    const response = await systemAPI.get('/audit-logs/', { params });
    return response.data;
  },
};

export const auditAPI = {
  getAuditLogs: async (params = {}) => {
    const response = await systemAPI.get('/audit-logs/', { params });
    return response.data;
  },
};

// ── Backup API — not yet implemented on backend (silent fallback) ─────────────
export const backupAPI = {
  getBackups: async () => {
    try {
      const response = await systemAPI.get('/system/backups/');
      return response.data;
    } catch {
      return [];
    }
  },

  createBackup: async (backupType = 'full') => {
    const response = await systemAPI.post('/system/backups/create_backup/', {
      backup_type: backupType,
    });
    return response.data;
  },

  downloadBackup: async (backupId) => {
    const response = await systemAPI.get(`/system/backups/${backupId}/download_backup/`);
    if (response.data?.file_url) {
      const link = document.createElement('a');
      link.href = `${API_BASE.replace('/api', '')}${response.data.file_url}`;
      link.download = `backup_${new Date().toISOString().split('T')[0]}.sql`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    return response.data;
  },
};

// ── Department API  →  /api/departments/ ─────────────────────────────────────
export const departmentAPI = {
  getDepartments: async () => {
    try {
      const response = await systemAPI.get('/departments/');
      return response.data;
    } catch {
      return [];
    }
  },

  getDepartment: async (id) => {
    const response = await systemAPI.get(`/departments/${id}/`);
    return response.data;
  },

  createDepartment: async (departmentData) => {
    const response = await systemAPI.post('/departments/', departmentData);
    return response.data;
  },

  updateDepartment: async (id, departmentData) => {
    const response = await systemAPI.patch(`/departments/${id}/`, departmentData);
    return response.data;
  },

  deleteDepartment: async (id) => {
    await systemAPI.delete(`/departments/${id}/`);
    return { success: true };
  },
};

export default systemAPI;
