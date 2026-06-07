/**
 * Authentication & user APIs — auth, user, notification.
 */
import axios from 'axios';
import { api, API_BASE_URL, getCsrfToken } from './api';

export const authAPI = {
  login: async (credentials) => {
    const response = await axios.post(
      `${API_BASE_URL}/auth/token/`,
      { username: credentials.username, password: credentials.password },
      { withCredentials: true, headers: { 'X-CSRFToken': getCsrfToken() } }
    );
    return response.data;
  },
  logout: async () => {
    try {
      await api.post('auth/logout/');
    } catch {
      // Ignore — cookies will expire anyway
    } finally {
      ['crms_user', 'crms_roles', 'crms_session_start', 'crms_last_activity'].forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {
          /* ignore */
        }
      });
    }
  },
  getCurrentUser: async () => {
    const response = await api.get('user/');
    return response.data;
  },
  fetchCsrfToken: async () => {
    await axios.get(`${API_BASE_URL}/auth/csrf/`, { withCredentials: true });
  },
};

export const userAPI = {
  getUsers: async (params = {}) => {
    const response = await api.get('users/', { params });
    return response.data;
  },
  getProfile: async () => {
    const response = await api.get('user/');
    return response.data;
  },
  updateProfile: async (userData) => {
    const response = await api.put('user/', userData);
    return response.data;
  },
  changePassword: async (userId, passwordData) => {
    const response = await api.post(`users/${userId}/change_password/`, passwordData);
    return response.data;
  },
};

export const notificationAPI = {
  getAll: (params) => api.get('notifications/', { params }).then((r) => r.data),
  get: (id) => api.get(`notifications/${id}/`).then((r) => r.data),
  markRead: (id) => api.patch(`notifications/${id}/`, { is_read: true }),
  markAllRead: () => api.post('notifications/mark_all_read/'),
  clearAll: () => api.delete('notifications/clear_all/'),
  getSummary: () => api.get('notifications/summary/').then((r) => r.data),
  delete: (id) => api.delete(`notifications/${id}/`),
};
