import { describe, it, expect } from 'vitest';
import {
  sanitizeHTML,
  sanitizeInput,
  validateInput,
  generateCSRFToken,
  CSP_CONFIG,
  SECURITY_HEADERS,
  SESSION_CONFIG,
  CSRF_TOKEN_LENGTH,
  rateLimiters,
  RateLimiter,
  SessionManager,
} from '../security';

describe('sanitizeHTML', () => {
  it('escapes & character', () => {
    expect(sanitizeHTML('a & b')).toContain('&amp;');
  });

  it('escapes < character', () => {
    expect(sanitizeHTML('<script>')).toContain('&lt;');
  });

  it('escapes > character', () => {
    expect(sanitizeHTML('a>b')).toContain('&gt;');
  });

  it('escapes double quotes', () => {
    expect(sanitizeHTML('"quoted"')).toContain('&quot;');
  });

  it('escapes single quotes', () => {
    expect(sanitizeHTML("it's")).toContain('&#39;');
  });

  it('returns empty string for null', () => {
    expect(sanitizeHTML(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(sanitizeHTML(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(sanitizeHTML('')).toBe('');
  });

  it('preserves safe text content', () => {
    const result = sanitizeHTML('Hello World');
    expect(result).toContain('Hello');
    expect(result).toContain('World');
  });
});

describe('sanitizeInput.text', () => {
  it('removes < and > characters', () => {
    const result = sanitizeInput.text('<script>alert()</script>');
    expect(result).not.toContain('<');
    expect(result).not.toContain('>');
  });

  it('trims whitespace', () => {
    expect(sanitizeInput.text('  hello  ')).toBe('hello');
  });

  it('returns empty string for null', () => {
    expect(sanitizeInput.text(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(sanitizeInput.text(undefined)).toBe('');
  });

  it('preserves safe text', () => {
    expect(sanitizeInput.text('Hello World')).toBe('Hello World');
  });
});

describe('sanitizeInput.url', () => {
  it('returns empty string for null', () => {
    expect(sanitizeInput.url(null)).toBe('');
  });

  it('returns a string for javascript: input', () => {
    const result = sanitizeInput.url('javascript:alert(1)');
    expect(typeof result).toBe('string');
  });

  it('accepts http URLs', () => {
    const result = sanitizeInput.url('http://example.com');
    expect(result).toBeTruthy();
    expect(result.includes('example.com')).toBe(true);
  });

  it('accepts https URLs', () => {
    const result = sanitizeInput.url('https://example.com');
    expect(result).toBeTruthy();
    expect(result.includes('example.com')).toBe(true);
  });
});

describe('validateInput', () => {
  it('is an object', () => {
    expect(typeof validateInput).toBe('object');
  });

  it('has email validator', () => {
    expect(typeof validateInput.email).toBe('function');
  });

  it('validates correct email', () => {
    expect(validateInput.email('user@example.com')).toBe(true);
  });

  it('rejects invalid email', () => {
    expect(validateInput.email('not-an-email')).toBe(false);
  });

  it('has password validator', () => {
    expect(typeof validateInput.password).toBe('function');
  });

  it('rejects empty password', () => {
    const result = validateInput.password('');
    expect(result.valid).toBe(false);
  });

  it('rejects short password', () => {
    const result = validateInput.password('abc');
    expect(result.valid).toBe(false);
  });
});

describe('generateCSRFToken', () => {
  it('returns a string', () => {
    expect(typeof generateCSRFToken()).toBe('string');
  });

  it('returns non-empty token', () => {
    expect(generateCSRFToken().length).toBeGreaterThan(0);
  });

  it('returns token of CSRF_TOKEN_LENGTH', () => {
    expect(generateCSRFToken().length).toBe(CSRF_TOKEN_LENGTH);
  });

  it('returns unique tokens', () => {
    const t1 = generateCSRFToken();
    const t2 = generateCSRFToken();
    expect(t1).not.toBe(t2);
  });
});

describe('CSRF_TOKEN_LENGTH', () => {
  it('is a positive number', () => {
    expect(typeof CSRF_TOKEN_LENGTH).toBe('number');
    expect(CSRF_TOKEN_LENGTH).toBeGreaterThan(0);
  });
});

describe('RateLimiter', () => {
  it('can be instantiated', () => {
    const rl = new RateLimiter(10, 60000);
    expect(rl).toBeTruthy();
  });

  it('has isAllowed method', () => {
    const rl = new RateLimiter(10, 60000);
    expect(typeof rl.isAllowed).toBe('function');
  });

  it('has addRequest method', () => {
    const rl = new RateLimiter(10, 60000);
    expect(typeof rl.addRequest).toBe('function');
  });

  it('allows requests under limit', () => {
    const rl = new RateLimiter(10, 60000);
    expect(rl.isAllowed()).toBe(true);
  });

  it('blocks requests over limit', () => {
    const rl = new RateLimiter(2, 60000);
    rl.addRequest();
    rl.addRequest();
    expect(rl.isAllowed()).toBe(false);
  });
});

describe('rateLimiters', () => {
  it('is an object', () => {
    expect(typeof rateLimiters).toBe('object');
  });

  it('has login limiter', () => {
    expect(rateLimiters.login).toBeTruthy();
  });

  it('has register limiter', () => {
    expect(rateLimiters.register).toBeTruthy();
  });

  it('has export limiter', () => {
    expect(rateLimiters.export).toBeTruthy();
  });

  it('login limiter has isAllowed method', () => {
    expect(typeof rateLimiters.login.isAllowed).toBe('function');
  });
});

describe('CSP_CONFIG', () => {
  it('is an object', () => {
    expect(typeof CSP_CONFIG).toBe('object');
  });

  it('has at least one directive key', () => {
    expect(Object.keys(CSP_CONFIG).length).toBeGreaterThan(0);
  });
});

describe('SECURITY_HEADERS', () => {
  it('is an object', () => {
    expect(typeof SECURITY_HEADERS).toBe('object');
  });

  it('has at least one header', () => {
    expect(Object.keys(SECURITY_HEADERS).length).toBeGreaterThan(0);
  });
});

describe('SESSION_CONFIG', () => {
  it('is an object', () => {
    expect(typeof SESSION_CONFIG).toBe('object');
  });

  it('has timeout configuration', () => {
    const keys = Object.keys(SESSION_CONFIG);
    expect(keys.length).toBeGreaterThan(0);
  });
});

describe('SessionManager', () => {
  it('can be instantiated', () => {
    const sm = new SessionManager();
    expect(sm).toBeTruthy();
  });

  it('has start method', () => {
    const sm = new SessionManager();
    expect(typeof sm.start).toBe('function');
  });

  it('has stop method', () => {
    const sm = new SessionManager();
    expect(typeof sm.stop).toBe('function');
  });

  it('has updateLastActivity method', () => {
    const sm = new SessionManager();
    expect(typeof sm.updateLastActivity).toBe('function');
  });

  it('starts with isActive false', () => {
    const sm = new SessionManager();
    expect(sm.isActive).toBe(false);
  });
});
