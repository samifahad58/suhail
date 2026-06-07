"""
Tests for T-505 Global Search — test_global_search.py
Covers:
  - GET /api/search/?q=keyword        returns structure
  - module filter                     risks | controls | policies | findings | audit | assets
  - minimum query length enforcement  (<2 chars → total=0)
  - result format (id, module, title, url)
  - unauthenticated access → 401
  - limit param honoured
"""
import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from risks.factories import AdminUserFactory, UserFactory
from risks.models import (
    RiskRegister, ComplianceControl, ComplianceFramework,
    ComplianceDomain, ComplianceSubdomain,
    PolicyDocument, AuditFinding, AuditPlan, Asset,
)


# ── helpers ────────────────────────────────────────────────────────────────

def _client(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


def _make_risk(title='Test Risk Alpha'):
    return RiskRegister.objects.create(
        risk_title=title,
        description='A test risk for search',
    )


def _make_framework():
    return ComplianceFramework.objects.create(
        name='Search Test Framework',
        framework_type='NCA_ECC',
        version='1.0',
        description='For search tests',
        issuer='Test',
    )


def _make_control(framework, code='CC-1', title='Access Control Policy'):
    domain, _ = ComplianceDomain.objects.get_or_create(
        framework=framework, code='1',
        defaults={'name_en': 'Governance', 'name_ar': 'الحوكمة', 'order': 1},
    )
    subdomain, _ = ComplianceSubdomain.objects.get_or_create(
        domain=domain, code='1-1',
        defaults={'name_en': 'Strategy', 'name_ar': 'الاستراتيجية', 'order': 1},
    )
    return ComplianceControl.objects.create(
        framework=framework,
        subdomain=subdomain,
        code=code,
        name_en=title,
        description_en='Compliance control for search testing',
        compliance_status='not_compliant',
        priority='high',
    )


def _make_policy(title='Information Security Policy'):
    return PolicyDocument.objects.create(
        title=title,
        description='Policy for search testing',
        policy_type='security',
        status='active',
        version='1.0',
    )


def _make_finding(audit_plan, title='Access Review Finding'):
    return AuditFinding.objects.create(
        audit_plan=audit_plan,
        title=title,
        description='Finding for search testing',
        severity='major',
        status='open',
    )


def _make_audit_plan(user, title='Security Audit Plan'):
    from django.utils import timezone
    from datetime import timedelta
    return AuditPlan.objects.create(
        title=title,
        audit_type='internal',
        scope='Security scope for search testing',
        start_date=timezone.now().date(),
        end_date=(timezone.now() + timedelta(days=30)).date(),
        lead_auditor=user,
        created_by=user,
    )


# ── T-505.1: basic structure ──────────────────────────────────────────────

@pytest.mark.django_db
class TestGlobalSearchStructure:

    def setup_method(self):
        cache.clear()

    def test_returns_required_keys(self):
        user = AdminUserFactory()
        resp = _client(user).get('/api/search/?q=test')
        assert resp.status_code == 200
        data = resp.json()
        assert 'query'   in data
        assert 'total'   in data
        assert 'results' in data

    def test_result_item_format(self):
        user = AdminUserFactory()
        _make_risk('UniqueAlpha9182')
        resp = _client(user).get('/api/search/?q=UniqueAlpha9182')
        data = resp.json()
        assert data['total'] >= 1
        item = data['results'][0]
        for key in ('id', 'module', 'title', 'url', 'icon', 'module_label'):
            assert key in item, f'Missing key: {key}'

    def test_query_echoed_back(self):
        user = AdminUserFactory()
        resp = _client(user).get('/api/search/?q=searchterm')
        assert resp.json()['query'] == 'searchterm'


# ── T-505.2: minimum length ───────────────────────────────────────────────

@pytest.mark.django_db
class TestGlobalSearchMinLength:

    def setup_method(self):
        cache.clear()

    def test_single_char_returns_zero(self):
        user = AdminUserFactory()
        resp = _client(user).get('/api/search/?q=a')
        data = resp.json()
        assert data['total'] == 0
        assert data['results'] == []

    def test_empty_query_returns_zero(self):
        user = AdminUserFactory()
        resp = _client(user).get('/api/search/?q=')
        data = resp.json()
        assert data['total'] == 0

    def test_two_chars_accepted(self):
        user = AdminUserFactory()
        resp = _client(user).get('/api/search/?q=ac')
        assert resp.status_code == 200


# ── T-505.3: module filter ────────────────────────────────────────────────

@pytest.mark.django_db
class TestGlobalSearchModuleFilter:

    def setup_method(self):
        cache.clear()

    def test_risks_module_filter(self):
        user = AdminUserFactory()
        _make_risk('RiskFilterTest9281')
        resp = _client(user).get('/api/search/?q=RiskFilterTest9281&module=risks')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'risks'

    def test_controls_module_filter(self):
        user = AdminUserFactory()
        fw = _make_framework()
        _make_control(fw, title='ControlSearchTest8371')
        resp = _client(user).get('/api/search/?q=ControlSearchTest8371&module=controls')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'controls'

    def test_policies_module_filter(self):
        user = AdminUserFactory()
        _make_policy('PolicySearchTest7261')
        resp = _client(user).get('/api/search/?q=PolicySearchTest7261&module=policies')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'policies'

    def test_findings_module_filter(self):
        user = AdminUserFactory()
        plan = _make_audit_plan(user)
        _make_finding(plan, 'FindingSearchTest6151')
        resp = _client(user).get('/api/search/?q=FindingSearchTest6151&module=findings')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'findings'

    def test_audit_module_filter(self):
        user = AdminUserFactory()
        _make_audit_plan(user, title='AuditPlanSearchTest5041')
        resp = _client(user).get('/api/search/?q=AuditPlanSearchTest5041&module=audit')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'audit'

    def test_assets_module_filter(self):
        user = AdminUserFactory()
        Asset.objects.create(name='AssetSearchTest4931', description='for search')
        resp = _client(user).get('/api/search/?q=AssetSearchTest4931&module=assets')
        data = resp.json()
        assert data['total'] >= 1
        for item in data['results']:
            assert item['module'] == 'assets'

    def test_no_filter_searches_all_modules(self):
        user = AdminUserFactory()
        _make_risk('CrossModuleSearch3821')
        _make_policy('CrossModuleSearch3821 Policy')
        resp = _client(user).get('/api/search/?q=CrossModuleSearch3821')
        data = resp.json()
        modules = {item['module'] for item in data['results']}
        assert len(modules) >= 2  # should span at least risks + policies


# ── T-505.4: authentication ───────────────────────────────────────────────

@pytest.mark.django_db
class TestGlobalSearchAuth:

    def test_unauthenticated_returns_401(self):
        resp = APIClient().get('/api/search/?q=test')
        assert resp.status_code == 401

    def test_regular_user_can_search(self):
        user = UserFactory()
        resp = _client(user).get('/api/search/?q=test')
        assert resp.status_code == 200


# ── T-505.5: limit param ──────────────────────────────────────────────────

@pytest.mark.django_db
class TestGlobalSearchLimit:

    def setup_method(self):
        cache.clear()

    def test_limit_respected(self):
        user = AdminUserFactory()
        # create several risks with common keyword
        for i in range(10):
            _make_risk(f'LimitTestRisk{i} Common9999')

        resp = _client(user).get('/api/search/?q=Common9999&limit=3')
        data = resp.json()
        assert len(data['results']) <= 3

    def test_limit_capped_at_50(self):
        user = AdminUserFactory()
        # limit=100 should be silently capped at 50
        resp = _client(user).get('/api/search/?q=test&limit=100')
        assert resp.status_code == 200
        data = resp.json()
        assert len(data['results']) <= 50
