import DOMPurify from 'dompurify';

// Enhanced input sanitization for security
export const secureSanitize = {
  // Sanitize HTML content to prevent XSS
  html: (dirty) => {
    if (!dirty) return '';

    return DOMPurify.sanitize(dirty, {
      ALLOWED_TAGS: [
        'p',
        'br',
        'strong',
        'em',
        'u',
        'i',
        'b',
        'span',
        'ul',
        'ol',
        'li',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'div',
        'section',
        'article',
        'header',
        'footer',
        'nav',
        'main',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
      ],
      ALLOWED_ATTR: [
        'class',
        'id',
        'style',
        'href',
        'target',
        'rel',
        'title',
        'alt',
        'width',
        'height',
        'colspan',
        'rowspan',
        'data-*',
      ],
      ALLOWED_URI_REGEXP:
        /^(?:(?:https?|ftp|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.:[^/s?#]|(?:www|ftp)\.|(?:mailto|tel|callto|sms|cid|xmpp):)/i,
      ADD_ATTR: ['target', 'rel'],
      FORBID_TAGS: ['script', 'object', 'embed', 'iframe', 'form', 'input', 'textarea'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    });
  },

  // Sanitize text content
  text: (text) => {
    if (!text) return '';

    return text
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim();
  },

  // Sanitize URLs
  url: (url) => {
    if (!url) return '';

    try {
      const sanitizedUrl = url.trim();

      // Allow only specific protocols
      const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:', 'ftp:'];
      const urlObj = new URL(sanitizedUrl);

      if (!allowedProtocols.includes(urlObj.protocol)) {
        return '';
      }

      // Prevent javascript: protocol
      if (urlObj.protocol === 'javascript:') {
        return '';
      }

      return sanitizedUrl;
    } catch (_error) {
      console.warn('Invalid URL provided to sanitize:', url);
      return '';
    }
  },

  // Sanitize email addresses
  email: (email) => {
    if (!email) return '';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const sanitizedEmail = email.trim().toLowerCase();

    return emailRegex.test(sanitizedEmail) ? sanitizedEmail : '';
  },

  // Sanitize phone numbers
  phone: (phone) => {
    if (!phone) return '';

    // Allow only digits, +, -, (, and spaces
    return phone.replace(/[^\d+\-()\s]/g, '');
  },

  // Sanitize numeric input
  number: (input) => {
    if (!input) return '';

    const num = input.replace(/[^\d.-]/g, '');
    return parseFloat(num) || 0;
  },

  // Sanitize alphanumeric input
  alphanumeric: (input) => {
    if (!input) return '';

    return input.replace(/[^a-zA-Z0-9_]/g, '');
  },

  // Sanitize usernames (allow letters, numbers, underscores)
  username: (input) => {
    if (!input) return '';

    return input.replace(/[^a-zA-Z0-9_]/g, '');
  },

  // Sanitize filenames
  filename: (input) => {
    if (!input) return '';

    return input
      .replace(/[\\/]/g, '_') // Replace path separators
      .replace(/[<>:"|?*]/g, '') // Remove dangerous characters
      .replace(/\.\./g, '.') // Prevent directory traversal
      .substring(0, 255); // Limit length
  },

  // Sanitize JSON data
  json: (data) => {
    if (!data) return null;

    try {
      // Remove any potential XSS from JSON strings
      if (typeof data === 'string') {
        data = secureSanitize.text(data);
      }

      // Additional validation before JSON.parse
      if (!data || typeof data !== 'string' || data.trim() === '') {
        return data;
      }
      // Check if it looks like JSON (starts with { or [)
      if (!data.trim().startsWith('{') && !data.trim().startsWith('[')) {
        return data;
      }

      return JSON.parse(data);
    } catch (error) {
      console.warn('Invalid JSON provided to sanitize:', error.message);
      return null;
    }
  },

  // Sanitize SQL queries (basic protection)
  sql: (query) => {
    if (!query) return '';

    // Remove common SQL injection patterns
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /(--|\/\*|\*\/|;|'|")/gi,
      /\bOR\b.*=.*\bAND\b/gi,
      /\bAND\b.*=.*\bOR\b/gi,
    ];

    let sanitized = query;
    sqlPatterns.forEach((pattern) => {
      sanitized = sanitized.replace(pattern, '');
    });

    return sanitized.trim();
  },
};

// Security headers for API requests
export const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self' http://127.0.0.1:8000; media-src 'self'; object-src 'self'; frame-src 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// CSRF token generation and validation
export const csrfProtection = {
  generateToken: () => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
  },

  validateToken: (token, storedToken) => {
    return token && storedToken && token === storedToken;
  },
};

// Rate limiting with enhanced security
export class SecureRateLimiter {
  constructor(maxRequests = 100, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = [];
    this.blockedUntil = null;
  }

  isAllowed(_key = 'default') {
    const now = Date.now();

    // Check if currently blocked
    if (this.blockedUntil && now < this.blockedUntil) {
      return false;
    }

    // Remove old requests outside of window
    this.requests = this.requests.filter((time) => now - time < this.windowMs);

    // Check rate limit
    if (this.requests.length >= this.maxRequests) {
      // Block for exponential backoff
      this.blockedUntil = now + this.windowMs * 2;
      return false;
    }

    this.requests.push(now);
    return true;
  }

  addRequest(key = 'default') {
    if (this.isAllowed(key)) {
      this.requests.push(Date.now());
    }
  }

  reset(_key = 'default') {
    this.requests = [];
    this.blockedUntil = null;
  }
}

// Production-safe logging
export const secureLogger = {
  log: (message, data = null) => {
    if (import.meta.env.DEV) {
      console.warn(message, data);
    }
  },

  error: (message, error = null) => {
    // Always log errors, but sanitize sensitive data in production
    if (import.meta.env.PROD) {
      console.error(message, error ? '[REDACTED]' : null);
    } else {
      console.error(message, error);
    }
  },

  warn: (message, data = null) => {
    if (import.meta.env.DEV) {
      console.warn(message, data);
    }
  },
};

export default {
  secureSanitize,
  securityHeaders,
  csrfProtection,
  SecureRateLimiter,
  secureLogger,
};
