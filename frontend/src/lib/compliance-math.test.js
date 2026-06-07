import { describe, it, expect } from 'vitest';
import { calculateComplianceRate, bucketControls } from './compliance-math';

describe('calculateComplianceRate', () => {
  it('returns null when every bucket is empty (no scorable controls)', () => {
    expect(calculateComplianceRate({})).toBeNull();
    expect(calculateComplianceRate({ compliant: 0, partial: 0, non_compliant: 0 })).toBeNull();
  });

  it('returns null when only NA controls exist — NA is excluded from the denominator', () => {
    expect(
      calculateComplianceRate({
        compliant: 0,
        partial: 0,
        non_compliant: 0,
        not_applicable: 25,
      })
    ).toBeNull();
  });

  it('returns 100 when every scorable control is compliant', () => {
    expect(calculateComplianceRate({ compliant: 10, partial: 0, non_compliant: 0 })).toBe(100);
  });

  it('returns 0 when every scorable control is non_compliant', () => {
    expect(calculateComplianceRate({ compliant: 0, partial: 0, non_compliant: 10 })).toBe(0);
  });

  it('credits a partial control as 0.5 — all-partial scores 50%', () => {
    expect(calculateComplianceRate({ compliant: 0, partial: 10, non_compliant: 0 })).toBe(50);
  });

  it('Phase 2.9 invariant: NA controls do not appear in numerator or denominator', () => {
    // 50 compliant + 10 partial + 20 non_compliant + 30 NA.
    // numerator   = 50 + 10*0.5 = 55
    // denominator = 50 + 10 + 20 = 80   (NA excluded)
    // rate        = 55 / 80 * 100 = 68.75 → rounds to 68.8 (1 decimal)
    expect(
      calculateComplianceRate({
        compliant: 50,
        partial: 10,
        non_compliant: 20,
        not_applicable: 30,
      })
    ).toBe(68.8);

    // Sanity check: adding NA must not move the rate. Drop NA → same answer.
    expect(
      calculateComplianceRate({
        compliant: 50,
        partial: 10,
        non_compliant: 20,
        not_applicable: 0,
      })
    ).toBe(68.8);
  });

  it('rounds to 1 decimal place', () => {
    // 1 compliant + 2 non_compliant: 1 / 3 * 100 = 33.333… → 33.3
    expect(calculateComplianceRate({ compliant: 1, partial: 0, non_compliant: 2 })).toBe(33.3);
  });
});

describe('bucketControls', () => {
  const statusOf = (c) => c.status;

  it('classifies each of the four canonical statuses into the right bucket', () => {
    const controls = [
      { status: 'compliant' },
      { status: 'compliant' },
      { status: 'partial' },
      { status: 'not_compliant' },
      { status: 'not_applicable' },
    ];
    expect(bucketControls(controls, statusOf)).toEqual({
      compliant: 2,
      partial: 1,
      non_compliant: 1,
      not_applicable: 1,
    });
  });

  it('treats unknown or undefined status as non_compliant (safe default)', () => {
    const controls = [{ status: 'unknown' }, { status: undefined }, { status: '' }];
    expect(bucketControls(controls, statusOf)).toEqual({
      compliant: 0,
      partial: 0,
      non_compliant: 3,
      not_applicable: 0,
    });
  });

  it('returns all-zero buckets for a null or empty input', () => {
    const zero = { compliant: 0, partial: 0, non_compliant: 0, not_applicable: 0 };
    expect(bucketControls([], statusOf)).toEqual(zero);
    expect(bucketControls(null, statusOf)).toEqual(zero);
    expect(bucketControls(undefined, statusOf)).toEqual(zero);
  });
});
