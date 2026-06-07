"""
T-105 Security Headers Tests
=============================
Verifies that every API response carries the required security headers:
  1.  Content-Security-Policy or Content-Security-Policy-Report-Only present
  2.  CSP contains default-src directive
  3.  CSP contains script-src directive
  4.  X-Frame-Options = DENY
  5.  X-Content-Type-Options = nosniff
  6.  Referrer-Policy is present
  7.  Permissions-Policy blocks camera, microphone, geolocation
  8.  script-src does NOT contain unsafe-eval
  9.  frame-ancestors = 'none'
"""

from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from django.core.cache import cache

User = get_user_model()

_API_ENDPOINT = '/api/departments/'


class SecurityHeadersTests(TestCase):

    def setUp(self):
        self.client = Client()
        User.objects.create_user(
            username='testuser',
            password='TestPass123!',
            email='test@test.com',
        )
        cache.clear()
        # Authenticate so downstream middleware runs normally
        self.client.post(
            '/api/auth/token/',
            {'username': 'testuser', 'password': 'TestPass123!'},
            content_type='application/json',
        )

    def tearDown(self):
        cache.clear()

    # ── helpers ──────────────────────────────────────────────────────────────

    def _get(self):
        return self.client.get(_API_ENDPOINT)

    def _csp_value(self, response):
        """Return the CSP header value (enforced or report-only)."""
        return (
            response.headers.get('Content-Security-Policy') or
            response.headers.get('Content-Security-Policy-Report-Only', '')
        )

    # ── tests ─────────────────────────────────────────────────────────────────

    def test_csp_header_present(self):
        """Response must carry Content-Security-Policy or …-Report-Only header."""
        response = self._get()
        has_csp = (
            'Content-Security-Policy' in response.headers or
            'Content-Security-Policy-Report-Only' in response.headers
        )
        self.assertTrue(has_csp, 'CSP header is missing from response')

    def test_csp_has_default_src(self):
        """CSP must contain a default-src directive."""
        response = self._get()
        self.assertIn('default-src', self._csp_value(response))

    def test_csp_has_script_src(self):
        """CSP must contain a script-src directive."""
        response = self._get()
        self.assertIn('script-src', self._csp_value(response))

    def test_x_frame_options(self):
        """X-Frame-Options must be DENY."""
        response = self._get()
        self.assertEqual(
            response.headers.get('X-Frame-Options'), 'DENY',
            'X-Frame-Options must be DENY',
        )

    def test_x_content_type_options(self):
        """X-Content-Type-Options must be nosniff."""
        response = self._get()
        self.assertEqual(
            response.headers.get('X-Content-Type-Options'), 'nosniff',
            'X-Content-Type-Options must be nosniff',
        )

    def test_referrer_policy(self):
        """Referrer-Policy header must be present."""
        response = self._get()
        self.assertIsNotNone(
            response.headers.get('Referrer-Policy'),
            'Referrer-Policy header is missing',
        )

    def test_permissions_policy(self):
        """Permissions-Policy must block camera, microphone, and geolocation."""
        response = self._get()
        pp = response.headers.get('Permissions-Policy', '')
        self.assertIn('camera=()', pp)
        self.assertIn('microphone=()', pp)
        self.assertIn('geolocation=()', pp)

    def test_csp_blocks_unsafe_eval(self):
        """script-src must NOT contain 'unsafe-eval'."""
        response = self._get()
        csp = self._csp_value(response)
        for directive in csp.split(';'):
            if 'script-src' in directive:
                self.assertNotIn(
                    "'unsafe-eval'", directive,
                    "script-src must not contain 'unsafe-eval'",
                )
                break

    def test_frame_ancestors_none(self):
        """CSP must include frame-ancestors 'none' to block iframe embedding."""
        response = self._get()
        self.assertIn(
            "frame-ancestors 'none'",
            self._csp_value(response),
            "CSP must include frame-ancestors 'none'",
        )
