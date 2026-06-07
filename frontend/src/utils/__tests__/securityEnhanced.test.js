/**
 * Tests for securityEnhanced.js — secureSanitize utility.
 * DOMPurify is mocked as it requires a full browser environment.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock DOMPurify — return input unchanged so we can test the wrapper logic
vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((input) => input || ''),
  },
}));

import { secureSanitize } from '../securityEnhanced';
import DOMPurify from 'dompurify';

beforeEach(() => {
  vi.clearAllMocks();
  // Default: DOMPurify.sanitize returns its first argument unchanged
  DOMPurify.sanitize.mockImplementation((input) => input || '');
});

// ── secureSanitize.html ───────────────────────────────────────────────────────
describe('secureSanitize.html', () => {
  it('returns empty string for null input', () => {
    expect(secureSanitize.html(null)).toBe('');
  });

  it('returns empty string for undefined input', () => {
    expect(secureSanitize.html(undefined)).toBe('');
  });

  it('returns empty string for empty string input', () => {
    expect(secureSanitize.html('')).toBe('');
  });

  it('calls DOMPurify.sanitize with the input', () => {
    secureSanitize.html('<p>Hello</p>');
    expect(DOMPurify.sanitize).toHaveBeenCalledWith('<p>Hello</p>', expect.any(Object));
  });

  it('returns DOMPurify output', () => {
    DOMPurify.sanitize.mockReturnValueOnce('<p>Safe</p>');
    const result = secureSanitize.html('<p>Hello<script>alert(1)</script></p>');
    expect(result).toBe('<p>Safe</p>');
  });

  it('passes configuration with ALLOWED_TAGS and ALLOWED_ATTR', () => {
    secureSanitize.html('<b>test</b>');
    const callArgs = DOMPurify.sanitize.mock.calls[0][1];
    expect(callArgs).toHaveProperty('ALLOWED_TAGS');
    expect(callArgs).toHaveProperty('ALLOWED_ATTR');
    expect(callArgs).toHaveProperty('FORBID_TAGS');
    expect(Array.isArray(callArgs.ALLOWED_TAGS)).toBe(true);
  });
});

// ── secureSanitize.text ───────────────────────────────────────────────────────
describe('secureSanitize.text', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.text(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(secureSanitize.text(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.text('')).toBe('');
  });

  it('removes < and > characters', () => {
    const result = secureSanitize.text('<script>alert(1)</script>');
    expect(result).not.toContain('<');
    expect(result).not.toContain('>');
  });

  it('removes javascript: protocol', () => {
    const result = secureSanitize.text('javascript:alert(1)');
    expect(result.toLowerCase()).not.toContain('javascript:');
  });

  it('removes event handler patterns like onclick=', () => {
    const result = secureSanitize.text('onclick=evil()');
    expect(result).not.toMatch(/on\w+=/i);
  });

  it('trims whitespace', () => {
    const result = secureSanitize.text('  hello  ');
    expect(result).toBe('hello');
  });

  it('passes safe text through unchanged', () => {
    const result = secureSanitize.text('Hello, World! 123');
    expect(result).toBe('Hello, World! 123');
  });
});

// ── secureSanitize.url ────────────────────────────────────────────────────────
describe('secureSanitize.url', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.url(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(secureSanitize.url(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.url('')).toBe('');
  });

  it('returns valid https URL unchanged', () => {
    const url = 'https://example.com/page';
    expect(secureSanitize.url(url)).toBe(url);
  });

  it('returns valid http URL unchanged', () => {
    const url = 'http://example.com';
    expect(secureSanitize.url(url)).toBe(url);
  });

  it('returns empty string for javascript: URL', () => {
    expect(secureSanitize.url('javascript:alert(1)')).toBe('');
  });

  it('returns empty string for invalid URL', () => {
    expect(secureSanitize.url('not-a-url')).toBe('');
  });

  it('returns empty string for data: URL', () => {
    expect(secureSanitize.url('data:text/html,<script>alert(1)</script>')).toBe('');
  });

  it('accepts mailto: URLs', () => {
    const result = secureSanitize.url('mailto:user@example.com');
    expect(result).toBe('mailto:user@example.com');
  });
});

// ── secureSanitize.email ──────────────────────────────────────────────────────
describe('secureSanitize.email', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.email(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(secureSanitize.email(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.email('')).toBe('');
  });

  it('returns valid email in lowercase', () => {
    expect(secureSanitize.email('User@Example.COM')).toBe('user@example.com');
  });

  it('returns empty string for invalid email', () => {
    expect(secureSanitize.email('not-an-email')).toBe('');
  });

  it('returns empty string for email without domain', () => {
    expect(secureSanitize.email('user@')).toBe('');
  });

  it('trims whitespace before validation', () => {
    expect(secureSanitize.email('  test@example.com  ')).toBe('test@example.com');
  });
});

// ── secureSanitize.phone ──────────────────────────────────────────────────────
describe('secureSanitize.phone', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.phone(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(secureSanitize.phone(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.phone('')).toBe('');
  });

  it('keeps digits, +, -, (, ), and spaces', () => {
    const result = secureSanitize.phone('+1 (555) 123-4567');
    expect(result).toBe('+1 (555) 123-4567');
  });

  it('removes letters and special characters', () => {
    const result = secureSanitize.phone('abc123@!#');
    expect(result).toBe('123');
  });
});

// ── secureSanitize.number ─────────────────────────────────────────────────────
describe('secureSanitize.number', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.number(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(secureSanitize.number(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.number('')).toBe('');
  });

  it('parses a valid number string', () => {
    expect(secureSanitize.number('42.5')).toBe(42.5);
  });

  it('returns 0 for non-numeric string', () => {
    expect(secureSanitize.number('abc')).toBe(0);
  });

  it('strips non-numeric characters and parses', () => {
    expect(secureSanitize.number('$100.50')).toBe(100.5);
  });
});

// ── secureSanitize.alphanumeric ───────────────────────────────────────────────
describe('secureSanitize.alphanumeric', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.alphanumeric(null)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.alphanumeric('')).toBe('');
  });

  it('keeps letters, numbers, and underscores', () => {
    expect(secureSanitize.alphanumeric('hello_World_123')).toBe('hello_World_123');
  });

  it('removes special characters and spaces', () => {
    expect(secureSanitize.alphanumeric('hello world!')).toBe('helloworld');
  });
});

// ── secureSanitize.username ───────────────────────────────────────────────────
describe('secureSanitize.username', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.username(null)).toBe('');
  });

  it('allows letters, numbers, underscores', () => {
    expect(secureSanitize.username('john_doe_123')).toBe('john_doe_123');
  });

  it('removes special characters', () => {
    expect(secureSanitize.username('user@name!')).toBe('username');
  });
});

// ── secureSanitize.filename ───────────────────────────────────────────────────
describe('secureSanitize.filename', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.filename(null)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.filename('')).toBe('');
  });

  it('replaces path separators with underscore', () => {
    const result = secureSanitize.filename('path/to/file.txt');
    expect(result).not.toContain('/');
    expect(result).toContain('_');
  });

  it('removes dangerous characters < > : " | ? *', () => {
    const result = secureSanitize.filename('file<>:"|?*.txt');
    expect(result).not.toMatch(/[<>:"|?*]/);
  });

  it('prevents directory traversal (..)', () => {
    const result = secureSanitize.filename('../../../etc/passwd');
    expect(result).not.toContain('..');
  });

  it('limits filename to 255 characters', () => {
    const longName = 'a'.repeat(300) + '.txt';
    const result = secureSanitize.filename(longName);
    expect(result.length).toBeLessThanOrEqual(255);
  });

  it('keeps normal filenames intact', () => {
    const result = secureSanitize.filename('report_2025.pdf');
    expect(result).toBe('report_2025.pdf');
  });
});

// ── secureSanitize.json ───────────────────────────────────────────────────────
describe('secureSanitize.json', () => {
  it('returns null for null input', () => {
    expect(secureSanitize.json(null)).toBeNull();
  });

  it('returns null for undefined', () => {
    expect(secureSanitize.json(undefined)).toBeNull();
  });

  it('parses valid JSON object string', () => {
    const result = secureSanitize.json('{"key":"value"}');
    expect(result).toEqual({ key: 'value' });
  });

  it('parses valid JSON array string', () => {
    const result = secureSanitize.json('[1,2,3]');
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns null for invalid JSON', () => {
    const result = secureSanitize.json('{invalid}');
    expect(result).toBeNull();
  });

  it('returns non-JSON string as-is (after text sanitization)', () => {
    const result = secureSanitize.json('plain text');
    expect(typeof result).toBe('string');
  });
});

// ── secureSanitize.sql ────────────────────────────────────────────────────────
describe('secureSanitize.sql', () => {
  it('returns empty string for null', () => {
    expect(secureSanitize.sql(null)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(secureSanitize.sql('')).toBe('');
  });

  it('removes SQL keywords like SELECT', () => {
    const result = secureSanitize.sql('SELECT * FROM users');
    expect(result.toUpperCase()).not.toContain('SELECT');
  });

  it('removes DROP keyword', () => {
    const result = secureSanitize.sql('DROP TABLE users');
    expect(result.toUpperCase()).not.toContain('DROP');
  });

  it('removes comment markers --', () => {
    const result = secureSanitize.sql('query -- comment');
    expect(result).not.toContain('--');
  });

  it('removes single quotes', () => {
    const result = secureSanitize.sql("it's a test");
    expect(result).not.toContain("'");
  });

  it('passes safe query through', () => {
    const result = secureSanitize.sql('normal search text 123');
    expect(result.trim()).toBeTruthy();
  });
});
