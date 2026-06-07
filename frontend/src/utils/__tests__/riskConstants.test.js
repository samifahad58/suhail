import { describe, it, expect } from 'vitest';
import {
  RISK_LEVELS,
  RISK_STATUS,
  bandForScore,
  getRiskBadgeClass,
  isAboveAcceptableThreshold,
  DEFAULT_ACCEPTABLE_RISK_THRESHOLD,
} from '../riskConstants';

describe('RISK_LEVELS', () => {
  it('has all expected levels', () => {
    expect(RISK_LEVELS.NOT_ASSESSED).toBe('Not Assessed');
    expect(RISK_LEVELS.VERY_LOW).toBe('Very Low');
    expect(RISK_LEVELS.LOW).toBe('Low');
    expect(RISK_LEVELS.MODERATE).toBe('Moderate');
    expect(RISK_LEVELS.HIGH).toBe('High');
    expect(RISK_LEVELS.CATASTROPHIC).toBe('Catastrophic');
  });

  it('is frozen', () => {
    expect(Object.isFrozen(RISK_LEVELS)).toBe(true);
  });
});

describe('RISK_STATUS', () => {
  it('has expected statuses', () => {
    expect(RISK_STATUS.DRAFT).toBe('Draft');
    expect(RISK_STATUS.ASSESSED).toBe('Assessed');
    expect(RISK_STATUS.TREATED).toBe('Treated');
    expect(RISK_STATUS.CLOSED).toBe('Closed');
  });
});

describe('bandForScore', () => {
  it('returns Not Assessed for 0', () => {
    expect(bandForScore(0).level).toBe('Not Assessed');
  });

  it('returns Not Assessed for null', () => {
    expect(bandForScore(null).level).toBe('Not Assessed');
  });

  it('returns Not Assessed for undefined', () => {
    expect(bandForScore(undefined).level).toBe('Not Assessed');
  });

  it('returns Very Low for score 1-3', () => {
    expect(bandForScore(1).level).toBe('Very Low');
    expect(bandForScore(3).level).toBe('Very Low');
  });

  it('returns Low for score 4-9', () => {
    expect(bandForScore(4).level).toBe('Low');
    expect(bandForScore(9).level).toBe('Low');
  });

  it('returns Moderate for score 10-15', () => {
    expect(bandForScore(10).level).toBe('Moderate');
    expect(bandForScore(15).level).toBe('Moderate');
  });

  it('returns High for score 16-20', () => {
    expect(bandForScore(16).level).toBe('High');
    expect(bandForScore(20).level).toBe('High');
  });

  it('returns Catastrophic for score 21-25', () => {
    expect(bandForScore(21).level).toBe('Catastrophic');
    expect(bandForScore(25).level).toBe('Catastrophic');
  });

  it('returns Catastrophic for score above 25', () => {
    expect(bandForScore(100).level).toBe('Catastrophic');
  });
});

describe('getRiskBadgeClass', () => {
  it('returns a class string for each level', () => {
    Object.values(RISK_LEVELS).forEach((level) => {
      const cls = getRiskBadgeClass(level);
      expect(cls).toContain('inline-flex');
      expect(cls).toContain('rounded-md');
    });
  });

  it('returns default class for unknown level', () => {
    const cls = getRiskBadgeClass('Unknown');
    expect(cls).toContain('inline-flex');
  });
});

describe('isAboveAcceptableThreshold', () => {
  it('returns false for Very Low (below default threshold)', () => {
    expect(isAboveAcceptableThreshold('Very Low')).toBe(false);
  });

  it('returns false for Low (equal to default threshold)', () => {
    expect(isAboveAcceptableThreshold('Low')).toBe(false);
  });

  it('returns true for Moderate (above default threshold)', () => {
    expect(isAboveAcceptableThreshold('Moderate')).toBe(true);
  });

  it('returns true for High', () => {
    expect(isAboveAcceptableThreshold('High')).toBe(true);
  });

  it('returns true for Catastrophic', () => {
    expect(isAboveAcceptableThreshold('Catastrophic')).toBe(true);
  });

  it('returns false for Not Assessed', () => {
    expect(isAboveAcceptableThreshold('Not Assessed')).toBe(false);
  });

  it('respects custom threshold', () => {
    expect(isAboveAcceptableThreshold('Moderate', 'Moderate')).toBe(false);
    expect(isAboveAcceptableThreshold('High', 'Moderate')).toBe(true);
  });
});
