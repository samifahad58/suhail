/**
 * API Service Layer - CRMS Frontend
 *
 * Base axios configuration, interceptors, and re-exports from split modules.
 */

import axios from 'axios';
import { isPublicPath } from '../constants/publicPaths';

// Base API configuration
// Priority: VITE_API_URL env var → local dev fallback → production Railway URL
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? '/api' // Vite proxy → Django on port 8000. Same-origin = no cross-origin cookie issues.
    : 'https://crms-project-production.up.railway.app/api');

// Read Django's csrftoken cookie (set by GET /api/auth/csrf/)
const getCsrfToken = () => {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? match[1] : null;
};

// Flag to avoid infinite refresh loops
let _isRefreshing = false;
let _refreshSubscribers = [];

const _onRefreshed = () => {
  _refreshSubscribers.forEach((cb) => cb());
  _refreshSubscribers = [];
};

// Create axios instance — cookies sent automatically via withCredentials
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true, // Send HttpOnly auth cookies on every request
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — attach CSRF token for state-changing methods ────────
api.interceptors.request.use(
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

// ── Response interceptor — silent token refresh on 401 ───────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (_isRefreshing) {
        // Queue the request until the refresh finishes
        return new Promise((resolve, reject) => {
          _refreshSubscribers.push(() => {
            api(originalRequest).then(resolve).catch(reject);
          });
        });
      }

      _isRefreshing = true;
      try {
        // Refresh token lives in HttpOnly cookie — just POST, no body needed
        await axios.post(
          `${API_BASE_URL}/auth/token/refresh/`,
          {},
          { withCredentials: true, headers: { 'X-CSRFToken': getCsrfToken() } }
        );
        _onRefreshed();
        return api(originalRequest);
      } catch {
        // Refresh failed → clear non-sensitive storage and redirect to login
        ['crms_user', 'crms_roles', 'crms_session_start', 'crms_last_activity'].forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch {
            /* ignore */
          }
        });
        // Second-layer guard: do NOT hard-navigate to /login when the user
        // is already on a public route (/, /login, /403). A stray
        // background 401 on the landing page used to bounce visitors out
        // of the marketing site within a second. Protected routes still
        // redirect normally (RequireAuth handles those + this branch
        // fires for them).
        if (!isPublicPath()) {
          window.location.href = '/login';
        }
        return Promise.reject({
          ...error,
          isAuthError: true,
          message: 'Session expired. Please log in again.',
          handled: true,
        });
      } finally {
        _isRefreshing = false;
      }
    }

    if (!error.response) {
      return Promise.reject({
        ...error,
        isNetworkError: true,
        message: 'Network connection failed',
        handled: true,
      });
    }
    if (error.response?.status === 403) {
      return Promise.reject({
        ...error,
        isPermissionError: true,
        message: 'Insufficient permissions',
        handled: true,
      });
    }
    if (error.response?.status === 404) {
      return Promise.reject({
        ...error,
        isNotFoundError: true,
        message: 'Resource not found',
        handled: true,
      });
    }
    if (error.response?.status === 429) {
      const retryAfter =
        error.response.data?.retry_after ||
        parseInt(error.response.headers?.['retry-after'], 10) ||
        60;
      const message =
        error.response.data?.message || `تم تجاوز الحد المسموح. حاول بعد ${retryAfter} ثانية.`;
      console.warn('[RATE LIMIT]', message);
      return Promise.reject({
        ...error,
        isRateLimitError: true,
        rateLimitMessage: message,
        retryAfter,
        message,
        handled: true,
      });
    }

    if (error.response?.status === 500) {
      return Promise.reject({
        ...error,
        isServerError: true,
        message: 'Internal server error',
        handled: true,
      });
    }

    return Promise.reject(error);
  }
);

// Export base utilities (used by sub-modules like authAPI.js)
export { api, API_BASE_URL, getCsrfToken };

// ── Re-export all API modules for backward compatibility ─────────────────────
export * from './riskAPI';
export * from './complianceAPI';
export * from './governanceAPI';
export * from './auditAPI';
export * from './authAPI';
export * from './dashboardAPI';
export * from './apiUtils';
