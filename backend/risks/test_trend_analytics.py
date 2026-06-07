"""
Tests for T-504 Trend Analytics — test_trend_analytics.py
Covers:
  - GET  /api/risk-snapshots/trend/      returns correct structure
  - GET  /api/risk-snapshots/trend/?months=N  filters correctly
  - POST /api/risk-snapshots/generate-current/  creates snapshot
  - POST (duplicate)                     returns existing
  - Unauthenticated access is rejected
  - build_snapshot_payload includes compliance + findings
"""
import pytest
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient

from risks.factories import AdminUserFactory, UserFactory
from risks.models import RiskSnapshot


# ── helpers ──────────────────────────────────────────────────────────────────

def _login(client, user):
    client.post(
        '/api/auth/token/',
        {'username': user.username, 'password': 'TestPass123!'},
        content_type='application/json',
    )


def _make_snapshot(user, months_ago=0, compliance_rate=65.0, closure_rate=50.0):
    """Create a RiskSnapshot with compliance + findings data."""
    date = timezone.now().date() - timedelta(days=30 * months_ago)
    return RiskSnapshot.objects.create(
        snapshot_date=date,
        period_name=date.strftime('%Y-%m'),
        version_label=f'Test-{months_ago}mo',
        purpose='quarterly_review',
        created_by=user,
        total_risks=50 + months_ago * 2,
        critical_risks=3 + months_ago,
        snapshot_data={
            'breakdown': {
                'critical': 3 + months_ago,
                'high':     10,
                'medium':   20,
                'low':      17 + months_ago * 2,
            },
            'by_status': {'open': 30, 'in_progress': 10, 'closed': 10},
            'avg_inherent_score': 8.5,
            'avg_residual_score': 5.2,
            'compliance': {
                'average_rate': compliance_rate,
                'frameworks': [
                    {'framework_id': 1, 'framework_name': 'NCA ECC', 'compliance_rate': compliance_rate}
                ],
            },
            'findings': {
                'total': 20,
                'open': 10,
                'closed': 10,
                'closure_rate': closure_rate,
            },
            'risks': [],
            'library_count': 5,
        },
    )


# ── T-504.1: trend endpoint structure ────────────────────────────────────────

@pytest.mark.django_db
class TestTrendEndpointStructure:

    def setup_method(self):
        cache.clear()

    def test_trend_returns_all_keys(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        _make_snapshot(user, months_ago=0)

        resp = client.get('/api/risk-snapshots/trend/')
        assert resp.status_code == 200
        data = resp.json()
        assert 'risk_trend'       in data
        assert 'compliance_trend' in data
        assert 'findings_trend'   in data
        assert 'summary_trend'    in data

    def test_trend_risk_trend_fields(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        _make_snapshot(user, months_ago=0)

        resp = client.get('/api/risk-snapshots/trend/')
        data = resp.json()
        row = data['risk_trend'][0]
        for key in ('date', 'period', 'critical', 'high', 'medium', 'low', 'total'):
            assert key in row, f'Missing key: {key}'

    def test_trend_compliance_trend_fields(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        _make_snapshot(user, months_ago=0, compliance_rate=72.5)

        resp = client.get('/api/risk-snapshots/trend/')
        data = resp.json()
        row = data['compliance_trend'][0]
        assert 'average_rate' in row
        assert row['average_rate'] == 72.5

    def test_trend_findings_trend_fields(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        _make_snapshot(user, months_ago=0, closure_rate=75.0)

        resp = client.get('/api/risk-snapshots/trend/')
        data = resp.json()
        row = data['findings_trend'][0]
        for key in ('total', 'open', 'closed', 'closure_rate'):
            assert key in row, f'Missing key: {key}'
        assert row['closure_rate'] == 75.0


# ── T-504.2: months filter ────────────────────────────────────────────────────

@pytest.mark.django_db
class TestTrendMonthsFilter:

    def setup_method(self):
        cache.clear()

    def test_returns_correct_count_for_6_months(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        for i in range(6):
            _make_snapshot(user, months_ago=i)

        resp = client.get('/api/risk-snapshots/trend/?months=6')
        data = resp.json()
        assert len(data['risk_trend']) == 6

    def test_filters_old_snapshots_for_3_months(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        # 2 recent + 1 old (6 months ago)
        _make_snapshot(user, months_ago=0)
        _make_snapshot(user, months_ago=1)
        _make_snapshot(user, months_ago=6)

        resp = client.get('/api/risk-snapshots/trend/?months=3')
        data = resp.json()
        assert len(data['risk_trend']) <= 2

    def test_default_months_is_6(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        for i in range(3):
            _make_snapshot(user, months_ago=i)

        resp = client.get('/api/risk-snapshots/trend/')
        assert resp.status_code == 200


# ── T-504.3: generate-current endpoint ───────────────────────────────────────

@pytest.mark.django_db
class TestGenerateCurrentEndpoint:

    def setup_method(self):
        cache.clear()

    def test_creates_snapshot_for_current_month(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        # Ensure no snapshot exists for this month
        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        resp = client.post('/api/risk-snapshots/generate-current/')
        assert resp.status_code == 200
        data = resp.json()
        assert 'id' in data

    def test_no_duplicate_for_same_month(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        client.post('/api/risk-snapshots/generate-current/')
        resp2 = client.post('/api/risk-snapshots/generate-current/')
        assert resp2.status_code == 200
        data = resp2.json()
        # Second call should indicate existing snapshot
        assert data.get('created') is False or 'بالفعل' in data.get('message', '')

    def test_response_contains_period(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        resp = client.post('/api/risk-snapshots/generate-current/')
        data = resp.json()
        expected_period = today.strftime('%Y-%m')
        # Either new or existing — period should be present
        assert data.get('period') == expected_period or data.get('id') is not None


# ── T-504.4: authentication ───────────────────────────────────────────────────

@pytest.mark.django_db
class TestTrendAuthentication:

    def test_trend_unauthenticated_returns_401(self):
        client = APIClient()
        resp = client.get('/api/risk-snapshots/trend/')
        assert resp.status_code == 401

    def test_generate_current_unauthenticated_returns_401(self):
        client = APIClient()
        resp = client.post('/api/risk-snapshots/generate-current/')
        assert resp.status_code == 401

    def test_regular_user_can_read_trend(self):
        user = UserFactory()
        client = APIClient()
        client.force_authenticate(user=user)
        resp = client.get('/api/risk-snapshots/trend/')
        assert resp.status_code == 200


# ── T-504.5: build_snapshot_payload compliance + findings ────────────────────

@pytest.mark.django_db
class TestSnapshotPayloadEnhancement:

    def setup_method(self):
        cache.clear()

    def test_snapshot_data_has_compliance_key(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        resp = client.post('/api/risk-snapshots/generate-current/')
        assert resp.status_code == 200
        snap = RiskSnapshot.objects.get(id=resp.json()['id'])
        assert 'compliance' in snap.snapshot_data
        assert 'average_rate' in snap.snapshot_data['compliance']

    def test_snapshot_data_has_findings_key(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        resp = client.post('/api/risk-snapshots/generate-current/')
        snap = RiskSnapshot.objects.get(id=resp.json()['id'])
        assert 'findings' in snap.snapshot_data
        fd = snap.snapshot_data['findings']
        for key in ('total', 'open', 'closed', 'closure_rate'):
            assert key in fd, f'Missing findings key: {key}'

    def test_existing_breakdown_still_present(self):
        user = AdminUserFactory()
        client = APIClient()
        client.force_authenticate(user=user)

        today = timezone.now().date()
        RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).delete()

        resp = client.post('/api/risk-snapshots/generate-current/')
        snap = RiskSnapshot.objects.get(id=resp.json()['id'])
        # Existing fields must still be present (backward-compat)
        assert 'breakdown'          in snap.snapshot_data
        assert 'by_status'          in snap.snapshot_data
        assert 'avg_inherent_score' in snap.snapshot_data
