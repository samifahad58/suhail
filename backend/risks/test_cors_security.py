"""
T-102 Security Tests — ALLOWED_HOSTS & CORS Hardening
======================================================
Verifies that:
  1. Requests from an allowed origin receive the correct CORS header
  2. Requests from a disallowed origin receive no CORS header
  3. Access-Control-Allow-Credentials is present for allowed origins
  4. Requests with an unknown Host header are rejected (400)
  5. CSRF_TRUSTED_ORIGINS contains the expected dev origin
  6. ALLOWED_HOSTS contains no wildcard '*'
  7. CORS_ALLOW_ALL_ORIGINS is not enabled
"""

from django.test import TestCase, Client, override_settings
from django.conf import settings


class CORSSecurityTests(TestCase):

    def test_request_from_allowed_origin_returns_cors_header(self):
        """Preflight from an allowed origin → Access-Control-Allow-Origin set."""
        response = self.client.options(
            '/api/risks/',
            HTTP_ORIGIN='http://localhost:5173',
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='GET',
        )
        self.assertIn(response.status_code, [200, 204])
        self.assertEqual(
            response.get('Access-Control-Allow-Origin'),
            'http://localhost:5173',
        )

    def test_request_from_disallowed_origin_has_no_cors_header(self):
        """Preflight from an unknown origin → no ACAO header (CORS blocked)."""
        response = self.client.options(
            '/api/risks/',
            HTTP_ORIGIN='http://evil-site.com',
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='GET',
        )
        self.assertIsNone(
            response.get('Access-Control-Allow-Origin'),
            'CORS header must not be set for disallowed origins',
        )

    def test_credentials_header_present_for_allowed_origin(self):
        """Access-Control-Allow-Credentials must be 'true' for allowed origins."""
        response = self.client.options(
            '/api/risks/',
            HTTP_ORIGIN='http://localhost:5173',
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='GET',
        )
        self.assertEqual(
            response.get('Access-Control-Allow-Credentials'),
            'true',
        )

    @override_settings(ALLOWED_HOSTS=['localhost'])
    def test_disallowed_host_returns_400(self):
        """Request with an unknown Host header → 400 Bad Request."""
        response = self.client.get('/api/risks/', HTTP_HOST='evil-site.com')
        self.assertEqual(response.status_code, 400)

    def test_csrf_trusted_origins_contains_localhost(self):
        """CSRF_TRUSTED_ORIGINS must include the local dev frontend."""
        self.assertIn('http://localhost:5173', settings.CSRF_TRUSTED_ORIGINS)

    def test_no_wildcard_in_allowed_hosts(self):
        """ALLOWED_HOSTS must never contain '*' (open to all hosts)."""
        self.assertNotIn('*', settings.ALLOWED_HOSTS,
                         "ALLOWED_HOSTS must not contain '*'")

    def test_cors_allow_all_origins_is_disabled(self):
        """CORS_ALLOW_ALL_ORIGINS must be absent or False."""
        self.assertFalse(
            getattr(settings, 'CORS_ALLOW_ALL_ORIGINS', False),
            'CORS_ALLOW_ALL_ORIGINS must not be enabled',
        )
