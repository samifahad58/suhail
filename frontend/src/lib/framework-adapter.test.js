import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the network layer before importing the adapter so its bound reference
// picks up the mock. Both helpers are routed through complianceAPI.
vi.mock('../services/complianceAPI', () => ({
  complianceAPI: {
    getECCControls: vi.fn(),
  },
}));

// NCAHelpers re-exports React UI bits we don't need here; mock to avoid
// dragging the JSX runtime into a pure unit test.
vi.mock('../pages/nca-compliance/NCAHelpers.jsx', () => ({
  resolveStatus: (c) => c?.compliance_status || c?.implementation_status || 'not_compliant',
  normalizeControl: (c) => ({ ...c }),
}));

import { complianceAPI } from '../services/complianceAPI';
import { getFrameworkDomains, classify, computeKPIs } from './framework-adapter';

const EXPECTED_SHAPE_KEYS = ['depth', 'kpis', 'domains'];
const KPI_KEYS = ['compliant', 'partial', 'non_compliant', 'total', 'progress_pct'];

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('getFrameworkDomains — entry contract', () => {
  it('returns the empty-result shape for a null framework', async () => {
    const r = await getFrameworkDomains(null);
    expect(Object.keys(r).sort()).toEqual([...EXPECTED_SHAPE_KEYS].sort());
    expect(r.depth).toBe(3);
    expect(r.domains).toEqual([]);
    expect(r.kpis.total).toBe(0);
  });

  it('returns the empty-result shape for the SECURITY_ASSESSMENT pseudo-framework', async () => {
    const r = await getFrameworkDomains({ id: 1, framework_type: 'SECURITY_ASSESSMENT' });
    expect(r.domains).toEqual([]);
    expect(r.kpis.total).toBe(0);
  });
});

describe('Branch A — ComplianceControl: NIST orphan-SC warning fires once per call', () => {
  it('emits a console.warn for NIST_800_53 noting the Phase-4 SC orphan rows', async () => {
    complianceAPI.getECCControls.mockResolvedValueOnce([]);
    await getFrameworkDomains({ id: 5, framework_type: 'NIST_800_53' });
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('NIST has 88 orphan SecurityControl rows')
    );
  });
});

// Phase 4C: the Mock-ECC adapter branch was removed; NCA_ECC now flows
// through `adaptComplianceControl`. The two former Mock-ECC tests are
// replaced by the ECC-via-CC test below (parallel to the ISO test).

describe('Branch A — ComplianceControl (NCA-modern × 7, NIST, SAMA)', () => {
  it('produces a depth=3 result with a Domain → Subdomain → Control hierarchy', async () => {
    complianceAPI.getECCControls.mockResolvedValueOnce([
      {
        id: 1,
        control_code: '1-1-1',
        compliance_status: 'compliant',
        domain_code: '1',
        domain_name_ar: 'حوكمة',
        domain_name_en: 'Governance',
        subdomain_code: '1-1',
        subdomain_name_ar: 'الإستراتيجية',
        subdomain_name_en: 'Strategy',
      },
      {
        id: 2,
        control_code: '1-1-2',
        compliance_status: 'partial',
        domain_code: '1',
        domain_name_ar: 'حوكمة',
        domain_name_en: 'Governance',
        subdomain_code: '1-1',
        subdomain_name_ar: 'الإستراتيجية',
        subdomain_name_en: 'Strategy',
      },
    ]);

    const r = await getFrameworkDomains({ id: 42, framework_type: 'NCA_DCC' });

    expect(r.depth).toBe(3);
    expect(r.domains).toHaveLength(1);
    expect(r.domains[0].subdomains).toHaveLength(1);
    expect(r.domains[0].subdomains[0].controls).toHaveLength(2);
    for (const k of KPI_KEYS) expect(r.kpis).toHaveProperty(k);
    expect(r.kpis.total).toBe(2);
  });
});

describe('Unknown framework_type — returns EMPTY_RESULT', () => {
  it('returns the empty-result shape for an unknown framework_type', async () => {
    const r = await getFrameworkDomains({ id: 9, framework_type: 'CIS_CONTROLS' });
    expect(r.depth).toBe(3);
    expect(r.domains).toEqual([]);
    expect(r.kpis.total).toBe(0);
  });
});

describe('classify — framework_type → adapter branch', () => {
  it('routes NCA_ECC to the compliance_control branch (post-Phase-4C)', () => {
    expect(classify({ framework_type: 'NCA_ECC' })).toBe('compliance_control');
  });

  it('routes ISO_27001 to the compliance_control branch (post-Phase-3.5)', () => {
    expect(classify({ framework_type: 'ISO_27001' })).toBe('compliance_control');
  });

  it.each([
    'NCA_DCC',
    'NCA_OTCC',
    'NCA_CCC',
    'NCA_CSCC',
    'NCA_TCC',
    'NCA_NCMICC',
    'NCA_OSMACC',
    'NIST_800_53',
    'SAMA_CSF',
  ])('routes %s to the compliance_control branch', (t) => {
    expect(classify({ framework_type: t })).toBe('compliance_control');
  });

  it('routes unknown framework_types to "unknown"', () => {
    expect(classify({ framework_type: 'CIS_CONTROLS' })).toBe('unknown');
  });

  it('returns "unknown" for a null framework', () => {
    expect(classify(null)).toBe('unknown');
  });
});

describe('computeKPIs — derived from bucketControls + calculateComplianceRate', () => {
  it('returns the canonical KPI shape with NA excluded from the denominator', () => {
    const controls = [
      { compliance_status: 'compliant' },
      { compliance_status: 'compliant' },
      { compliance_status: 'partial' },
      { compliance_status: 'not_compliant' },
      { compliance_status: 'not_applicable' },
    ];
    const k = computeKPIs(controls);
    expect(k).toMatchObject({
      compliant: 2,
      partial: 1,
      non_compliant: 1,
      not_applicable: 1,
      total: 5,
    });
    // (2 + 0.5) / 4 = 0.625 → 62.5%
    expect(k.progress_pct).toBe(62.5);
  });

  it('reports progress_pct = 0 when every control is NA (denominator zero)', () => {
    const controls = [
      { compliance_status: 'not_applicable' },
      { compliance_status: 'not_applicable' },
    ];
    const k = computeKPIs(controls);
    expect(k.total).toBe(2);
    expect(k.not_applicable).toBe(2);
    // calculateComplianceRate returns null; computeKPIs coerces null → 0
    // (the UI renders 0 as the "no scorable controls" state for KPIs).
    expect(k.progress_pct).toBe(0);
  });
});

describe('ISO 27001 — now routed through the ComplianceControl branch (Phase 3.5C)', () => {
  it('returns a depth=3 hierarchy from ComplianceControl, not the legacy A.5–A.8 theme map', async () => {
    // Post-Phase-3.5B, ISO controls live in ComplianceControl and the
    // adapter must hit getECCControls (the CC endpoint), not getControls
    // (the legacy SC endpoint). The theme structure is supplied by the
    // ComplianceDomain / ComplianceSubdomain rows seeded during migration.
    complianceAPI.getECCControls.mockResolvedValueOnce([
      {
        id: 100,
        control_code: 'A.5.1',
        compliance_status: 'compliant',
        domain_code: 'A.5',
        domain_name_en: 'Organizational',
        subdomain_code: 'A.5.x',
        subdomain_name_en: 'Organizational',
      },
      {
        id: 101,
        control_code: 'A.8.1',
        compliance_status: 'partial',
        domain_code: 'A.8',
        domain_name_en: 'Technological',
        subdomain_code: 'A.8.x',
        subdomain_name_en: 'Technological',
      },
    ]);

    const r = await getFrameworkDomains({ id: 7, framework_type: 'ISO_27001' });

    expect(r.depth).toBe(3);
    expect(complianceAPI.getECCControls).toHaveBeenCalledWith({ framework: 7 });
    // Two themes appeared in the mock, so we expect two domains, each with
    // its own subdomain and flat control list.
    expect(r.domains).toHaveLength(2);
    for (const d of r.domains) {
      expect(d).toHaveProperty('subdomains');
      expect(Array.isArray(d.subdomains)).toBe(true);
    }
    expect(r.kpis.total).toBe(2);
  });
});

describe('adaptComplianceControl — unclassified fallback when domain_code is missing', () => {
  it('groups controls without domain_code under "unclassified" with the Arabic safety-net label', async () => {
    // Hand the adapter a CC row with no domain_code so the fallback in
    // adaptComplianceControl exercises lines 106-108 ("domainKey =
    // c.domain_code || 'unclassified'").
    complianceAPI.getECCControls.mockResolvedValueOnce([
      {
        id: 99,
        control_code: 'X-1-1',
        compliance_status: 'compliant',
        // domain_code / subdomain_code intentionally omitted
      },
    ]);
    const r = await getFrameworkDomains({ id: 99, framework_type: 'NCA_DCC' });
    expect(r.depth).toBe(3);
    expect(r.domains).toHaveLength(1);
    // The fallback Arabic label is "غير مصنّف".
    expect(r.domains[0].title_ar).toBeTruthy();
    expect(r.domains[0].subdomains).toHaveLength(1);
    expect(r.domains[0].subdomains[0].controls).toHaveLength(1);
  });
});

describe('NCA_ECC — now routed through the ComplianceControl branch (Phase 4C)', () => {
  it('returns a depth=3 hierarchy from ComplianceControl, not a mock fallback', async () => {
    // Post-Phase-4B-2, the 108 spec controls + 7 drift rows live in
    // ComplianceControl. The adapter must hit getECCControls (the CC
    // endpoint), and the response is the authoritative ECC dataset.
    // We hand back a small slice covering both spec and drift codes to
    // verify they all land in the depth=3 hierarchy.
    complianceAPI.getECCControls.mockResolvedValueOnce([
      {
        id: 1,
        control_code: '1-1-1',
        compliance_status: 'compliant',
        domain_code: '1',
        domain_name_ar: 'حوكمة',
        domain_name_en: 'Governance',
        subdomain_code: '1-1',
        subdomain_name_ar: 'الاستراتيجية',
        subdomain_name_en: 'Strategy',
      },
      {
        id: 2,
        control_code: '3-1-1-LEGACY',
        compliance_status: 'partial',
        domain_code: '3',
        domain_name_ar: 'الصمود',
        domain_name_en: 'Resilience',
        subdomain_code: '3-1',
        subdomain_name_ar: 'استمرارية الأعمال',
        subdomain_name_en: 'Business Continuity Management',
      },
    ]);

    const r = await getFrameworkDomains({ id: 1, framework_type: 'NCA_ECC' });

    expect(r.depth).toBe(3);
    expect(complianceAPI.getECCControls).toHaveBeenCalledWith({ framework: 1 });
    expect(r.domains).toHaveLength(2);
    for (const d of r.domains) {
      expect(d).toHaveProperty('subdomains');
      expect(Array.isArray(d.subdomains)).toBe(true);
    }
    expect(r.kpis.total).toBe(2);
    // Spec-content sanity: 1-1-1 is "Cybersecurity Strategy" not a mock placeholder.
    // (Title content is opaque to the adapter — it just passes through —
    // so we can't assert the title here; the adapter test exists to verify
    // the routing, not the upstream API content.)
  });
});
