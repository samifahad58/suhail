"""
T-605 — Dashboard Summary API Tests (7 tests)
=============================================
Tests for GET /api/dashboard/summary/ (DashboardSummaryView)
and POST /api/dashboard/invalidate-cache/ (DashboardCacheInvalidateView).
"""

import pytest
from django.core.cache import cache

from risks.factories import (
    AdminUserFactory,
    UserFactory,
    RiskRegisterFactory,
    TreatmentPlanFactory,
)
from risks.views.dashboard_views import DASHBOARD_CACHE_KEY

LOGIN_URL    = '/api/auth/token/'
SUMMARY_URL  = '/api/dashboard/summary/'
INVALIDATE_URL = '/api/dashboard/invalidate-cache/'


@pytest.mark.django_db
class TestDashboardSummaryAPI:

    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    # ── 1 ─────────────────────────────────────────────────────────────────────
    def test_summary_returns_all_sections(self, client):
        """Authenticated user receives all expected top-level sections."""
        user = UserFactory()
        self._login(client, user)

        response = client.get(SUMMARY_URL)

        assert response.status_code == 200
        data = response.json()
        for section in ('risks', 'treatments', 'compliance', 'policies', 'audit', 'assets', 'recent_activity', 'notifications'):
            assert section in data, f"Missing section: {section}"

    # ── 2 ─────────────────────────────────────────────────────────────────────
    def test_risks_section_format(self, client):
        """risks section contains all required fields with correct types."""
        user = UserFactory()
        self._login(client, user)

        # Create some risks so we get non-trivial data
        RiskRegisterFactory(inherent_score=20, residual_score=5)
        RiskRegisterFactory(inherent_score=8,  residual_score=4)
        RiskRegisterFactory(inherent_score=3,  residual_score=2)

        response = client.get(SUMMARY_URL)
        assert response.status_code == 200
        risks = response.json()['risks']

        required_int_fields = [
            'total', 'high_risks', 'moderate_risks', 'low_risks',
            'treated_risks', 'treatment_rate', 'avg_reduction', 'overdue_count',
        ]
        for field in required_int_fields:
            assert field in risks, f"Missing risks.{field}"
            assert isinstance(risks[field], (int, float)), f"risks.{field} not numeric"

        assert 'by_workflow' in risks
        assert 'by_residual' in risks

        # by_residual must have all 5 bands
        for band in ('very_low', 'low', 'moderate', 'high', 'catastrophic'):
            assert band in risks['by_residual'], f"Missing by_residual.{band}"

        # totals must be non-negative
        assert risks['total'] >= 3

    # ── 3 ─────────────────────────────────────────────────────────────────────
    def test_compliance_section_format(self, client):
        """compliance section is sourced from ComplianceControl and contains compliance_pct."""
        user = UserFactory()
        self._login(client, user)

        response = client.get(SUMMARY_URL)
        assert response.status_code == 200
        compliance = response.json()['compliance']

        assert 'compliance_pct' in compliance, "Missing compliance.compliance_pct"
        assert isinstance(compliance['compliance_pct'], (int, float)), \
            "compliance.compliance_pct not numeric"

    # ── 4 ─────────────────────────────────────────────────────────────────────
    def test_cache_works(self, client):
        """Second request is served from cache (same data, no DB change reflected)."""
        user = UserFactory()
        self._login(client, user)

        # First request — populates cache
        r1 = client.get(SUMMARY_URL)
        assert r1.status_code == 200
        total_after_first = r1.json()['risks']['total']

        # Create a new risk AFTER the first request
        RiskRegisterFactory()

        # Second request — must return cached data (total unchanged)
        r2 = client.get(SUMMARY_URL)
        assert r2.status_code == 200
        assert r2.json()['risks']['total'] == total_after_first, (
            "Cache miss: second request reflected a DB change that occurred after first request"
        )

    # ── 5 ─────────────────────────────────────────────────────────────────────
    def test_invalidate_cache(self, client):
        """Admin can clear cache; next GET reflects fresh DB data."""
        admin = AdminUserFactory()
        self._login(client, admin)

        # Populate cache
        r1 = client.get(SUMMARY_URL)
        assert r1.status_code == 200
        total_before = r1.json()['risks']['total']

        # Create new risk while cache is warm
        RiskRegisterFactory()

        # Invalidate cache
        r_inv = client.post(INVALIDATE_URL, content_type='application/json')
        assert r_inv.status_code == 200
        assert 'cleared' in r_inv.json().get('detail', '').lower()

        # Next GET should return fresh data
        r2 = client.get(SUMMARY_URL)
        assert r2.status_code == 200
        assert r2.json()['risks']['total'] == total_before + 1

    # ── 6 ─────────────────────────────────────────────────────────────────────
    def test_unauthenticated(self, client):
        """Unauthenticated request returns 401 or 403."""
        response = client.get(SUMMARY_URL)
        assert response.status_code in (401, 403)

    # ── 7 ─────────────────────────────────────────────────────────────────────
    def test_non_staff_cannot_invalidate(self, client):
        """Regular (non-staff) user gets 403 when POSTing to invalidate-cache."""
        user = UserFactory()
        self._login(client, user)

        response = client.post(INVALIDATE_URL, content_type='application/json')
        assert response.status_code == 403

    # ── 8 (B1) ────────────────────────────────────────────────────────────────
    def test_avg_reduction_zero_when_no_treated_risks(self, client):
        """B1: avg_reduction must be 0 when no risks have reached a treated state.

        Previously the metric averaged residual vs inherent across ALL risks,
        producing a non-zero reduction even when zero risks had been treated.
        """
        user = UserFactory()
        self._login(client, user)

        # Three Open risks with a residual lower than inherent — if the bug
        # were still present, this would compute a non-zero reduction.
        RiskRegisterFactory(inherent_score=20, residual_score=5, implementation_status='Open')
        RiskRegisterFactory(inherent_score=15, residual_score=4, implementation_status='In Progress')
        RiskRegisterFactory(inherent_score=10, residual_score=3, implementation_status='Draft')

        response = client.get(SUMMARY_URL)
        assert response.status_code == 200
        risks = response.json()['risks']

        assert risks['treated_risks'] == 0
        assert risks['avg_reduction'] == 0, (
            f"avg_reduction must be 0 when no treated risks (got {risks['avg_reduction']})"
        )

    # ── 9 (B1) ────────────────────────────────────────────────────────────────
    def test_avg_reduction_reflects_treated_only(self, client):
        """B1: avg_reduction is computed only against treated risks.

        Mix of one treated risk (80% reduction) with two untreated risks
        (0% reduction) must report 80%, not a diluted average.
        """
        user = UserFactory()
        self._login(client, user)

        # One treated risk — 20 → 4 = 80% reduction
        RiskRegisterFactory(
            inherent_score=20, residual_score=4, implementation_status='Treated',
        )
        # Two untreated risks — would dilute the average to ~26.7% under the bug
        RiskRegisterFactory(
            inherent_score=20, residual_score=20, implementation_status='Open',
        )
        RiskRegisterFactory(
            inherent_score=20, residual_score=20, implementation_status='In Progress',
        )

        response = client.get(SUMMARY_URL)
        assert response.status_code == 200
        risks = response.json()['risks']

        assert risks['treated_risks'] == 1
        assert risks['avg_reduction'] == 80, (
            f"avg_reduction must reflect treated risks only — expected 80, "
            f"got {risks['avg_reduction']} (untreated risks leaked into average)"
        )

    # ── 10 (B2) ───────────────────────────────────────────────────────────────
    def test_compliance_pct_computed_from_compliance_control(self, client):
        """B2: compliance.compliance_pct is computed from ComplianceControl
        (the canonical table) using the (compliant + 0.5*partial) formula.

        Setup: 4 compliant + 2 partial + 4 not_compliant + 2 NA (is_applicable=False)
        Expected: (4 + 2*0.5) / (4+2+4) * 100 = 5/10 * 100 = 50.0
        """
        from risks.models import (
            ComplianceFramework, ComplianceDomain,
            ComplianceSubdomain, ComplianceControl,
        )

        # The post_migrate signal auto-seeds ~1376 ComplianceControl rows
        # (apps.py TIER_1_SEEDS). Clear them so the test setup is fully
        # deterministic — we want to verify the formula against a known
        # 10-control fixture, not against the entire framework library.
        ComplianceControl.objects.all().delete()
        ComplianceSubdomain.objects.all().delete()
        ComplianceDomain.objects.all().delete()
        ComplianceFramework.objects.all().delete()

        user = UserFactory()
        self._login(client, user)

        fw = ComplianceFramework.objects.create(
            name='Test ECC', framework_type='NCA_ECC', version='2024',
        )
        domain = ComplianceDomain.objects.create(
            framework=fw, code='1', name_en='Test Domain', order=1,
        )
        subdomain = ComplianceSubdomain.objects.create(
            domain=domain, code='1-1', name_en='Test Subdomain', order=1,
        )

        def _make(code: str, status: str, applicable: bool = True):
            ComplianceControl.objects.create(
                subdomain=subdomain, framework=fw, code=code,
                name_en=f'Control {code}',
                compliance_status=status, is_applicable=applicable,
            )

        for i in range(4):
            _make(f'1-1-{i+1}', 'compliant')
        for i in range(2):
            _make(f'1-1-{i+5}', 'partial')
        for i in range(4):
            _make(f'1-1-{i+7}', 'not_compliant')
        for i in range(2):
            _make(f'1-1-{i+11}', 'not_compliant', applicable=False)  # NA — excluded

        response = client.get(SUMMARY_URL)
        assert response.status_code == 200
        compliance = response.json()['compliance']

        assert compliance['compliance_pct'] == 50.0, (
            f"compliance_pct must be 50.0 — (4 + 2*0.5) / (4+2+4) * 100. "
            f"Got {compliance['compliance_pct']}. NA controls (is_applicable=False) "
            f"must NOT contribute to numerator or denominator."
        )

    # ── 11 (B2) ───────────────────────────────────────────────────────────────
    def test_treatment_rate_present_and_correct(self, client):
        """B2: `risks.treatment_rate` is the canonical metric for % of risks
        that reached a treated state. The misleading `risks.compliance_rate`
        alias was removed in Phase 5a — real framework compliance lives in
        `compliance.compliance_pct`."""
        user = UserFactory()
        self._login(client, user)

        RiskRegisterFactory(implementation_status='Treated')
        RiskRegisterFactory(implementation_status='Open')

        response = client.get(SUMMARY_URL)
        risks = response.json()['risks']

        assert 'treatment_rate' in risks
        assert risks['treatment_rate'] == 50  # 1/2 treated
        # Legacy `compliance_rate` alias removed in Phase 5a.
        assert 'compliance_rate' not in risks
