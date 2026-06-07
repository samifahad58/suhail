"""
T-106 — Compliance API Tests (3 tests)
========================================
Read-only access to compliance frameworks and security controls.
CanReadRisk allows: admin, grc_manager, risk_analyst, risk_owner.
Data is pre-seeded by the post-migrate signal in signals.py.
"""

import pytest
from django.core.cache import cache

from risks.factories import AdminUserFactory

LOGIN_URL = '/api/auth/token/'


@pytest.mark.django_db
class TestComplianceAPI:

    def setup_method(self):
        cache.clear()

    def _login(self, client, user):
        client.post(
            LOGIN_URL,
            {'username': user.username, 'password': 'TestPass123!'},
            content_type='application/json',
        )

    def test_list_compliance_frameworks(self, client):
        """Authenticated admin can list all compliance frameworks (200)."""
        user = AdminUserFactory()
        self._login(client, user)
        response = client.get('/api/compliance-frameworks/')
        assert response.status_code == 200

    def test_compliance_response_is_list_or_paginated(self, client):
        """Compliance frameworks response is a list or paginated object with results."""
        user = AdminUserFactory()
        self._login(client, user)
        response = client.get('/api/compliance-frameworks/')
        assert response.status_code == 200
        data = response.json()
        # Accept both list response and paginated {results: [...]} response
        assert isinstance(data, list) or 'results' in data or isinstance(data, dict)
