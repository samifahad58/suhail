"""
Tests for T-405: Policy Review Alerts.

Covers:
  - check_policy_reviews management command behaviour
  - GET /api/policies/review-alerts/ endpoint

Run with:
    pytest risks/test_policy_reviews.py -v
"""

from datetime import timedelta
from io import StringIO

import pytest
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from risks.factories import AdminUserFactory, UserFactory
from risks.models import Notification, PolicyDocument


# ── Helpers ────────────────────────────────────────────────────────────────────

def make_policy(admin, title='Test Policy', status='published', days_offset=None):
    """Create a PolicyDocument with optional next_review_date offset from today."""
    next_review = None
    if days_offset is not None:
        next_review = (timezone.now() + timedelta(days=days_offset)).date()
    return PolicyDocument.objects.create(
        title=title,
        description='Test description',
        status=status,
        next_review_date=next_review,
        created_by=admin,
        owner=admin,
    )


# ── Management command tests ───────────────────────────────────────────────────

@pytest.mark.django_db
class TestPolicyReviewCommand:

    def test_expired_policy_changes_status(self):
        """سياسة منتهية الصلاحية تتغير حالتها لـ expired."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Expired Policy', 'published', days_offset=-5)

        call_command('check_policy_reviews', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'expired'

    def test_approved_expired_policy_changes_status(self):
        """سياسة بحالة approved وانتهت صلاحيتها تتغير لـ expired."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Approved Expired', 'approved', days_offset=-1)

        call_command('check_policy_reviews', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'expired'

    def test_upcoming_policy_stays_published(self):
        """سياسة قاربت الموعد تبقى published ولا تتغير."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Upcoming Policy', 'published', days_offset=15)

        call_command('check_policy_reviews', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'published'

    def test_dry_run_no_status_change(self):
        """dry-run لا يغيّر حالة أي سياسة."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Dry Run Test', 'published', days_offset=-5)

        call_command('check_policy_reviews', '--dry-run', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'published'   # unchanged

    def test_dry_run_no_notifications(self):
        """dry-run لا ينشئ أي إشعارات."""
        admin = AdminUserFactory()
        make_policy(admin, 'Dry Notif Test', 'published', days_offset=-3)
        before_count = Notification.objects.count()

        call_command('check_policy_reviews', '--dry-run', stdout=StringIO())

        assert Notification.objects.count() == before_count

    def test_future_policy_not_affected(self):
        """سياسة موعدها بعيد لا تتأثر."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Future Policy', 'published', days_offset=90)

        call_command('check_policy_reviews', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'published'

    def test_no_review_date_policy_not_affected(self):
        """سياسة بدون next_review_date لا تتأثر."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'No Date Policy', 'published', days_offset=None)

        call_command('check_policy_reviews', stdout=StringIO())

        policy.refresh_from_db()
        assert policy.status == 'published'

    def test_custom_days_before_excludes_out_of_range(self):
        """--days-before=7 لا يُنبّه على سياسة بعد 10 أيام."""
        admin = AdminUserFactory()
        policy = make_policy(admin, 'Beyond Range', 'published', days_offset=10)

        out = StringIO()
        call_command('check_policy_reviews', '--days-before', '7', stdout=out)
        output = out.getvalue()

        # The policy shouldn't appear in the upcoming list
        assert 'Beyond Range' not in output

    def test_expired_creates_notification(self):
        """سياسة منتهية تُنشئ Notification للمستلمين."""
        admin = AdminUserFactory()
        make_policy(admin, 'Notif Expired', 'published', days_offset=-2)

        call_command('check_policy_reviews', stdout=StringIO())

        assert Notification.objects.filter(
            recipient=admin,
            message__icontains='Notif Expired',
        ).exists()

    def test_idempotent_no_duplicate_notifications(self):
        """تشغيل الـ command مرتين لا يضاعف الإشعارات."""
        admin = AdminUserFactory()
        make_policy(admin, 'Idem Policy', 'published', days_offset=-1)

        call_command('check_policy_reviews', stdout=StringIO())
        call_command('check_policy_reviews', stdout=StringIO())

        count = Notification.objects.filter(
            recipient=admin,
            message__icontains='Idem Policy',
        ).count()
        assert count == 1


# ── Review Alerts API tests ────────────────────────────────────────────────────

@pytest.mark.django_db
class TestReviewAlertsAPI:

    @pytest.fixture
    def client(self):
        return APIClient()

    @pytest.fixture
    def admin(self, db):
        return AdminUserFactory()

    def test_review_alerts_returns_expired_and_upcoming(self, client, admin):
        """الـ endpoint يرجع السياسات المنتهية والقاربة الموعد."""
        make_policy(admin, 'Exp 1', 'expired',    days_offset=-5)
        make_policy(admin, 'Up 1',  'published',  days_offset=10)
        make_policy(admin, 'Far 1', 'published',  days_offset=90)

        client.force_authenticate(user=admin)
        res = client.get('/api/policies/review-alerts/')

        assert res.status_code == 200
        data = res.json()
        assert data['expired_count'] >= 1
        assert data['upcoming_count'] >= 1
        assert 'expired' in data and 'upcoming' in data
        assert 'total_published' in data

    def test_review_alerts_empty_when_no_issues(self, client, admin):
        """الـ endpoint يرجع أصفار إذا لم توجد سياسات مشكلة."""
        make_policy(admin, 'Fine Policy', 'published', days_offset=60)

        client.force_authenticate(user=admin)
        res = client.get('/api/policies/review-alerts/')

        assert res.status_code == 200
        data = res.json()
        assert data['expired_count'] == 0
        assert data['upcoming_count'] == 0

    def test_review_alerts_unauthenticated_rejected(self, client):
        """بدون auth يرجع 401 أو 403."""
        res = client.get('/api/policies/review-alerts/')
        assert res.status_code in (401, 403)

    def test_review_alerts_expired_list_contains_correct_policy(self, client, admin):
        """السياسة المنتهية تظهر في قائمة expired."""
        policy = make_policy(admin, 'Check Expired Title', 'expired', days_offset=-3)

        client.force_authenticate(user=admin)
        res = client.get('/api/policies/review-alerts/')

        assert res.status_code == 200
        ids = [p['id'] for p in res.json()['expired']]
        assert policy.id in ids

    def test_review_alerts_upcoming_list_contains_correct_policy(self, client, admin):
        """السياسة القاربة الموعد تظهر في قائمة upcoming."""
        policy = make_policy(admin, 'Check Upcoming Title', 'published', days_offset=20)

        client.force_authenticate(user=admin)
        res = client.get('/api/policies/review-alerts/')

        assert res.status_code == 200
        ids = [p['id'] for p in res.json()['upcoming']]
        assert policy.id in ids
