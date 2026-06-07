"""
T-403: Policy Acknowledgment Tests
Tests for send-requests, acknowledge, my-pending, stats, reminders, overdue.
"""
import pytest
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta

from risks.factories import AdminUserFactory, UserFactory
from risks.models import PolicyDocument, PolicyAcknowledgment


def _login(client, user):
    cache.clear()
    client.post('/api/auth/token/', {
        'username': user.username,
        'password': 'TestPass123!',
    }, content_type='application/json')


def _create_policy(user):
    return PolicyDocument.objects.create(
        title='سياسة اختبارية',
        status='published',
        version='1.0',
        created_by=user,
    )


@pytest.mark.django_db
class TestPolicyAcknowledgments:

    def setup_method(self):
        cache.clear()

    def test_send_acknowledgment_requests(self, client):
        """إرسال طلبات إقرار لـ 5 مستخدمين"""
        admin = AdminUserFactory()
        users = [UserFactory() for _ in range(5)]
        policy = _create_policy(admin)

        _login(client, admin)
        response = client.post('/api/policy-acknowledgments/send-requests/', {
            'policy_id': policy.id,
            'user_ids': [u.id for u in users],
            'due_date': str((timezone.now() + timedelta(days=14)).date()),
        }, content_type='application/json')

        assert response.status_code == 200
        assert response.json()['created'] == 5
        assert PolicyAcknowledgment.objects.filter(policy=policy).count() == 5

    def test_acknowledge_policy(self, client):
        """مستخدم يقر بالسياسة"""
        admin = AdminUserFactory()
        user = UserFactory()
        policy = _create_policy(admin)

        ack = PolicyAcknowledgment.objects.create(
            policy=policy, user=user, version='1.0',
            requested_by=admin, status='pending',
        )

        _login(client, user)
        response = client.post(f'/api/policy-acknowledgments/{ack.id}/acknowledge/', {
            'notes': 'تم القراءة والفهم',
        }, content_type='application/json')

        assert response.status_code == 200
        ack.refresh_from_db()
        assert ack.status == 'acknowledged'
        assert ack.acknowledged_at is not None

    def test_cannot_acknowledge_for_others(self, client):
        """لا يمكن الإقرار نيابة عن آخر"""
        admin = AdminUserFactory()
        user1 = UserFactory()
        user2 = UserFactory()
        policy = _create_policy(admin)

        ack = PolicyAcknowledgment.objects.create(
            policy=policy, user=user1, version='1.0',
            requested_by=admin,
        )

        _login(client, user2)
        response = client.post(f'/api/policy-acknowledgments/{ack.id}/acknowledge/', {},
                               content_type='application/json')
        assert response.status_code == 403

    def test_my_pending(self, client):
        """عرض الإقرارات المعلقة للمستخدم"""
        admin = AdminUserFactory()
        user = UserFactory()
        policy = _create_policy(admin)

        PolicyAcknowledgment.objects.create(
            policy=policy, user=user, version='1.0',
            requested_by=admin, status='pending',
        )

        _login(client, user)
        response = client.get('/api/policy-acknowledgments/my-pending/')
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_stats(self, client):
        """إحصائيات الإقرار: 3 من 5 = 60%"""
        admin = AdminUserFactory()
        policy = _create_policy(admin)

        for i in range(5):
            u = UserFactory()
            ack = PolicyAcknowledgment.objects.create(
                policy=policy, user=u, version='1.0',
                requested_by=admin, status='pending',
            )
            if i < 3:
                ack.status = 'acknowledged'
                ack.acknowledged_at = timezone.now()
                ack.save()

        _login(client, admin)
        response = client.get(f'/api/policy-acknowledgments/stats/?policy={policy.id}')
        assert response.status_code == 200
        data = response.json()
        assert data['total_requested'] == 5
        assert data['acknowledged'] == 3
        assert data['acknowledgment_rate'] == 60.0

    def test_duplicate_request_skipped(self, client):
        """إعادة إرسال لنفس المستخدم تُتخطى"""
        admin = AdminUserFactory()
        user = UserFactory()
        policy = _create_policy(admin)

        _login(client, admin)
        client.post('/api/policy-acknowledgments/send-requests/', {
            'policy_id': policy.id,
            'user_ids': [user.id],
        }, content_type='application/json')

        response = client.post('/api/policy-acknowledgments/send-requests/', {
            'policy_id': policy.id,
            'user_ids': [user.id],
        }, content_type='application/json')

        assert response.json()['skipped'] == 1
        assert PolicyAcknowledgment.objects.filter(policy=policy, user=user).count() == 1

    def test_send_reminders(self, client):
        """إرسال تذكيرات"""
        admin = AdminUserFactory()
        user = UserFactory()
        policy = _create_policy(admin)

        PolicyAcknowledgment.objects.create(
            policy=policy, user=user, version='1.0',
            requested_by=admin, status='pending',
        )

        _login(client, admin)
        response = client.post('/api/policy-acknowledgments/send-reminders/', {
            'policy_id': policy.id,
        }, content_type='application/json')
        assert response.status_code == 200
        assert response.json()['reminders_sent'] == 1

    def test_overdue_detection(self, client):
        """كشف الإقرارات المتأخرة"""
        admin = AdminUserFactory()
        user = UserFactory()
        policy = _create_policy(admin)

        PolicyAcknowledgment.objects.create(
            policy=policy, user=user, version='1.0',
            requested_by=admin, status='pending',
            due_date=(timezone.now() - timedelta(days=5)).date(),
        )

        _login(client, admin)
        response = client.get(f'/api/policy-acknowledgments/stats/?policy={policy.id}')
        assert response.json()['overdue'] == 1
