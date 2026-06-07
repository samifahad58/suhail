/**
 * reportHelpers.js — Shared utilities for generateRiskReport PDF and DOCX.
 * @module utils/risk-report/reportHelpers
 */

/** Returns severity metadata for a risk score */
export const SEV = (score) => {
  const s = Number(score) || 0;
  if (s <= 4) return { label: 'Low', pdfRgb: [187, 247, 208], hex: 'BBF7D0', textRgb: [6, 78, 59] };
  if (s <= 9)
    return { label: 'Medium', pdfRgb: [254, 240, 138], hex: 'FEF08A', textRgb: [92, 60, 0] };
  if (s <= 15)
    return { label: 'High', pdfRgb: [254, 215, 170], hex: 'FED7AA', textRgb: [124, 45, 18] };
  return { label: 'Very High', pdfRgb: [254, 202, 202], hex: 'FECACA', textRgb: [153, 27, 27] };
};

export const IMPACT_LABEL = (n) =>
  ['', 'Very Low', 'Low', 'Medium', 'High', 'Very High'][Number(n)] || '—';

export const DECISION_TEXT = (key) =>
  ({
    reduce: 'Risk will be reduced and accepted',
    avoid: 'Risk will be avoided',
    transfer: 'Risk will be transferred',
    accept: 'Risk will be accepted',
    escalate: 'Risk will be escalated',
  })[key] ?? String(key || '—');

export const TYPE_LABEL = (key) =>
  ({
    cyber: 'Cyber Security',
    physical: 'Physical Security',
    operational: 'Operational',
    compliance: 'Compliance',
    thirdParty: 'Third Party',
  })[key] ?? String(key || 'General');

/** Truncate long strings */
export const trunc = (str, n) => {
  const s = String(str || '');
  return s.length > n ? s.slice(0, n) + '…' : s;
};

export const todayStr = () => new Date().toISOString().split('T')[0];

/** Trigger a file download via Blob */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}
