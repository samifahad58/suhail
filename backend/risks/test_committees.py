"""
Tests for Committee, CommitteeMeeting, MeetingDecision API endpoints.

Run with:
    pytest risks/test_committees.py -v
"""
import datetime
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from risks.factories import AdminUserFactory, UserFactory
from risks.models import Committee, CommitteeMeeting, MeetingDecision


# ── Fixtures ────────────────────────────────────────────────────────────────────

@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def admin(db):
    return AdminUserFactory()


@pytest.fixture
def user(db):
    return UserFactory()


@pytest.fixture
def auth_client(client, admin):
    client.force_authenticate(user=admin)
    return client


@pytest.fixture
def committee(db, admin):
    return Committee.objects.create(
        name='لجنة المخاطر',
        name_en='Risk Committee',
        description='Test committee',
        frequency='quarterly',
    )


@pytest.fixture
def meeting(db, committee, admin):
    return CommitteeMeeting.objects.create(
        committee=committee,
        title='اجتماع مارس',
        date=timezone.now() + datetime.timedelta(days=7),
        duration_minutes=60,
        location='قاعة الاجتماعات',
        created_by=admin,
    )


@pytest.fixture
def decision(db, meeting, admin):
    return MeetingDecision.objects.create(
        meeting=meeting,
        decision_number='DEC-001',
        title='مراجعة خطة المخاطر',
        priority='high',
        assigned_to=admin,
    )


# ── Committee CRUD ──────────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestCommitteeAPI:

    def test_list_committees(self, auth_client, committee):
        res = auth_client.get('/api/committees/')
        assert res.status_code == 200
        data = res.json()
        # pagination_class = None → plain list
        assert isinstance(data, list)
        assert any(c['name'] == 'لجنة المخاطر' for c in data)

    def test_create_committee(self, auth_client, admin):
        payload = {
            'name': 'لجنة الامتثال',
            'name_en': 'Compliance Committee',
            'frequency': 'monthly',
            'responsibilities': ['مراجعة الامتثال'],
            'members': [],
        }
        res = auth_client.post('/api/committees/', payload, format='json')
        assert res.status_code == 201
        assert res.json()['name'] == 'لجنة الامتثال'

    def test_retrieve_committee(self, auth_client, committee):
        res = auth_client.get(f'/api/committees/{committee.id}/')
        assert res.status_code == 200
        data = res.json()
        assert data['name'] == committee.name
        assert 'meetings_count' in data
        assert 'pending_decisions' in data

    def test_update_committee(self, auth_client, committee):
        res = auth_client.patch(
            f'/api/committees/{committee.id}/',
            {'name_en': 'Updated Risk Committee'},
            format='json',
        )
        assert res.status_code == 200
        assert res.json()['name_en'] == 'Updated Risk Committee'

    def test_delete_committee(self, auth_client, committee):
        res = auth_client.delete(f'/api/committees/{committee.id}/')
        assert res.status_code == 204
        assert not Committee.objects.filter(pk=committee.id).exists()

    def test_unauthenticated_rejected(self, client):
        res = client.get('/api/committees/')
        assert res.status_code in (401, 403)


# ── CommitteeMeeting CRUD ───────────────────────────────────────────────────────

@pytest.mark.django_db
class TestCommitteeMeetingAPI:

    def test_create_meeting(self, auth_client, committee, admin):
        payload = {
            'committee': committee.id,
            'title': 'اجتماع أبريل',
            'date': (timezone.now() + datetime.timedelta(days=30)).isoformat(),
            'duration_minutes': 90,
        }
        res = auth_client.post('/api/committee-meetings/', payload, format='json')
        assert res.status_code == 201
        data = res.json()
        assert data['title'] == 'اجتماع أبريل'
        assert data['created_by'] == admin.id

    def test_list_meetings_filtered_by_committee(self, auth_client, meeting, committee):
        res = auth_client.get(f'/api/committee-meetings/?committee={committee.id}')
        assert res.status_code == 200
        data = res.json()
        ids = [m['id'] for m in (data if isinstance(data, list) else data.get('results', []))]
        assert meeting.id in ids

    def test_update_meeting_status(self, auth_client, meeting):
        res = auth_client.patch(
            f'/api/committee-meetings/{meeting.id}/update-status/',
            {'status': 'in_progress'},
            format='json',
        )
        assert res.status_code == 200
        meeting.refresh_from_db()
        assert meeting.status == 'in_progress'

    def test_save_minutes(self, auth_client, meeting):
        minutes_text = 'تمت مناقشة خطة المخاطر بالتفصيل.'
        res = auth_client.patch(
            f'/api/committee-meetings/{meeting.id}/save-minutes/',
            {'minutes': minutes_text},
            format='json',
        )
        assert res.status_code == 200
        meeting.refresh_from_db()
        assert meeting.minutes == minutes_text
        assert meeting.status == 'completed'

    def test_upcoming_filter(self, auth_client, committee, admin):
        # Create a past meeting
        CommitteeMeeting.objects.create(
            committee=committee,
            title='اجتماع قديم',
            date=timezone.now() - datetime.timedelta(days=10),
            created_by=admin,
        )
        res = auth_client.get('/api/committee-meetings/?upcoming=true')
        assert res.status_code == 200
        data = res.json()
        meetings = data if isinstance(data, list) else data.get('results', [])
        assert all(m['status'] == 'scheduled' for m in meetings)


# ── MeetingDecision CRUD ────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestMeetingDecisionAPI:

    def test_create_decision(self, auth_client, meeting):
        payload = {
            'meeting': meeting.id,
            'decision_number': 'DEC-002',
            'title': 'اعتماد الميزانية',
            'priority': 'medium',
        }
        res = auth_client.post('/api/meeting-decisions/', payload, format='json')
        assert res.status_code == 201
        assert res.json()['decision_number'] == 'DEC-002'

    def test_list_decisions_filtered_by_meeting(self, auth_client, decision, meeting):
        res = auth_client.get(f'/api/meeting-decisions/?meeting={meeting.id}')
        assert res.status_code == 200
        data = res.json()
        ids = [d['id'] for d in (data if isinstance(data, list) else data.get('results', []))]
        assert decision.id in ids

    def test_update_decision_status(self, auth_client, decision):
        res = auth_client.patch(
            f'/api/meeting-decisions/{decision.id}/update-status/',
            {'status': 'completed', 'notes': 'تم التنفيذ'},
            format='json',
        )
        assert res.status_code == 200
        decision.refresh_from_db()
        assert decision.status == 'completed'
        assert decision.completion_date is not None
        assert decision.notes == 'تم التنفيذ'

    def test_decisions_dashboard(self, auth_client, decision):
        res = auth_client.get('/api/meeting-decisions/dashboard/')
        assert res.status_code == 200
        data = res.json()
        assert {'total', 'pending', 'in_progress', 'completed', 'overdue'} <= data.keys()

    def test_is_overdue_property(self, db, meeting, admin):
        overdue = MeetingDecision.objects.create(
            meeting=meeting,
            decision_number='DEC-OVR',
            title='قرار متأخر',
            status='pending',
            due_date=(timezone.now() - datetime.timedelta(days=5)).date(),
            assigned_to=admin,
        )
        assert overdue.is_overdue is True

    def test_serializer_overdue_flag(self, auth_client, db, meeting, admin):
        MeetingDecision.objects.create(
            meeting=meeting,
            decision_number='DEC-OVR2',
            title='قرار متأخر 2',
            status='pending',
            due_date=(timezone.now() - datetime.timedelta(days=3)).date(),
        )
        res = auth_client.get(f'/api/meeting-decisions/?meeting={meeting.id}')
        assert res.status_code == 200
        data = res.json()
        items = data if isinstance(data, list) else data.get('results', [])
        overdue_items = [d for d in items if d.get('decision_number') == 'DEC-OVR2']
        assert len(overdue_items) == 1
        assert overdue_items[0]['is_overdue'] is True
