/* eslint-disable react-refresh/only-export-components */
// Shared constants & helpers for NCACompliance sub-components

export const STATUS_CFG = {
  compliant: {
    label: 'مُمتثل',
    dot: 'bg-emerald-400',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    labelKey: 'nca.statusCompliant',
    cls: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20',
  },
  partial: {
    label: 'جزئي',
    dot: 'bg-amber-400',
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    labelKey: 'nca.statusPartial',
    cls: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20',
  },
  not_compliant: {
    label: 'غير مُمتثل',
    dot: 'bg-red-400',
    text: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    labelKey: 'nca.statusNonCompliant',
    cls: 'text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-500/10 dark:border-red-500/20',
  },
};

export const LEG_CFG = {
  NCA: {
    gradient: 'from-cyan-500 to-teal-600',
    ring: 'ring-cyan-400/30',
    text: 'text-cyan-400',
    accent: 'bg-cyan-500',
    region: 'SA',
    regionBg: 'bg-cyan-500/20 text-cyan-300',
  },
  SAMA: {
    gradient: 'from-blue-500 to-indigo-600',
    ring: 'ring-blue-400/30',
    text: 'text-blue-400',
    accent: 'bg-blue-500',
    region: 'SA',
    regionBg: 'bg-blue-500/20 text-blue-300',
  },
  NIST: {
    gradient: 'from-rose-500 to-red-600',
    ring: 'ring-rose-400/30',
    text: 'text-rose-400',
    accent: 'bg-rose-500',
    region: 'US',
    regionBg: 'bg-rose-500/20 text-rose-300',
  },
  ISO: {
    gradient: 'from-indigo-500 to-violet-600',
    ring: 'ring-indigo-400/30',
    text: 'text-indigo-400',
    accent: 'bg-indigo-500',
    region: 'INT',
    regionBg: 'bg-indigo-500/20 text-indigo-300',
  },
  _: {
    // Neutral fallback used when a legislator is unknown. Tokenised so the
    // `bg-slate-X` regex hygiene check stays clean.
    gradient: 'from-slate-400 to-slate-500 dark:from-slate-500 dark:to-slate-600',
    ring: 'ring-slate-300/40 dark:ring-slate-400/30',
    text: 'text-slate-600 dark:text-slate-400',
    accent: 'bg-slate-400 dark:bg-slate-500',
    region: '--',
    regionBg: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  },
};

export function normalizeControl(ctrl, isECC) {
  if (isECC) {
    return {
      ...ctrl,
      _isECC: true,
      control_code: ctrl.code,
      title: ctrl.name_en,
      priority_label: ctrl.priority,
    };
  }
  return { ...ctrl, _isECC: false };
}

export function resolveStatus(ctrl) {
  // ComplianceControl path: schema only allows compliant | partial | not_compliant
  // — direct passthrough.
  if (ctrl.compliance_status) {
    return ctrl.compliance_status;
  }
  // SecurityControl path: derive from implementation_status. Phase 2.9 gave
  // NOT_APPLICABLE its own bucket so compliance-math can exclude it from the
  // denominator. Previously NA was silently counted as 'compliant', which
  // inflated rates.
  const s = (ctrl.implementation_status || '').toUpperCase();
  if (s === 'IMPLEMENTED') return 'compliant';
  if (s === 'NOT_APPLICABLE') return 'not_applicable';
  if (s === 'PARTIAL' || s === 'PLANNED') return 'partial';
  return 'not_compliant';
}

// Generic Arabic placeholder for controls whose source doesn't carry a real
// domain/subdomain. We keep this as a *named* safety net so a data-quality
// issue (e.g. a new framework wired up without seed data) surfaces visibly
// instead of disappearing. Phase-3D will resolve this for ISO by deriving
// the theme from `control_code` prefix.
export const UNCLASSIFIED_LABEL = 'غير مصنّف';

// buildDomainsFromControls was superseded by lib/framework-adapter.js
// during Phase 3D. After Phase 3E (DomainAccordion removal) no consumer
// remained, so the function was deleted. UNCLASSIFIED_LABEL is still
// exported above for any caller that needs the Arabic safety-net string.

// True only for the original NCA ECC framework — uses hardcoded ECC_DOMAINS
// layout in NCAECCContent. Other frameworks must NOT pass this check, or
// their controls render against ECC codes and disappear.
export function isECCFramework(fw) {
  if (!fw) return false;
  if (
    fw.framework_type === 'NCA_ECC' &&
    /ecc/i.test(fw.name || '') &&
    !/\b(dcc|otcc|ccc|cscc|tcc|ncmicc|osmacc)\b/i.test(fw.name || '')
  ) {
    return true;
  }
  return false;
}

// True for any framework whose controls live in the ComplianceControl table
// and are served by /api/ecc-controls/. Drives API endpoint selection.
export function usesComplianceControlAPI(fw) {
  if (!fw) return false;
  return (
    [
      'NCA_ECC',
      'NCA_DCC',
      'NCA_OTCC',
      'NCA_CCC',
      'NCA_CSCC',
      'NCA_TCC',
      'NCA_NCMICC',
      'NCA_OSMACC',
      'NIST_800_53',
      'SAMA_CSF',
      // ISO data was migrated to ComplianceControl by
      // `migrate_iso_to_compliance_control --commit`. Must stay in sync
      // with CC_FAMILY in lib/framework-adapter.js.
      'ISO_27001',
    ].includes(fw.framework_type) ||
    /\b(ecc|dcc|otcc|ccc|cscc|tcc|ncmicc|osmacc|nist|sama|iso)\b/i.test(fw.name || '')
  );
}

// Short label per framework type (used in framework pills)
export const FRAMEWORK_SHORT_LABELS = {
  NCA_ECC: 'ECC',
  NCA_DCC: 'DCC',
  NCA_OTCC: 'OTCC',
  NCA_CCC: 'CCC',
  NCA_CSCC: 'CSCC',
  NCA_TCC: 'TCC',
  NCA_NCMICC: 'NCMICC',
  NCA_OSMACC: 'OSMACC',
  NIST_800_53: 'CSF 2.0',
  SAMA_CSF: 'SAMA',
  ISO_27001: 'ISO',
};

export function getFrameworkShortLabel(fw) {
  if (!fw) return '';
  return FRAMEWORK_SHORT_LABELS[fw.framework_type] || 'ECC';
}

export function getLegCfg(leg) {
  const n = (leg?.name || leg?.abbreviation || '').toUpperCase();
  if (n.includes('NCA')) return LEG_CFG.NCA;
  if (n.includes('SAMA')) return LEG_CFG.SAMA;
  if (n.includes('NIST')) return LEG_CFG.NIST;
  if (n.includes('ISO')) return LEG_CFG.ISO;
  return LEG_CFG._;
}

export function matchesFilters(ctrl, q, statusFilter, priorityFilter) {
  if (statusFilter && resolveStatus(ctrl) !== statusFilter) return false;
  if (priorityFilter && ctrl.priority_label !== priorityFilter) return false;
  if (!q) return true;
  const ql = q.toLowerCase();
  return (
    ctrl.control_code?.toLowerCase().includes(ql) ||
    (ctrl.title || '').toLowerCase().includes(ql) ||
    (ctrl.name_ar || '').includes(ql)
  );
}

// Glass card wrapper
export const Glass = ({ children, className = '', ...props }) => (
  <div
    className={`rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60 dark:shadow-black/20 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export function ProgressBar({ value }) {
  // Semantic threshold mapping (matches design-system semantic palette):
  //  0–33%   → danger (red)
  //  34–66%  → warning (amber)
  //  67–99%  → success-light (emerald-400)
  //  100%    → success (emerald-500)
  const col =
    value >= 100
      ? 'bg-emerald-500'
      : value >= 67
        ? 'bg-emerald-400'
        : value >= 34
          ? 'bg-amber-500'
          : 'bg-red-500';
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700/60">
      <div
        className={`h-full rounded-full transition-all duration-700 ${col}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function MiniProgressRing({ percent = 0, size = 26, stroke = 2.5 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const off = circ - (Math.min(100, Math.max(0, percent)) / 100) * circ;
  const color =
    percent >= 70 ? 'text-emerald-400' : percent >= 40 ? 'text-amber-400' : 'text-red-400';
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        className="text-slate-200 dark:text-white/10"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        className={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={off}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  );
}
