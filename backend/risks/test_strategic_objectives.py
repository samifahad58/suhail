"""
Tests for StrategicObjective API endpoints.
"""
import pytest
from django.core.cache import cache
from risks.factories import AdminUserFactory
from risks.models import StrategicObjective


@pytest.mark.django_db
class TestStrategicObjectives:
    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            '/api/auth/token/',
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    # ── CRUD ──────────────────────────────────────────────────────────────────

    def test_create_objective(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.post(
            '/api/strategic-objectives/',
            {'title': 'تعزيز الامتثال', 'priority': 'high', 'progress': 50},
            content_type='application/json',
        )
        assert response.status_code == 201
        data = response.json()
        assert data['title'] == 'تعزيز الامتثال'
        assert data['priority'] == 'high'
        assert data['progress'] == 50
        assert data['created_by'] == admin.id

    def test_list_objectives(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        StrategicObjective.objects.create(title='Obj 1', created_by=admin)
        StrategicObjective.objects.create(title='Obj 2', created_by=admin)
        response = client.get('/api/strategic-objectives/')
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 2

    def test_retrieve_objective(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(
            title='Test Obj', description='Some description', created_by=admin
        )
        response = client.get(f'/api/strategic-objectives/{obj.id}/')
        assert response.status_code == 200
        data = response.json()
        assert data['title'] == 'Test Obj'
        assert data['description'] == 'Some description'

    def test_update_objective(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(title='Old Title', created_by=admin)
        response = client.patch(
            f'/api/strategic-objectives/{obj.id}/',
            {'title': 'New Title', 'status': 'at_risk'},
            content_type='application/json',
        )
        assert response.status_code == 200
        data = response.json()
        assert data['title'] == 'New Title'
        assert data['status'] == 'at_risk'

    def test_delete_objective(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(title='Delete Me', created_by=admin)
        response = client.delete(f'/api/strategic-objectives/{obj.id}/')
        assert response.status_code == 204
        assert not StrategicObjective.objects.filter(id=obj.id).exists()

    # ── update-progress action ────────────────────────────────────────────────

    def test_update_progress(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(title='Test', progress=30, created_by=admin)
        response = client.patch(
            f'/api/strategic-objectives/{obj.id}/update-progress/',
            {'progress': 75, 'status': 'on_track'},
            content_type='application/json',
        )
        assert response.status_code == 200
        data = response.json()
        assert data['progress'] == 75
        assert data['status'] == 'on_track'

    def test_update_progress_clamps_max(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(title='Test', progress=50, created_by=admin)
        response = client.patch(
            f'/api/strategic-objectives/{obj.id}/update-progress/',
            {'progress': 999},
            content_type='application/json',
        )
        assert response.status_code == 200
        assert response.json()['progress'] == 100

    def test_update_progress_clamps_min(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(title='Test', progress=50, created_by=admin)
        response = client.patch(
            f'/api/strategic-objectives/{obj.id}/update-progress/',
            {'progress': -20},
            content_type='application/json',
        )
        assert response.status_code == 200
        assert response.json()['progress'] == 0

    # ── Auth guard ────────────────────────────────────────────────────────────

    def test_unauthenticated_rejected(self, client):
        response = client.get('/api/strategic-objectives/')
        assert response.status_code in (401, 403)

    # ── Validation ────────────────────────────────────────────────────────────

    def test_create_requires_title(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.post(
            '/api/strategic-objectives/',
            {'priority': 'high'},
            content_type='application/json',
        )
        assert response.status_code == 400

    def test_serializer_computed_fields(self, client):
        admin = AdminUserFactory()
        self._login(client, admin)
        obj = StrategicObjective.objects.create(
            title='Compliance', status='on_track', priority='high',
            progress=80, created_by=admin
        )
        response = client.get(f'/api/strategic-objectives/{obj.id}/')
        assert response.status_code == 200
        data = response.json()
        assert 'status_display' in data
        assert 'priority_display' in data
        assert 'related_risks_count' in data
