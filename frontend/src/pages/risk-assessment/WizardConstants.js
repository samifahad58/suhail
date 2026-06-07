import {
  FileText,
  AlertTriangle,
  Shield,
  Settings2,
  ClipboardCheck,
  ListChecks,
} from 'lucide-react';

// Decision code → Django treatment_strategy choice
export const DECISION_MAP = {
  reduce: 'Mitigate',
  avoid: 'Avoid',
  transfer: 'Transfer',
  accept: 'Accept',
  escalate: 'Mitigate',
};

// localStorage key for wizard auto-save
export const WIZARD_DRAFT_KEY = 'crms_wizard_draft';

// ─── Step metadata ─────────────────────────────────────────────────────────────

export const STEP_DEFS = [
  { id: 1, key: 's1', Icon: FileText },
  { id: 2, key: 's2', Icon: AlertTriangle },
  { id: 3, key: 's3', Icon: Shield },
  { id: 4, key: 's4', Icon: Settings2 },
  { id: 5, key: 's5', Icon: ClipboardCheck },
  { id: 6, key: 's6', Icon: ListChecks },
];

export const TYPE_KEYS = ['cyber', 'physical', 'operational', 'compliance', 'thirdParty'];
export const RISK_CODES = ['reduce', 'avoid', 'transfer', 'accept', 'escalate'];

// ─── Initial state ─────────────────────────────────────────────────────────────

export const INITIAL_REPORT = {
  assessmentType: 'cyber',
  assessmentDate: new Date().toISOString().split('T')[0],
  cyberMemberName: '',
  assetId: '',
  assetOwner: '',
  assetDepartmentName: '',
};

export const INITIAL_DRAFT = {
  riskScenario: '',
  vulnerability: '',
  threat: '',
  inherentImpact: 3,
  inherentLikelihood: 3,
  currentControls: '',
  residualImpact: 2,
  residualLikelihood: 2,
  suggestedControls: '',
  riskDecision: 'reduce',
  targetDate: '',
};

export function reportReducer(state, action) {
  if (action.type === 'RESET') return INITIAL_REPORT;
  return { ...state, [action.field]: action.value };
}

export function draftReducer(state, action) {
  if (action.type === 'RESET') return INITIAL_DRAFT;
  return { ...state, [action.field]: action.value };
}

// ─── Severity helpers ──────────────────────────────────────────────────────────

export function severityFor(score) {
  if (score >= 20)
    return {
      key: 'catastrophic',
      matrixBg: 'bg-red-950',
      matrixText: 'text-red-100',
      badgeBg: 'bg-red-900/15 dark:bg-red-900/30',
      badgeBorder: 'border-red-800/40',
      badgeText: 'text-red-700 dark:text-red-300',
      dot: 'bg-red-900',
    };
  if (score >= 15)
    return {
      key: 'high',
      matrixBg: 'bg-red-500',
      matrixText: 'text-white',
      badgeBg: 'bg-red-500/10 dark:bg-red-500/20',
      badgeBorder: 'border-red-500/40',
      badgeText: 'text-red-600 dark:text-red-400',
      dot: 'bg-red-500',
    };
  if (score >= 9)
    return {
      key: 'moderate',
      matrixBg: 'bg-yellow-400',
      matrixText: 'text-yellow-950',
      badgeBg: 'bg-yellow-400/10 dark:bg-yellow-400/15',
      badgeBorder: 'border-yellow-400/50',
      badgeText: 'text-yellow-700 dark:text-yellow-400',
      dot: 'bg-yellow-400',
    };
  if (score >= 4)
    return {
      key: 'low',
      matrixBg: 'bg-lime-500',
      matrixText: 'text-lime-950',
      badgeBg: 'bg-lime-500/10 dark:bg-lime-500/15',
      badgeBorder: 'border-lime-500/40',
      badgeText: 'text-lime-700 dark:text-lime-400',
      dot: 'bg-lime-500',
    };
  return {
    key: 'veryLow',
    matrixBg: 'bg-green-500',
    matrixText: 'text-white',
    badgeBg: 'bg-green-500/10 dark:bg-green-500/15',
    badgeBorder: 'border-green-500/40',
    badgeText: 'text-green-700 dark:text-green-400',
    dot: 'bg-green-500',
  };
}
