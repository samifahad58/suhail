/**
 * compliance-math — single source of truth for compliance percentage math.
 *
 * Why this file: prior to Phase 2.9 there were five+ inline implementations
 * of "% compliant" scattered across the adapter, serializers and dashboard
 * code, and they all silently bucketed NOT_APPLICABLE as `compliant`. The
 * SoA-correct behaviour is to exclude NA from the denominator entirely.
 *
 * Formula:
 *     denominator = compliant + partial + non_compliant
 *     numerator   = compliant + (partial * 0.5)
 *     rate        = numerator / denominator * 100
 *     not_applicable contributes to NEITHER side.
 *
 * Return value: a number 0-100, rounded to 1 decimal. When the denominator
 * is zero (a framework with only NA controls, or no controls at all) the
 * function returns `null` — callers must decide whether to render "—" or
 * 100% or hide the row. We do NOT silently coerce to 0 or 100 because both
 * are misleading.
 */

/**
 * @param {Object} buckets
 * @param {number} buckets.compliant
 * @param {number} buckets.partial
 * @param {number} buckets.non_compliant
 * @param {number} [buckets.not_applicable] - excluded from the denominator
 * @returns {number|null} 0-100 rounded to 1 decimal, or null if no scorable controls
 */
export function calculateComplianceRate({
  compliant = 0,
  partial = 0,
  non_compliant = 0,
  // not_applicable kept in the signature so destructuring caller code reads naturally,
  // but it does not enter the math at all.
  // eslint-disable-next-line no-unused-vars
  not_applicable = 0,
} = {}) {
  const denominator = compliant + partial + non_compliant;
  if (denominator <= 0) return null;
  const numerator = compliant + partial * 0.5;
  return Math.round((numerator / denominator) * 100 * 10) / 10;
}

/**
 * Walk a list of normalised control objects and return raw bucket counts.
 * Status resolution is delegated to a caller-supplied function so this
 * module stays free of NCAHelpers / model imports.
 *
 * @param {Array<object>} controls
 * @param {(c: object) => string} statusOf - returns one of:
 *   'compliant' | 'partial' | 'not_compliant' | 'not_applicable'
 */
export function bucketControls(controls, statusOf) {
  const out = { compliant: 0, partial: 0, non_compliant: 0, not_applicable: 0 };
  for (const c of controls || []) {
    const s = statusOf(c);
    if (s === 'compliant') out.compliant++;
    else if (s === 'partial') out.partial++;
    else if (s === 'not_applicable') out.not_applicable++;
    else out.non_compliant++; // default bucket for unknown / not_compliant
  }
  return out;
}
