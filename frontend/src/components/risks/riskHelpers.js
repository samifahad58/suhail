// Risk Register helper functions and constants
// Extracted from RiskRegisterEntity.jsx

export const initialModalFormState = {
  assetId: '',

  title: '',

  description: '',

  threat: '',

  riskArea: '',

  threatSource: '',

  tacticalRisk: '',

  likelihood: 3,

  impact: 3,

  residualLikelihood: 3,

  residualImpact: 3,

  currentControls: '',

  currentControlType: '',

  controlEffectiveness: '',

  treatmentStrategy: 'Mitigate',

  treatmentControlType: '',

  startDate: '',

  dueDate: '',

  actionPlan: '',

  riskOwner: '',

  ownerSecondary: '',

  assessorPrimary: '',

  assessorSecondary: '',

  riskId: '',

  implementationStatus: '',

  libraryReference: '',

  // Library source FK (new explicit field)
  library_source: '',

  // Independent text copies auto-filled from the library
  risk_taxonomy: '',
  vulnerability: '',
  risk_scenario: '',
};

export function normalizeRiskFromApi(apiRisk) {
  if (!apiRisk || typeof apiRisk !== 'object') return null;

  return apiRisk;
}

export function parseCsvLine(line) {
  const out = [];

  let cur = '';

  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      const next = line[i + 1];

      if (inQuotes && next === '"') {
        cur += '"';

        i += 1;
      } else {
        inQuotes = !inQuotes;
      }

      continue;
    }

    if (ch === ',' && !inQuotes) {
      out.push(cur);

      cur = '';

      continue;
    }

    cur += ch;
  }

  out.push(cur);

  return out.map((v) => v.trim());
}

export function parseCsv(text) {
  const rawLines = String(text || '')
    .replace(/\r\n/g, '\n')

    .replace(/\r/g, '\n')

    .split('\n')

    .map((l) => l.trim())

    .filter(Boolean);

  if (!rawLines.length) return { headers: [], rows: [] };

  const headers = parseCsvLine(rawLines[0]);

  const rows = rawLines.slice(1).map((line) => {
    const cols = parseCsvLine(line);

    const row = {};

    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });

    return row;
  });

  return { headers, rows };
}

export function normalizeHeader(s) {
  return String(s || '')
    .trim()

    .toLowerCase()

    .replace(/[^a-z0-9]+/g, '_')

    .replace(/^_+|_+$/g, '');
}

export function coerceMaybeNumber(value) {
  if (value === null || value === undefined) return null;

  const s = String(value).trim();

  if (!s) return null;

  const n = Number(s);

  if (!Number.isNaN(n) && String(n) === s) return n;

  return s;
}

export function mapRuleFieldLabel(field, t) {
  const fallback = {
    status: 'Status',
    asset: 'Asset',
    owner: 'Owner',
    level: 'Risk Level',
    score: 'Score',
    title: 'Title',
    due: 'Due Date',
  };
  if (typeof t === 'function') {
    const key = `riskRegister.advanced.fields.${field}`;
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return fallback[field] ?? field;
}

export function mapRuleOpLabel(op, t) {
  const fallback = {
    eq: '=',
    neq: '!=',
    contains: 'contains',
    gte: '>=',
    lte: '<=',
    before: 'before',
    after: 'after',
  };
  if (typeof t === 'function') {
    const key = `riskRegister.advanced.ops.${op}`;
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return fallback[op] ?? op;
}

// Risk score calculation helper
export function calculateRiskScore(likelihood, impact) {
  const lik = parseInt(likelihood) || 0;
  const imp = parseInt(impact) || 0;
  return lik * imp;
}

// Risk level determination helper
export function getRiskLevel(score) {
  if (score <= 3) return { level: 'Very Low', color: 'green' };
  if (score <= 8) return { level: 'Low', color: 'blue' };
  if (score <= 12) return { level: 'Medium', color: 'yellow' };
  if (score <= 16) return { level: 'High', color: 'orange' };
  return { level: 'Critical', color: 'red' };
}

// Risk badge styling helper
export function getRiskBadgeColor(score) {
  const { color } = getRiskLevel(score);
  const colorClasses = {
    green: 'bg-green-100 text-green-800 border-green-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    orange: 'bg-orange-100 text-orange-800 border-orange-200',
    red: 'bg-red-100 text-red-800 border-red-200',
  };
  return colorClasses[color] || colorClasses.green;
}
