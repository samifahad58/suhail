"""
T-106 — Authentication Tests (5 tests)
========================================
Tests for login, logout, and endpoint protection.
"""

import pytest
from django.core.cache import cache

from risks.factories import UserFactory

LOGIN_URL = '/api/auth/token/'
LOGOUT_URL = '/api/auth/logout/'


@pytest.mark.django_db
class TestAuthentication:

    def setup_method(self):
        cache.clear()

    def test_login_success(self, client):
        """Login with correct credentials returns 200 and sets cookies."""
        user = UserFactory()
        response = client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )
        assert response.status_code == 200
        assert 'access_token' in response.cookies

    def test_login_wrong_password(self, client):
        """Login with wrong password returns 401."""
        user = UserFactory()
        response = client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'WrongPassword!'},
            content_type='application/json',
        )
        assert response.status_code == 401

    def test_login_inactive_user(self, client):
        """Login with a disabled account is rejected (403)."""
        user = UserFactory(is_active=False)
        response = client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )
        # View returns 403 for inactive accounts
        assert response.status_code == 403

    def test_logout_clears_cookies(self, client):
        """Logout responds with 200 and clears auth cookies."""
        user = UserFactory()
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )
        response = client.post(LOGOUT_URL)
        assert response.status_code == 200
        # Cookie max-age should be 0 (deleted) or the cookie should be absent
        access_cookie = response.cookies.get('access_token')
        if access_cookie:
            assert access_cookie.get('max-age') == 0 or access_cookie.value == ''

    def test_protected_endpoint_without_auth(self, client):
        """Unauthenticated request to a protected endpoint returns 401."""
        response = client.get('/api/risks/')
        assert response.status_code == 401
