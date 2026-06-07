import { describe, it, expect, vi } from 'vitest';
import {
  SEV,
  IMPACT_LABEL,
  DECISION_TEXT,
  TYPE_LABEL,
  trunc,
  todayStr,
  downloadBlob,
} from '../risk-report/reportHelpers';

describe('SEV', () => {
  it('returns Low for score <= 4', () => {
    expect(SEV(4).label).toBe('Low');
    expect(SEV(0).label).toBe('Low');
    expect(SEV(1).label).toBe('Low');
  });

  it('returns Medium for score 5-9', () => {
    expect(SEV(5).label).toBe('Medium');
    expect(SEV(9).label).toBe('Medium');
  });

  it('returns High for score 10-15', () => {
    expect(SEV(10).label).toBe('High');
    expect(SEV(15).label).toBe('High');
  });

  it('returns Very High for score > 15', () => {
    expect(SEV(16).label).toBe('Very High');
    expect(SEV(25).label).toBe('Very High');
  });

  it('returns object with pdfRgb array', () => {
    const result = SEV(5);
    expect(Array.isArray(result.pdfRgb)).toBe(true);
    expect(result.pdfRgb.length).toBe(3);
  });

  it('returns object with hex string', () => {
    const result = SEV(5);
    expect(typeof result.hex).toBe('string');
    expect(result.hex.length).toBe(6);
  });

  it('returns object with textRgb array', () => {
    const result = SEV(5);
    expect(Array.isArray(result.textRgb)).toBe(true);
  });

  it('handles string number input', () => {
    expect(SEV('10').label).toBe('High');
  });

  it('handles null/undefined as 0 → Low', () => {
    expect(SEV(null).label).toBe('Low');
    expect(SEV(undefined).label).toBe('Low');
  });
});

describe('IMPACT_LABEL', () => {
  it('returns Very Low for 1', () => {
    expect(IMPACT_LABEL(1)).toBe('Very Low');
  });

  it('returns Low for 2', () => {
    expect(IMPACT_LABEL(2)).toBe('Low');
  });

  it('returns Medium for 3', () => {
    expect(IMPACT_LABEL(3)).toBe('Medium');
  });

  it('returns High for 4', () => {
    expect(IMPACT_LABEL(4)).toBe('High');
  });

  it('returns Very High for 5', () => {
    expect(IMPACT_LABEL(5)).toBe('Very High');
  });

  it('returns — for 0', () => {
    expect(IMPACT_LABEL(0)).toBe('—');
  });

  it('returns — for out of range', () => {
    expect(IMPACT_LABEL(6)).toBe('—');
    expect(IMPACT_LABEL(99)).toBe('—');
  });

  it('handles string number', () => {
    expect(IMPACT_LABEL('3')).toBe('Medium');
  });
});

describe('DECISION_TEXT', () => {
  it('returns a string for Mitigate', () => {
    const result = DECISION_TEXT('Mitigate');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns a string for Accept', () => {
    const result = DECISION_TEXT('Accept');
    expect(typeof result).toBe('string');
  });

  it('returns a string for Transfer', () => {
    const result = DECISION_TEXT('Transfer');
    expect(typeof result).toBe('string');
  });

  it('returns a string for Avoid', () => {
    const result = DECISION_TEXT('Avoid');
    expect(typeof result).toBe('string');
  });

  it('returns fallback for unknown key', () => {
    const result = DECISION_TEXT('UnknownStrategy');
    expect(typeof result).toBe('string');
  });
});

describe('TYPE_LABEL', () => {
  it('returns a string', () => {
    const result = TYPE_LABEL('operational');
    expect(typeof result).toBe('string');
  });

  it('handles unknown type', () => {
    const result = TYPE_LABEL('unknown_type_xyz');
    expect(typeof result).toBe('string');
  });
});

describe('trunc', () => {
  it('truncates long strings when n provided', () => {
    const long = 'a'.repeat(200);
    const result = trunc(long, 100);
    expect(result.length).toBeLessThan(200);
  });

  it('keeps short strings intact', () => {
    expect(trunc('hello', 100)).toBe('hello');
  });

  it('handles null gracefully', () => {
    const result = trunc(null, 50);
    expect(typeof result).toBe('string');
  });

  it('handles undefined gracefully', () => {
    const result = trunc(undefined, 50);
    expect(typeof result).toBe('string');
  });

  it('respects max length — appends ellipsis', () => {
    const result = trunc('hello world', 5);
    expect(result).toBe('hello…');
    expect(result.length).toBeLessThan(20);
  });

  it('returns string unchanged when shorter than n', () => {
    expect(trunc('hi', 10)).toBe('hi');
  });
});

describe('todayStr', () => {
  it('returns a non-empty string', () => {
    const result = todayStr();
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('contains year digits', () => {
    const result = todayStr();
    expect(result).toMatch(/20\d\d/);
  });
});

describe('downloadBlob', () => {
  it('is a function', () => {
    expect(typeof downloadBlob).toBe('function');
  });

  it('calls URL.createObjectURL', () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    globalThis.URL.createObjectURL = createObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURL;

    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = origCreate(tag);
      if (tag === 'a') el.click = vi.fn();
      return el;
    });

    const blob = new Blob(['test'], { type: 'text/plain' });
    downloadBlob(blob, 'test.txt');
    expect(createObjectURL).toHaveBeenCalled();

    vi.restoreAllMocks();
  });
});
