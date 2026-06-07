/**
 * Tiny utility helpers shared by the pdfReport service.
 */

/**
 * Natural sort comparator for codes like "A.5.1", "A.5.10", "1-2-3",
 * "3-1-1-3-a". Splits on dots, dashes, and slashes; compares numeric
 * segments numerically and non-numeric segments lexicographically.
 *
 *   ["A.5.1", "A.5.10", "A.5.2"].sort(byNaturalCode)
 *     → ["A.5.1", "A.5.2", "A.5.10"]
 *
 * Pass a `getCode` accessor for object arrays:
 *
 *   controls.sort((a, b) => byNaturalCode(a.control_id, b.control_id))
 */
const SEGMENT_SPLIT = /[.\-/]/;

export function byNaturalCode(a, b) {
  const sa = String(a ?? '').split(SEGMENT_SPLIT);
  const sb = String(b ?? '').split(SEGMENT_SPLIT);
  const len = Math.max(sa.length, sb.length);
  for (let i = 0; i < len; i += 1) {
    const xa = sa[i];
    const xb = sb[i];
    if (xa === undefined) return -1;
    if (xb === undefined) return 1;
    const na = Number(xa);
    const nb = Number(xb);
    const bothNumeric = Number.isFinite(na) && Number.isFinite(nb);
    if (bothNumeric) {
      if (na !== nb) return na - nb;
    } else {
      const cmp = xa.localeCompare(xb, 'en', { numeric: true });
      if (cmp !== 0) return cmp;
    }
  }
  return 0;
}

/** Convenience: sort an array of objects by a code field. Returns a new array. */
export function sortByCode(items, codeKey = 'control_id') {
  return [...items].sort((a, b) => byNaturalCode(a?.[codeKey], b?.[codeKey]));
}
