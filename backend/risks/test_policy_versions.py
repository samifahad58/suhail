"""
T-402: Policy Version Control Tests
Tests for publish-creates-version, version increment, is_current, restore, compare endpoints.
"""
import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory, GRCManagerFactory
from risks.models import PolicyDocument, PolicyVersion


# ── Helpers ───────────────────────────────────────────────────────────────────

def _login(client, user):
    cache.clear()
    client.post('/api/auth/token/', {
        'username': user.username,
        'password': 'TestPass123!',
    }, content_type='application/json')


def _make_approved(created_by, title='Test Policy'):
    return PolicyDocument.objects.create(
        title=title,
        status='approved',
        created_by=created_by,
    )


def _publish(client, policy, change_summary=''):
    return client.post(
        f'/api/policies/{policy.id}/publish/',
        {'change_summary': change_summary},
        content_type='application/json',
    )


# ── Test Suite ────────────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestPolicyVersions:

    def setup_method(self):
        cache.clear()

    def test_publish_creates_version(self, client):
        """النشر ينشئ إصدار جديد تلقائياً"""
        admin = AdminUserFactory()
        _login(client, admin)
        policy = _make_approved(admin)

        resp = _publish(client, policy, 'الإصدار الأول')
        assert resp.status_code == 200
        data = resp.json()
        assert data['version'] == '1.0'
        assert PolicyVersion.objects.filter(policy=policy).count() == 1

    def test_version_number_increments(self, client):
        """رقم الإصدار يزيد مع كل نشر"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = _make_approved(admin, title='Versioned')
        _publish(client, policy, 'v1')

        # Reset to approved for second publish
        policy.status = 'approved'
        policy.save()
        _publish(client, policy, 'v2')

        versions = PolicyVersion.objects.filter(policy=policy).order_by('published_at')
        assert versions.count() == 2
        assert versions[0].version_number == '1.0'
        assert versions[1].version_number == '1.1'

    def test_only_one_current_version(self, client):
        """إصدار واحد فقط يكون current في أي وقت"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = _make_approved(admin, title='Current Test')
        _publish(client, policy)

        policy.status = 'approved'
        policy.save()
        _publish(client, policy)

        current = PolicyVersion.objects.filter(policy=policy, is_current=True)
        assert current.count() == 1
        assert current.first().version_number == '1.1'

    def test_snapshot_data_saved(self, client):
        """snapshot_data يحفظ بيانات السياسة وقت النشر"""
        admin = AdminUserFactory()
        _login(client, admin)
        policy = _make_approved(admin, title='Snapshot Test')

        _publish(client, policy, 'snapshot check')

        version = PolicyVersion.objects.filter(policy=policy).first()
        assert version.snapshot_data.get('title') == 'Snapshot Test'
        assert version.change_summary == 'snapshot check'
        assert version.published_by == admin

    def test_list_versions(self, client):
        """عرض إصدارات سياسة"""
        admin = AdminUserFactory()
        _login(client, admin)
        policy = _make_approved(admin)
        _publish(client, policy)

        resp = client.get(f'/api/policy-versions/?policy={policy.id}')
        assert resp.status_code == 200
        data = resp.json()
        results = data if isinstance(data, list) else data.get('results', data)
        assert len(results) == 1
        assert results[0]['version_number'] == '1.0'

    def test_restore_version(self, client):
        """استعادة إصدار سابق يعيد بيانات السياسة ويضعها في draft"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = _make_approved(admin, title='Original Title')
        _publish(client, policy, 'original')

        first_version = PolicyVersion.objects.filter(policy=policy).first()

        # Change title and publish again
        policy.title = 'Changed Title'
        policy.status = 'approved'
        policy.save()
        _publish(client, policy, 'changed')

        # Restore first version
        resp = client.post(f'/api/policy-versions/{first_version.id}/restore/')
        assert resp.status_code == 200

        policy.refresh_from_db()
        assert policy.title == 'Original Title'
        assert policy.status == 'draft'

    def test_compare_versions(self, client):
        """مقارنة إصدارين تُرجع الفروقات"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = _make_approved(admin, title='Title v1')
        _publish(client, policy)
        v1 = PolicyVersion.objects.filter(policy=policy).first()

        policy.title = 'Title v2'
        policy.status = 'approved'
        policy.save()
        _publish(client, policy)
        v2 = PolicyVersion.objects.filter(policy=policy, is_current=True).first()

        resp = client.get(f'/api/policy-versions/compare/?version_a={v1.id}&version_b={v2.id}')
        assert resp.status_code == 200
        data = resp.json()
        assert 'differences' in data
        assert 'title' in data['differences']
        assert data['differences']['title']['old'] == 'Title v1'
        assert data['differences']['title']['new'] == 'Title v2'

    def test_compare_missing_params_returns_400(self, client):
        """compare بدون params يرجع 400"""
        admin = AdminUserFactory()
        _login(client, admin)

        resp = client.get('/api/policy-versions/compare/')
        assert resp.status_code == 400

    def test_publish_non_approved_returns_400(self, client):
        """لا يمكن نشر سياسة غير معتمدة"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = PolicyDocument.objects.create(
            title='Draft Policy', status='draft', created_by=admin,
        )
        resp = _publish(client, policy)
        assert resp.status_code == 400

    def test_grc_manager_can_publish(self, client):
        """GRC Manager يمكنه نشر سياسة معتمدة"""
        manager = GRCManagerFactory()
        _login(client, manager)

        policy = _make_approved(manager)
        resp = _publish(client, policy, 'GRC publish test')
        assert resp.status_code == 200
        assert PolicyVersion.objects.filter(policy=policy).count() == 1

    def test_policy_version_updates_on_publish(self, client):
        """policy.version يُحدَّث بعد النشر"""
        admin = AdminUserFactory()
        _login(client, admin)

        policy = _make_approved(admin)
        _publish(client, policy)

        policy.refresh_from_db()
        assert policy.version == '1.0'

        policy.status = 'approved'
        policy.save()
        _publish(client, policy)

        policy.refresh_from_db()
        assert policy.version == '1.1'
