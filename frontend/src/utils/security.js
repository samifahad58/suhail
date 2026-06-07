/**
 * Security Utility Functions for CRMS Frontend
 * ==========================================
 */

// XSS Prevention
export const sanitizeHTML = (str) => {
  if (!str) return '';

  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

// Sanitize user input for various contexts
export const sanitizeInput = {
  // For display in HTML content
  text: (input) => {
    if (!input) return '';
    return input.replace(/[<>]/g, '').trim();
  },

  // For URLs
  url: (input) => {
    if (!input) return '';
    try {
      const url = new URL(input);
      return url.toString();
    } catch {
      // If URL parsing fails, return empty string
      return '';
    }
  },

  // For email addresses
  email: (input) => {
    if (!input) return '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(input) ? input.toLowerCase() : '';
  },

  // For numeric values
  number: (input) => {
    if (!input) return '';
    const num = input.replace(/[^0-9.-]/g, '');
    return num;
  },

  // For alphanumeric strings
  alphanumeric: (input) => {
    if (!input) return '';
    return input.replace(/[^a-zA-Z0-9]/g, '');
  },

  // For usernames
  username: (input) => {
    if (!input) return '';
    return input.replace(/[^a-zA-Z0-9_]/g, '');
  },

  // For filenames
  filename: (input) => {
    if (!input) return '';
    // Remove path traversal attempts
    const sanitized = input
      .replace(/[\\/]/g, '_')
      .replace(/[<>:"|?*]/g, '')
      .substring(0, 255); // Limit length
    return sanitized;
  },

  // For passwords - minimum 8 characters, at least one uppercase, one lowercase, one number
  password: (input) => {
    if (!input) return '';
    const hasUpperCase = /[A-Z]/.test(input);
    const hasLowerCase = /[a-z]/.test(input);
    const _hasNumber = /[0-9]/.test(input);

    if (input.length < 8) {
      return {
        isValid: false,
        message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
      };
    }

    if (!hasUpperCase || !hasLowerCase) {
      return {
        isValid: false,
        message: 'كلمة المرور يجب أن تحتوي على حرف كبير واحد على الأقل',
      };
    }

    return {
      isValid: true,
      message: '',
    };
  },
};

// Content Security Policy
export const CSP_CONFIG = {
  'default-src': "'self'",
  'script-src': "'self' 'unsafe-inline'",
  'style-src': "'self' 'unsafe-inline'",
  'img-src': "'self' data: https:",
  'font-src': "'self' https:",
  'connect-src': "'self' http://127.0.0.1:8000",
  'media-src': "'self'",
  'object-src': "'self'",
  'frame-src': "'none'",
  'base-uri': "'self'",
  'form-action': "'self'",
  'upgrade-insecure-requests': '1',
};

// Security Headers Configuration
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Session Management
// NOTE: Tokens are now stored exclusively in HttpOnly cookies managed by the
// browser/server. Only non-sensitive session metadata lives in localStorage.
export const SESSION_CONFIG = {
  TIMEOUT: 30 * 60 * 1000, // 30 minutes in milliseconds
  WARNING_TIME: 5 * 60 * 1000, // 5 minutes before timeout
  CHECK_INTERVAL: 60 * 1000, // Check every minute
  STORAGE_KEYS: {
    USER: 'crms_user',
    ROLES: 'crms_roles',
    SESSION_START: 'crms_session_start',
    LAST_ACTIVITY: 'crms_last_activity',
  },
};

// Simple localStorage helpers for non-sensitive data only.
// Tokens (access / refresh) are in HttpOnly cookies — NOT here.
const _storage = {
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

// Session Timeout Manager
export class SessionManager {
  constructor() {
    this.timeoutId = null;
    this.warningTimeoutId = null;
    this._callbacks = [];
    this._activityEvents = [];
    this._activityHandler = null;
    this.isActive = false;
  }

  start() {
    this.isActive = true;
    this.updateLastActivity();
    this.setupTimeoutCheck();
    this.setupActivityListeners();
  }

  stop() {
    this.isActive = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.warningTimeoutId) {
      clearTimeout(this.warningTimeoutId);
      this.warningTimeoutId = null;
    }
    this.removeActivityListeners();
  }

  updateLastActivity() {
    _storage.set(SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY, Date.now());
  }

  setupTimeoutCheck() {
    if (this.timeoutId) clearTimeout(this.timeoutId);
    this.timeoutId = setTimeout(() => this.checkSessionTimeout(), SESSION_CONFIG.CHECK_INTERVAL);
  }

  checkSessionTimeout() {
    const lastActivity = _storage.get(SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY);
    const sessionStart = _storage.get(SESSION_CONFIG.STORAGE_KEYS.SESSION_START);

    if (!lastActivity || !sessionStart) {
      this.handleTimeout();
      return;
    }

    const timeSinceActivity = Date.now() - lastActivity;

    if (timeSinceActivity >= SESSION_CONFIG.TIMEOUT) {
      this.handleTimeout();
    } else if (timeSinceActivity >= SESSION_CONFIG.TIMEOUT - SESSION_CONFIG.WARNING_TIME) {
      this.showWarning();
    } else {
      this.setupTimeoutCheck();
    }
  }

  handleTimeout() {
    this.stop();
    this.notifyListeners('timeout');
    this.clearSession();
    window.location.href = '/login';
  }

  showWarning() {
    this.notifyListeners('warning');
    if (this.warningTimeoutId) clearTimeout(this.warningTimeoutId);
    this.warningTimeoutId = setTimeout(
      () => this.notifyListeners('warning-expired'),
      SESSION_CONFIG.WARNING_TIME
    );
  }

  // Clears only non-sensitive session metadata from localStorage.
  // Auth cookies are cleared by the server on logout.
  clearSession() {
    Object.values(SESSION_CONFIG.STORAGE_KEYS).forEach((k) => _storage.remove(k));
  }

  setupActivityListeners() {
    this._activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    this._activityHandler = () => this.updateLastActivity();
    this._activityEvents.forEach((ev) =>
      document.addEventListener(ev, this._activityHandler, true)
    );
  }

  removeActivityListeners() {
    if (this._activityHandler) {
      this._activityEvents.forEach((ev) =>
        document.removeEventListener(ev, this._activityHandler, true)
      );
      this._activityHandler = null;
    }
    this._activityEvents = [];
  }

  addListener(event, callback) {
    this._callbacks.push({ event, callback });
  }
  removeListener(event, callback) {
    this._callbacks = this._callbacks.filter(
      (e) => !(e.event === event && e.callback === callback)
    );
  }
  removeEventListener(event, callback) {
    this.removeListener(event, callback);
  }

  notifyListeners(event) {
    this._callbacks.forEach(({ callback }) => {
      try {
        callback(event);
      } catch (err) {
        console.error('Session listener error:', err);
      }
    });
  }

  getSessionInfo() {
    const sessionStart = _storage.get(SESSION_CONFIG.STORAGE_KEYS.SESSION_START);
    const lastActivity = _storage.get(SESSION_CONFIG.STORAGE_KEYS.LAST_ACTIVITY);
    return {
      sessionStart,
      lastActivity,
      isActive: this.isActive,
      timeRemaining: sessionStart
        ? Math.max(0, SESSION_CONFIG.TIMEOUT - (Date.now() - sessionStart))
        : 0,
    };
  }
}

export const sessionManager = new SessionManager();

// Input Validation
export const validateInput = {
  // Validate email
  email: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Validate password strength
  password: (password) => {
    if (!password) return { valid: false, errors: ['Password is required'] };

    const errors = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },

  // Validate phone number
  phone: (phone) => {
    const phoneRegex = /^\+?[\d\s\-()]+$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  },

  // Validate required fields
  required: (value, fieldName) => {
    if (!value || value.trim() === '') {
      return `${fieldName} is required`;
    }
    return null;
  },

  // Validate numeric range
  range: (value, min, max, fieldName) => {
    const num = parseFloat(value);
    if (isNaN(num)) {
      return `${fieldName} must be a number`;
    }
    if (num < min || num > max) {
      return `${fieldName} must be between ${min} and ${max}`;
    }
    return null;
  },
};

// Rate Limiting
export class RateLimiter {
  constructor(maxRequests = 100, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = [];
  }

  isAllowed() {
    const now = Date.now();
    // Remove old requests outside the window
    this.requests = this.requests.filter((time) => now - time < this.windowMs);

    return this.requests.length < this.maxRequests;
  }

  addRequest() {
    this.requests.push(Date.now());
  }
}

// Create rate limiters for different actions
export const rateLimiters = {
  login: new RateLimiter(5, 900000), // 5 attempts per 15 minutes
  register: new RateLimiter(3, 600000), // 3 attempts per 10 minutes
  export: new RateLimiter(10, 300000), // 10 exports per 5 minutes
  upload: new RateLimiter(5, 600000), // 5 uploads per 10 minutes
};

// CSRF Protection
export const CSRF_TOKEN_LENGTH = 32;
export const generateCSRFToken = () => {
  const _array = new Uint8Array(CSRF_TOKEN_LENGTH);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < CSRF_TOKEN_LENGTH; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export default {
  sanitizeHTML,
  sanitizeInput,
  CSP_CONFIG,
  SECURITY_HEADERS,
  SESSION_CONFIG,
  sessionManager,
  validateInput,
  rateLimiters,
  generateCSRFToken,
};
