"""
T-106 — Admin API Tests (2 tests)
====================================
UserViewSet is protected by IsAdminUser.
- Admin (is_staff=True) can list users.
- Regular user (risk_owner role) is denied (403).
"""

import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory, UserFactory

LOGIN_URL = '/api/auth/token/'
USERS_URL = '/api/users/'


@pytest.mark.django_db
class TestAdminAPI:

    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    def test_admin_can_list_users(self, client):
        """Admin (is_staff=True) can access the user list (200)."""
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.get(USERS_URL)
        assert response.status_code == 200

    def test_non_admin_cannot_delete_user(self, client):
        """Regular risk_owner cannot delete a user — write ops require IsAdminUser (403)."""
        admin = AdminUserFactory()
        user = UserFactory(role='risk_owner')
        self._login(client, user)
        response = client.delete(f'{USERS_URL}{admin.id}/')
        assert response.status_code == 403
