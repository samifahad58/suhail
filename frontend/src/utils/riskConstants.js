/**
 * CRMS Risk Constants & UI Helpers
 * ----------------------------------
 * Pure frontend constants (levels, statuses, badge classes) and band lookup.
 * Calculation logic (score = likelihood × impact) lives exclusively in the backend.
 * Use riskAPI.calculateScore() / useRiskCalculator hook for authoritative scores.
 */

/** Risk level labels — NCA NFCRM-1:2025 */
export const RISK_LEVELS = Object.freeze({
  NOT_ASSESSED: 'Not Assessed',
  VERY_LOW: 'Very Low',
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High',
  CATASTROPHIC: 'Catastrophic',
});

/** Professional Enterprise workflow statuses */
export const RISK_STATUS = Object.freeze({
  DRAFT: 'Draft',
  ASSESSED: 'Assessed',
  TREATED: 'Treated',
  CLOSED: 'Closed',
});

/** Score → band mapping (mirrors backend DEFAULT_BANDS) */
const BANDS = [
  { max: 3, level: RISK_LEVELS.VERY_LOW, color: 'green', severity: 'Very Low', action: 'Accept' },
  { max: 9, level: RISK_LEVELS.LOW, color: 'lightgreen', severity: 'Low', action: 'Monitor' },
  {
    max: 15,
    level: RISK_LEVELS.MODERATE,
    color: 'orange',
    severity: 'Moderate',
    action: 'Respond',
  },
  { max: 20, level: RISK_LEVELS.HIGH, color: 'red', severity: 'High', action: 'Response Required' },
  {
    max: 25,
    level: RISK_LEVELS.CATASTROPHIC,
    color: 'darkred',
    severity: 'Catastrophic',
    action: 'Immediate Action',
  },
];

const NOT_ASSESSED_BAND = Object.freeze({
  max: 0,
  level: RISK_LEVELS.NOT_ASSESSED,
  color: 'gray',
  severity: 'Not Assessed',
  action: 'Assess',
});

/**
 * Return the display band for an arbitrary numeric score.
 * Returns "Not Assessed" band for 0 / null / undefined.
 */
export function bandForScore(score) {
  const s = Number(score);
  if (!s || s <= 0) return NOT_ASSESSED_BAND;
  return BANDS.find((b) => s <= b.max) || BANDS[BANDS.length - 1];
}

/**
 * Tailwind badge class for a risk level string.
 * @param {string} level — one of RISK_LEVELS values
 */
export function getRiskBadgeClass(level) {
  const map = {
    [RISK_LEVELS.NOT_ASSESSED]:
      'bg-slate-500/20 text-slate-500 border-slate-500/30 dark:text-slate-400',
    [RISK_LEVELS.VERY_LOW]: 'bg-green-500/20 text-green-600 border-green-500/30',
    [RISK_LEVELS.LOW]: 'bg-lime-500/20 text-lime-600 border-lime-500/30',
    [RISK_LEVELS.MODERATE]: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
    [RISK_LEVELS.HIGH]: 'bg-red-500/20 text-red-600 border-red-500/30',
    [RISK_LEVELS.CATASTROPHIC]: 'bg-red-900/20 text-red-800 border-red-900/30',
  };
  return `inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${map[level] || map[RISK_LEVELS.MODERATE]}`;
}

/** Default acceptable risk threshold — above this triggers Exception Workflow */
export const DEFAULT_ACCEPTABLE_RISK_THRESHOLD = RISK_LEVELS.LOW;

/**
 * Whether a risk level exceeds the acceptable threshold.
 * @param {string} riskLevel — result level from band lookup
 * @param {string} [acceptableThreshold] — defaults to DEFAULT_ACCEPTABLE_RISK_THRESHOLD
 */
export function isAboveAcceptableThreshold(
  riskLevel,
  acceptableThreshold = DEFAULT_ACCEPTABLE_RISK_THRESHOLD
) {
  const order = [
    RISK_LEVELS.NOT_ASSESSED,
    RISK_LEVELS.VERY_LOW,
    RISK_LEVELS.LOW,
    RISK_LEVELS.MODERATE,
    RISK_LEVELS.HIGH,
    RISK_LEVELS.CATASTROPHIC,
  ];
  const idxLevel = order.indexOf(riskLevel);
  const idxThreshold = order.indexOf(acceptableThreshold);
  return idxLevel >= 0 && idxLevel > idxThreshold;
}
