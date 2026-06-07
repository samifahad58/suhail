"""
T-401: Policy Approval Workflow Tests
Tests for submit/approve/reject/return-for-review/publish/history endpoints.
"""
import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory, GRCManagerFactory, UserFactory
from risks.models import PolicyDocument, PolicyApproval, PolicyApprovalNotification


# ── Helpers ───────────────────────────────────────────────────────────────────

def _login(client, user):
    cache.clear()  # reset throttle counters before each login
    client.post('/api/auth/token/', {
        'username': user.username,
        'password': 'TestPass123!'
    }, content_type='application/json')


def _make_policy(owner, status='draft'):
    return PolicyDocument.objects.create(
        title='Test Policy',
        description='A policy for workflow testing',
        policy_type='policy',
        version='1.0',
        status=status,
        owner=owner,
        created_by=owner,
    )


# ── Test Suite ────────────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestPolicyWorkflow:

    def setup_method(self):
        cache.clear()

    def test_submit_for_approval_success(self, client):
        """Owner can submit a draft policy with approvers."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        _login(client, owner)
        policy = _make_policy(owner)

        resp = client.post(
            f'/api/policies/{policy.id}/submit/',
            {'approvers': [{'user_id': approver.id, 'level': 1}]},
            content_type='application/json',
        )
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'submitted'
        assert PolicyApproval.objects.filter(policy=policy, approver=approver, level=1).exists()

    def test_submit_requires_approvers(self, client):
        """Submit without approvers returns 400."""
        owner = GRCManagerFactory()
        _login(client, owner)
        policy = _make_policy(owner)

        resp = client.post(
            f'/api/policies/{policy.id}/submit/',
            {'approvers': []},
            content_type='application/json',
        )
        assert resp.status_code == 400

    def test_submit_invalid_status(self, client):
        """Cannot submit an already-submitted policy."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        _login(client, owner)
        policy = _make_policy(owner, status='submitted')

        resp = client.post(
            f'/api/policies/{policy.id}/submit/',
            {'approvers': [{'user_id': approver.id, 'level': 1}]},
            content_type='application/json',
        )
        assert resp.status_code == 400

    def test_approve_advances_to_next_level(self, client):
        """Level 1 approval triggers notification to level 2."""
        owner    = GRCManagerFactory()
        level1   = UserFactory()
        level2   = UserFactory()
        # Create directly — no need to login as owner here
        policy = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(policy=policy, approver=level1, level=1, status='pending')
        PolicyApproval.objects.create(policy=policy, approver=level2, level=2, status='pending')

        _login(client, level1)
        resp = client.post(
            f'/api/policies/{policy.id}/approve/',
            {'comments': 'Looks good'},
            content_type='application/json',
        )
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'under_review'
        assert PolicyApprovalNotification.objects.filter(recipient=level2).exists()

    def test_approve_final_level_marks_approved(self, client):
        """Approving the last level sets policy status to approved."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        policy   = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(policy=policy, approver=approver, level=1, status='pending')

        _login(client, approver)
        resp = client.post(
            f'/api/policies/{policy.id}/approve/',
            {'comments': ''},
            content_type='application/json',
        )
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'approved'

    def test_approve_non_pending_returns_400(self, client):
        """Approver without a pending approval gets 400."""
        owner = GRCManagerFactory()
        other = UserFactory()
        policy = _make_policy(owner, status='submitted')

        _login(client, other)
        resp = client.post(
            f'/api/policies/{policy.id}/approve/',
            {},
            content_type='application/json',
        )
        assert resp.status_code == 400

    def test_reject_sets_rejected_status(self, client):
        """Rejecting a policy sets status to rejected and notifies owner."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        policy   = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(policy=policy, approver=approver, level=1, status='pending')

        _login(client, approver)
        resp = client.post(
            f'/api/policies/{policy.id}/reject/',
            {'comments': 'Needs more detail'},
            content_type='application/json',
        )
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'rejected'

    def test_reject_requires_comments(self, client):
        """Reject without comments returns 400."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        policy   = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(policy=policy, approver=approver, level=1, status='pending')

        _login(client, approver)
        resp = client.post(
            f'/api/policies/{policy.id}/reject/',
            {'comments': ''},
            content_type='application/json',
        )
        assert resp.status_code == 400

    def test_return_for_review_sets_draft(self, client):
        """Return-for-review sets policy back to draft."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        policy   = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(policy=policy, approver=approver, level=1, status='pending')

        _login(client, approver)
        resp = client.post(
            f'/api/policies/{policy.id}/return-for-review/',
            {'comments': 'Please revise section 3'},
            content_type='application/json',
        )
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'draft'

    def test_publish_approved_policy(self, client):
        """Admin can publish an approved policy."""
        admin  = AdminUserFactory()
        owner  = GRCManagerFactory()
        policy = _make_policy(owner, status='approved')

        _login(client, admin)
        resp = client.post(f'/api/policies/{policy.id}/publish/')
        assert resp.status_code == 200
        policy.refresh_from_db()
        assert policy.status == 'published'

    def test_publish_non_approved_returns_400(self, client):
        """Cannot publish a policy that is not approved."""
        admin  = AdminUserFactory()
        owner  = GRCManagerFactory()
        policy = _make_policy(owner, status='draft')

        _login(client, admin)
        resp = client.post(f'/api/policies/{policy.id}/publish/')
        assert resp.status_code == 400

    def test_approval_history_endpoint(self, client):
        """Approval history returns list of approvals."""
        owner    = GRCManagerFactory()
        approver = UserFactory()
        policy   = _make_policy(owner, status='submitted')
        PolicyApproval.objects.create(
            policy=policy, approver=approver, level=1,
            status='approved', comments='OK',
        )

        _login(client, owner)
        resp = client.get(f'/api/policies/{policy.id}/approval-history/')
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]['status'] == 'approved'
        assert data[0]['level'] == 1
