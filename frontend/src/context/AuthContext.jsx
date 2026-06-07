/* eslint-disable react-refresh/only-export-components */
/**
 * AuthContext — Cookie-Based JWT Authentication
 * ===============================================
 * Tokens live exclusively in HttpOnly cookies (set/cleared by the server).
 * This file NEVER reads, writes, or stores tokens in localStorage or state.
 *
 * Non-sensitive data stored in localStorage:
 *   crms_user   — serialised user profile object
 *   crms_roles  — array of role strings
 *   crms_session_start / crms_last_activity — timestamps for inactivity timer
 */

import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { userAPI } from '../services/systemAPI';
import {
  USER_ROLES,
  ROLE_PERMISSIONS,
  PERMISSION_LEVELS,
  ROLE_HIERARCHY,
  ROUTE_ACCESS,
} from '../constants/roles';
import { sessionManager, SESSION_CONFIG } from '../utils/security';
import { isPublicPath } from '../constants/publicPaths';

// ── Impersonation metadata keys (user data only — NO tokens) ─────────────────
const IMP_KEY_USER = 'crms_imp_original_user';
const IMP_KEY_ROLES = 'crms_imp_original_roles';
const IMP_KEY_META = 'crms_imp_target';

// ── localStorage helpers ──────────────────────────────────────────────────────
const _ls = {
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  },
  get: (key) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  remove: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

const getPermissionLevel = (roles) => {
  if (!roles?.length) return 0;
  return Math.max(...roles.map((role) => ROLE_HIERARCHY[role] || 0));
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Impersonation state
  const [isImpersonating, setIsImpersonating] = useState(() => !!_ls.get(IMP_KEY_META));
  const [impersonationTarget, setImpersonationTarget] = useState(() => _ls.get(IMP_KEY_META));

  const navigate = useNavigate();

  // ── Shared cleanup ────────────────────────────────────────────────────────
  const _clearLocalState = useCallback(() => {
    sessionManager.stop();
    [
      SESSION_CONFIG.STORAGE_KEYS.USER,
      SESSION_CONFIG.STORAGE_KEYS.ROLES,
      SESSION_CONFIG.STORAGE_KEYS.SESSION_START,
      SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY,
    ].forEach((k) => _ls.remove(k));
    setUser(null);
    setRoles([]);
    setIsAuthenticated(false);
    setError(null);
    setLoading(false);
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    await authAPI.logout(); // Server clears HttpOnly cookies
    _clearLocalState();
    navigate('/login', { replace: true });
  }, [navigate, _clearLocalState]);

  // ── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      setError(null);

      if (!credentials.username || !credentials.password) {
        throw new Error('أدخل اسم المستخدم وكلمة المرور');
      }
      if (credentials.username.trim().length < 3) {
        throw new Error('اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
      }
      if (credentials.password.length < 6) {
        throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      }

      const sanitizedUsername = credentials.username.trim().replace(/[^a-zA-Z0-9_@.]/g, '');

      // POST to /api/auth/token/ — backend sets cookies, returns { user }
      const data = await authAPI.login({
        username: sanitizedUsername,
        password: credentials.password,
      });

      const userData = data.user;
      const userRoles = userData?.roles || (userData?.role ? [userData.role] : []);

      setUser(userData);
      setRoles(userRoles);
      setIsAuthenticated(true);

      // Persist non-sensitive profile data for page-refresh resilience
      _ls.set(SESSION_CONFIG.STORAGE_KEYS.USER, userData);
      _ls.set(SESSION_CONFIG.STORAGE_KEYS.ROLES, userRoles);

      sessionManager.start();
      if (!_ls.get(SESSION_CONFIG.STORAGE_KEYS.SESSION_START)) {
        _ls.set(SESSION_CONFIG.STORAGE_KEYS.SESSION_START, Date.now());
      }
      _ls.set(SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY, Date.now());

      setError(null);
      setLoading(false);
      return { success: true, user: userData };
    } catch (err) {
      if (err.response?.status === 429) {
        const retryAfter = err.response.data?.retry_after || 60;
        const msg =
          err.response.data?.message ||
          `تم تجاوز الحد المسموح من المحاولات. حاول مرة أخرى بعد ${retryAfter} ثانية.`;
        setError(msg);
        setLoading(false);
        return { success: false, error: msg, rateLimited: true, retryAfter };
      }
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        'فشل تسجيل الدخول';
      setError(msg);
      setLoading(false);
      return { success: false, error: msg };
    }
  }, []);

  // ── Init: verify session by calling /api/user/ ────────────────────────────
  useEffect(() => {
    // ── GUARD: skip the session probe on every public route ──
    // The probe was originally guarded only for /login, but the landing
    // page (/) is also public — and any 401 the probe receives there
    // trips the response interceptor in api.js, which hard-navigates the
    // browser to /login. Net effect: an unauthenticated visitor on the
    // marketing page got bounced to /login within ~1s of arrival.
    // Source of truth: src/constants/publicPaths.js.
    if (isPublicPath()) {
      setLoading(false);
      return;
    }

    const initializeAuth = async () => {
      try {
        // Try to restore cached profile (avoids a network round-trip flash)
        const cachedUser = _ls.get(SESSION_CONFIG.STORAGE_KEYS.USER);
        const cachedRoles = _ls.get(SESSION_CONFIG.STORAGE_KEYS.ROLES);
        if (cachedUser) {
          setUser(cachedUser);
          setRoles(Array.isArray(cachedRoles) ? cachedRoles : []);
          setIsAuthenticated(true);
        }

        // Always verify with the server (HttpOnly cookie is sent automatically)
        const freshUser = await authAPI.getCurrentUser();
        const freshRoles = freshUser.roles || (freshUser.role ? [freshUser.role] : []);

        setUser(freshUser);
        setRoles(freshRoles);
        setIsAuthenticated(true);
        setLoading(false);
        _ls.set(SESSION_CONFIG.STORAGE_KEYS.USER, freshUser);
        _ls.set(SESSION_CONFIG.STORAGE_KEYS.ROLES, freshRoles);

        sessionManager.start();
        if (!_ls.get(SESSION_CONFIG.STORAGE_KEYS.SESSION_START)) {
          _ls.set(SESSION_CONFIG.STORAGE_KEYS.SESSION_START, Date.now());
        }
        _ls.set(SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY, Date.now());
      } catch (_e) {
        _clearLocalState();
      }
    };

    initializeAuth();
  }, [_clearLocalState]);

  // ── Session inactivity timeout ────────────────────────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = setTimeout(() => logout(), 30 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, logout]);

  // ── Permission helpers ────────────────────────────────────────────────────
  const hasPermission = useCallback(
    (permission) => {
      if (!user || !roles.length) return false;
      for (const role of roles) {
        if ((ROLE_PERMISSIONS[role] || []).includes(permission)) return true;
      }
      return getPermissionLevel(roles) >= (PERMISSION_LEVELS[permission] || 0);
    },
    [user, roles]
  );

  const hasMinimumRole = useCallback(
    (requiredRole) => {
      if (!roles.length) return false;
      return getPermissionLevel(roles) >= (ROLE_PERMISSIONS[requiredRole] || 0);
    },
    [roles]
  );

  const canAccessRoute = useCallback(
    (route) => {
      const required = ROUTE_ACCESS[route];
      return !required || hasMinimumRole(required);
    },
    [hasMinimumRole]
  );

  const getPermissions = useCallback(() => {
    const all = new Set();
    roles.forEach((role) => (ROLE_PERMISSIONS[role] || []).forEach((p) => all.add(p)));
    return Array.from(all);
  }, [roles]);

  const hasAnyPermission = useCallback(
    (perms) => Array.isArray(perms) && perms.some((p) => hasPermission(p)),
    [hasPermission]
  );

  const getRoleDisplayName = useCallback((role) => USER_ROLES[role] || role, []);
  const hasAnyRole = useCallback(
    (rs) => Array.isArray(rs) && rs.some((r) => roles.includes(r)),
    [roles]
  );
  const hasRole = useCallback((role) => roles.includes(role), [roles]);

  // ── Impersonation ─────────────────────────────────────────────────────────
  /**
   * impersonateUser — calls backend, which sets a new access_token cookie
   * for the target user. We only persist non-sensitive metadata locally.
   */
  const impersonateUser = useCallback(
    async (targetUserId) => {
      try {
        const data = await userAPI.impersonate(targetUserId);

        // Save current admin profile (non-sensitive) to restore later
        _ls.set(IMP_KEY_USER, user);
        _ls.set(IMP_KEY_ROLES, roles);

        const meta = {
          userId: data.user.id,
          username: data.user.username,
          fullName: data.user.full_name || data.user.username,
          role: data.user.role || '',
        };
        _ls.set(IMP_KEY_META, meta);

        // Update React state to reflect the impersonated user
        const impRoles = data.user.roles?.length
          ? data.user.roles
          : data.user.role
            ? [data.user.role]
            : [];

        setUser(data.user);
        setRoles(impRoles);
        setIsImpersonating(true);
        setImpersonationTarget(meta);

        // NOTE: The backend must also update the access_token cookie to be
        // scoped to the target user for API calls to be authorised correctly.
        // If the backend impersonate endpoint only returns user data (no cookie),
        // API calls will still use the admin's cookie — which is acceptable for
        // UI preview but not for strict impersonation. Extend the backend view
        // to call _set_auth_cookies(response, refresh_for_target) if needed.

        return { success: true };
      } catch (err) {
        const msg = err.response?.data?.error || err.message || 'Impersonation failed';
        return { success: false, error: msg };
      }
    },
    [user, roles]
  );

  /** stopImpersonating — restores the admin's profile from localStorage. */
  const stopImpersonating = useCallback(() => {
    const origUser = _ls.get(IMP_KEY_USER);
    const origRoles = _ls.get(IMP_KEY_ROLES);

    if (origUser) {
      setUser(origUser);
      setRoles(Array.isArray(origRoles) ? origRoles : []);
      _ls.set(SESSION_CONFIG.STORAGE_KEYS.USER, origUser);
      _ls.set(SESSION_CONFIG.STORAGE_KEYS.ROLES, origRoles);
    }

    _ls.remove(IMP_KEY_USER);
    _ls.remove(IMP_KEY_ROLES);
    _ls.remove(IMP_KEY_META);

    setIsImpersonating(false);
    setImpersonationTarget(null);

    navigate('/admin/users');
  }, [navigate]);

  // ── Context value ─────────────────────────────────────────────────────────
  const value = useMemo(
    () => ({
      user,
      roles,
      isAuthenticated,
      loading,
      error,
      login,
      logout,
      hasPermission,
      hasMinimumRole,
      canAccessRoute,
      getPermissions,
      hasAnyPermission,
      getRoleDisplayName,
      hasAnyRole,
      hasRole,
      isImpersonating,
      impersonationTarget,
      impersonateUser,
      stopImpersonating,
    }),
    [
      user,
      roles,
      isAuthenticated,
      loading,
      error,
      login,
      logout,
      hasPermission,
      hasMinimumRole,
      canAccessRoute,
      getPermissions,
      hasAnyPermission,
      getRoleDisplayName,
      hasAnyRole,
      hasRole,
      isImpersonating,
      impersonationTarget,
      impersonateUser,
      stopImpersonating,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
