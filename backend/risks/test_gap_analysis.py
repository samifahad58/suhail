"""
T-501 Gap Analysis — backend API tests.

Covers:
  - Endpoint returns correct shape
  - Compliance rate calculation (ComplianceControl — canonical for all frameworks)
  - Framework filter (?framework=<id>)
  - Domain breakdown present when controls exist
  - Top-gaps list present
  - 401 for unauthenticated requests
"""
import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory
from risks.models import (
    ComplianceFramework,
    ComplianceDomain,
    ComplianceSubdomain,
    ComplianceControl,
)

URL = '/api/gap-analysis/'


def _login(client, user):
    """Obtain JWT cookie via /api/auth/token/."""
    client.post(
        '/api/auth/token/',
        {'username': user.username, 'password': 'TestPass123!'},
        content_type='application/json',
    )


def _make_ecc_framework(name='ECC Test'):
    fw = ComplianceFramework.objects.create(
        name=name,
        framework_type='NCA_ECC',
        version='2024',
        description='test',
        issuer='NCA',
        is_active=True,
    )
    domain = ComplianceDomain.objects.create(
        framework=fw, code='1', name_en='Governance', name_ar='الحوكمة', order=1
    )
    sub = ComplianceSubdomain.objects.create(
        domain=domain, code='1-1', name_en='Strategy', name_ar='الاستراتيجية', order=1
    )
    return fw, domain, sub


def _make_sec_framework(name='NIST Test'):
    fw = ComplianceFramework.objects.create(
        name=name,
        framework_type='NIST_800_53',
        version='rev5',
        description='test',
        issuer='NIST',
        is_active=True,
    )
    return fw


@pytest.mark.django_db
class TestGapAnalysisShape:
    def setup_method(self):
        cache.clear()

    def test_returns_200_with_summary_and_frameworks(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        resp = client.get(URL)
        assert resp.status_code == 200
        data = resp.json()
        assert 'summary' in data
        assert 'frameworks' in data
        s = data['summary']
        assert 'total_frameworks' in s
        assert 'average_compliance' in s
        assert 'total_controls' in s
        assert 'total_gaps' in s

    def test_unauthenticated_returns_401(self, client):
        resp = client.get(URL)
        assert resp.status_code == 401

    def test_framework_has_required_keys(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, domain, sub = _make_ecc_framework('KeyCheck FW')
        ComplianceControl.objects.create(
            subdomain=sub, framework=fw,
            code='1-1-1', name_en='Control A',
            compliance_status='compliant', priority='high',
        )
        resp = client.get(URL)
        assert resp.status_code == 200
        fw_data = next(
            (f for f in resp.json()['frameworks'] if f['framework_id'] == fw.id), None
        )
        assert fw_data is not None
        for key in ('framework_id', 'framework_name', 'total_controls',
                    'compliance_rate', 'implemented', 'partially_implemented',
                    'not_implemented', 'domains', 'top_gaps'):
            assert key in fw_data, f'Missing key: {key}'


@pytest.mark.django_db
class TestGapAnalysisComplianceControl:
    """Tests using ComplianceControl (ECC-2024 path)."""

    def setup_method(self):
        cache.clear()

    def _create_controls(self, fw, sub, statuses):
        for i, status in enumerate(statuses):
            ComplianceControl.objects.create(
                subdomain=sub, framework=fw,
                code=f'T-{i}', name_en=f'Control {i}',
                compliance_status=status, priority='high',
            )

    def test_all_compliant_gives_100_pct(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, _, sub = _make_ecc_framework('Full Compliant FW')
        self._create_controls(fw, sub, ['compliant', 'compliant', 'compliant'])

        resp = client.get(f'{URL}?framework={fw.id}')
        assert resp.status_code == 200
        fw_data = resp.json()['frameworks'][0]
        assert fw_data['compliance_rate'] == 100.0
        assert fw_data['implemented'] == 3
        assert fw_data['not_implemented'] == 0

    def test_all_not_compliant_gives_0_pct(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, _, sub = _make_ecc_framework('Zero Compliant FW')
        self._create_controls(fw, sub, ['not_compliant', 'not_compliant'])

        resp = client.get(f'{URL}?framework={fw.id}')
        fw_data = resp.json()['frameworks'][0]
        assert fw_data['compliance_rate'] == 0.0
        assert fw_data['not_implemented'] == 2

    def test_partial_counts_as_half(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, _, sub = _make_ecc_framework('Partial FW')
        # 2 compliant + 2 partial out of 4 → (2 + 2×0.5)/4 = 75%
        self._create_controls(fw, sub, ['compliant', 'compliant', 'partial', 'partial'])

        resp = client.get(f'{URL}?framework={fw.id}')
        fw_data = resp.json()['frameworks'][0]
        assert fw_data['compliance_rate'] == 75.0

    def test_domains_present(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, domain, sub = _make_ecc_framework('Domain FW')
        self._create_controls(fw, sub, ['compliant', 'not_compliant'])

        resp = client.get(f'{URL}?framework={fw.id}')
        fw_data = resp.json()['frameworks'][0]
        assert len(fw_data['domains']) >= 1
        d = fw_data['domains'][0]
        assert 'name' in d
        assert 'compliance_rate' in d
        assert 0 <= d['compliance_rate'] <= 100

    def test_top_gaps_contains_not_compliant_controls(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw, _, sub = _make_ecc_framework('Gaps FW')
        self._create_controls(fw, sub, ['not_compliant', 'not_compliant', 'compliant'])

        resp = client.get(f'{URL}?framework={fw.id}')
        fw_data = resp.json()['frameworks'][0]
        assert len(fw_data['top_gaps']) == 2
        for gap in fw_data['top_gaps']:
            assert gap['status'] == 'not_compliant'


@pytest.mark.django_db
class TestGapAnalysisFilter:
    def setup_method(self):
        cache.clear()

    def test_filter_by_framework_returns_one(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        fw1, _, sub1 = _make_ecc_framework('FW Alpha')
        fw2, _, sub2 = _make_ecc_framework('FW Beta')

        for fw, sub in [(fw1, sub1), (fw2, sub2)]:
            ComplianceControl.objects.create(
                subdomain=sub, framework=fw,
                code=f'C-{fw.id}', name_en='ctrl',
                compliance_status='compliant', priority='high',
            )

        resp = client.get(f'{URL}?framework={fw1.id}')
        data = resp.json()
        assert len(data['frameworks']) == 1
        assert data['frameworks'][0]['framework_id'] == fw1.id

    def test_all_frameworks_returned_without_filter(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        before = client.get(URL).json()['summary']['total_frameworks']

        fw1, _, _ = _make_ecc_framework('New FW 1')
        fw2        = _make_sec_framework('New FW 2')

        resp = client.get(URL)
        after = resp.json()['summary']['total_frameworks']
        assert after == before + 2

    def test_nonexistent_framework_returns_empty(self, client):
        admin = AdminUserFactory()
        _login(client, admin)
        resp = client.get(f'{URL}?framework=99999')
        data = resp.json()
        assert data['frameworks'] == []
        assert data['summary']['total_frameworks'] == 0
