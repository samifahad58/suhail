"""
T-201 — Pagination API Tests (6 tests)
=======================================
Verifies StandardResultsSetPagination on /api/risks/ (RiskRegisterViewSet).
"""

import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory, RiskRegisterFactory

LOGIN_URL = '/api/auth/token/'
RISKS_URL = '/api/risks/'


@pytest.mark.django_db
class TestPagination:

    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    def test_default_page_size_is_50(self, client):
        """Default PAGE_SIZE setting is 50."""
        from django.conf import settings
        assert settings.REST_FRAMEWORK.get('PAGE_SIZE') == 50

    def test_paginated_response_format(self, client):
        """Response envelope contains count, results, next, previous, total_pages, current_page."""
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.get(RISKS_URL)
        assert response.status_code == 200
        data = response.json()
        assert 'count' in data
        assert 'results' in data
        assert 'next' in data
        assert 'previous' in data
        assert 'total_pages' in data
        assert 'current_page' in data

    def test_custom_page_size(self, client):
        """?page_size=10 returns at most 10 items in results with correct count."""
        admin = AdminUserFactory()
        self._login(client, admin)
        for _ in range(15):
            RiskRegisterFactory()
        response = client.get(f'{RISKS_URL}?page_size=10')
        data = response.json()
        assert len(data['results']) == 10
        assert data['count'] == 15
        assert data['total_pages'] == 2

    def test_max_page_size_capped_at_200(self, client):
        """page_size=500 is silently capped at 200."""
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.get(f'{RISKS_URL}?page_size=500')
        assert response.status_code == 200
        data = response.json()
        assert data['page_size'] <= 200

    def test_page_navigation(self, client):
        """Navigating to page 2 returns the remaining items with correct metadata."""
        admin = AdminUserFactory()
        self._login(client, admin)
        for _ in range(15):
            RiskRegisterFactory()

        resp1 = client.get(f'{RISKS_URL}?page_size=10&page=1')
        d1 = resp1.json()
        assert d1['current_page'] == 1
        assert d1['next'] is not None

        resp2 = client.get(f'{RISKS_URL}?page_size=10&page=2')
        d2 = resp2.json()
        assert d2['current_page'] == 2
        assert len(d2['results']) == 5
        assert d2['previous'] is not None

    def test_empty_page_returns_404(self, client):
        """Requesting a page beyond the last page returns 404."""
        admin = AdminUserFactory()
        self._login(client, admin)
        response = client.get(f'{RISKS_URL}?page=999')
        assert response.status_code == 404
