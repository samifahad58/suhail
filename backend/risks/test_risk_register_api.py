"""
T-106 — Risk Register API Tests (5 tests)
==========================================
CRUD and filter operations on /api/risks/ (RiskRegisterViewSet).
Permissions: CanReadRisk (GET) / CanWriteRisk (POST/PATCH/DELETE) — admin passes both.
"""

import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory, RiskRegisterFactory

LOGIN_URL = '/api/auth/token/'
RISKS_URL = '/api/risks/'


@pytest.mark.django_db
class TestRiskRegisterAPI:

    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    def test_list_risks_authenticated(self, client):
        """Authenticated admin can list all risks (200)."""
        user = AdminUserFactory()
        self._login(client, user)
        response = client.get(RISKS_URL)
        assert response.status_code == 200

    def test_create_risk(self, client):
        """Admin can create a new risk — returns 201."""
        user = AdminUserFactory()
        self._login(client, user)
        response = client.post(
            RISKS_URL,
            {'risk_title': 'New Test Risk from pytest'},
            content_type='application/json',
        )
        assert response.status_code == 201
        assert response.json()['risk_title'] == 'New Test Risk from pytest'

    def test_update_risk(self, client):
        """Admin can patch an existing risk — returns 200."""
        user = AdminUserFactory()
        self._login(client, user)
        risk = RiskRegisterFactory()
        response = client.patch(
            f'{RISKS_URL}{risk.id}/',
            {'risk_title': 'Updated Title'},
            content_type='application/json',
        )
        assert response.status_code == 200
        assert response.json()['risk_title'] == 'Updated Title'

    def test_delete_risk(self, client):
        """Admin can delete a risk with no treatment plans — returns 204."""
        user = AdminUserFactory()
        self._login(client, user)
        risk = RiskRegisterFactory()
        response = client.delete(f'{RISKS_URL}{risk.id}/')
        # 204 No Content (or 409 if FK blocks — should not happen for a fresh factory risk)
        assert response.status_code == 204

    def test_filter_risks_by_level(self, client):
        """Filter endpoint accepts risk_level query parameter — returns 200."""
        user = AdminUserFactory()
        self._login(client, user)
        response = client.get(f'{RISKS_URL}?risk_level=High')
        assert response.status_code == 200
