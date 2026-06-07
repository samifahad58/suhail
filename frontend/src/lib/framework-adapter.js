/**
 * Framework Adapter
 * =================
 *
 * Single entry point that takes a `framework` object (as returned by
 * /api/compliance-frameworks/) and resolves to a unified shape:
 *
 *   {
 *     depth: 3,
 *     kpis: { compliant, partial, non_compliant, total, progress_pct },
 *     domains: [
 *       {
 *         id, code, title_ar, title_en, progress_pct,
 *         subdomains_count, controls_count,
 *         subdomains: [ { id, code, title_ar, title_en, controls: [...] } ],
 *       }
 *     ]
 *   }
 *
 * Single source family: ComplianceControl backs every seeded framework
 * (NCA-ECC + 7 NCA-modern, NIST, SAMA, ISO 27001). Anything outside
 * CC_FAMILY returns EMPTY_RESULT (rendered as a blank framework) —
 * defensive only; no production framework reaches that fallback.
 */

import { complianceAPI } from '../services/complianceAPI';
import { resolveStatus, normalizeControl } from '../pages/nca-compliance/NCAHelpers.jsx';
import { calculateComplianceRate, bucketControls } from './compliance-math';

// ── classification ───────────────────────────────────────────────────────────

const CC_FAMILY = new Set([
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
  'ISO_27001', // moved into CC after Phase 3.5B data migration
]);

function classify(framework) {
  if (!framework) return 'unknown';
  if (CC_FAMILY.has(framework.framework_type)) return 'compliance_control';
  return 'unknown';
}

// ── helpers ──────────────────────────────────────────────────────────────────

function computeKPIs(controls) {
  // Phase 2.9: NA is excluded from the denominator. The math lives in
  // lib/compliance-math.js — this function is a thin adapter that
  // produces the shape `FrameworkDomainView` expects.
  const buckets = bucketControls(controls, resolveStatus);
  const rate = calculateComplianceRate(buckets);
  return {
    compliant: buckets.compliant,
    partial: buckets.partial,
    non_compliant: buckets.non_compliant,
    not_applicable: buckets.not_applicable,
    total: controls.length,
    // null when denominator is 0 (all NA or empty) — UI renders "—" for null.
    progress_pct: rate ?? 0,
  };
}

function domainProgress(controls) {
  const k = computeKPIs(controls);
  return { progress_pct: k.progress_pct, _stats: k };
}

// ── (A) ComplianceControl ────────────────────────────────────────────────────

async function adaptComplianceControl(framework) {
  // Phase 3A audit: NIST has 22 CC rows + 88 orphan SC rows pending migration.
  // The adapter uses CC only; SC orphans are ignored. Surface the gap to
  // anyone watching DevTools so the data-quality issue is not silent.
  // TODO(Phase-4): clean up DB to remove orphan SC rows for NIST.
  if (framework.framework_type === 'NIST_800_53') {
    console.warn(
      '[framework-adapter] NIST has 88 orphan SecurityControl rows pending Phase-4 migration. ' +
        'Adapter is showing the 22 ComplianceControl rows only.'
    );
  }

  const raw = await complianceAPI.getECCControls({ framework: framework.id });
  const list = Array.isArray(raw) ? raw : raw?.results || [];
  const controls = list.map((c) => normalizeControl(c, false));

  // Group by subdomain.domain → subdomain
  const byDomain = new Map();
  for (const c of controls) {
    const domainKey = c.domain_code || 'unclassified';
    const subKey = c.subdomain_code || 'unclassified';
    if (!byDomain.has(domainKey)) {
      byDomain.set(domainKey, {
        code: c.domain_code || '',
        title_ar: c.domain_name_ar || c.domain_code || 'غير مصنّف',
        title_en: c.domain_name_en || c.domain_code || 'Unclassified',
        order: c.domain_order ?? 99,
        subdomains: new Map(),
      });
    }
    const dom = byDomain.get(domainKey);
    if (!dom.subdomains.has(subKey)) {
      dom.subdomains.set(subKey, {
        code: c.subdomain_code || '',
        title_ar: c.subdomain_name_ar || c.subdomain_code || 'غير مصنّف',
        title_en: c.subdomain_name_en || c.subdomain_code || 'Unclassified',
        controls: [],
      });
    }
    dom.subdomains.get(subKey).controls.push(c);
  }

  const domains = [...byDomain.values()]
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    .map((d) => {
      const subs = [...d.subdomains.values()];
      const allCtrls = subs.flatMap((s) => s.controls);
      const stats = domainProgress(allCtrls);
      return {
        id: d.code || d.title_en,
        code: d.code,
        title_ar: d.title_ar,
        title_en: d.title_en,
        progress_pct: stats.progress_pct,
        _stats: stats._stats,
        subdomains_count: subs.length,
        controls_count: allCtrls.length,
        subdomains: subs.map((s) => ({
          id: s.code,
          code: s.code,
          title_ar: s.title_ar,
          title_en: s.title_en,
          controls: s.controls,
        })),
      };
    });

  return { depth: 3, kpis: computeKPIs(controls), domains };
}

// ── public entry ─────────────────────────────────────────────────────────────

const EMPTY_RESULT = {
  depth: 3,
  kpis: {
    compliant: 0,
    partial: 0,
    non_compliant: 0,
    not_applicable: 0,
    total: 0,
    progress_pct: 0,
  },
  domains: [],
};

export async function getFrameworkDomains(framework) {
  if (!framework) return EMPTY_RESULT;

  // Out-of-scope safety: SECURITY_ASSESSMENT was a SecurityControl `domain`
  // enum value, never a framework. Don't render it. (See audit §3.)
  if (framework.framework_type === 'SECURITY_ASSESSMENT') return EMPTY_RESULT;

  const kind = classify(framework);
  if (kind === 'compliance_control') return adaptComplianceControl(framework);
  return EMPTY_RESULT;
}

// Exported for tests.
export { classify, computeKPIs };
