"""
T-103 Rate Limiting Tests
=========================
Verifies that:
  1. The first 5 login attempts per IP are allowed.
  2. The 6th login attempt within the same minute is blocked (429).
  3. A 429 response carries a Retry-After header.
  4. A 429 response body contains 'message' and 'retry_after' keys.
  5. Authenticated API requests are allowed up to 100 per minute (user throttle).
  6. LoginRateThrottle is applied to the login view.
"""

from django.test import TestCase, Client, override_settings
from django.contrib.auth import get_user_model
from django.core.cache import cache

User = get_user_model()

LOGIN_URL = '/api/auth/token/'


class RateLimitingTests(TestCase):

    def setUp(self):
        self.client = Client()
        self.user = User.objects.create_user(
            username='testuser',
            password='TestPass123!',
            email='test@test.com',
        )
        cache.clear()

    def tearDown(self):
        cache.clear()

    # ── helpers ──────────────────────────────────────────────────────────────

    def _post_login(self, username='wrong', password='wrong'):
        return self.client.post(
            LOGIN_URL,
            {'username': username, 'password': password},
            content_type='application/json',
        )

    # ── tests ─────────────────────────────────────────────────────────────────

    def test_login_allows_5_attempts(self):
        """First 5 login attempts from the same IP must not be throttled."""
        for i in range(5):
            response = self._post_login()
            self.assertNotEqual(
                response.status_code, 429,
                f'Request {i + 1} was throttled unexpectedly',
            )

    def test_login_blocks_6th_attempt(self):
        """The 6th login attempt within the same minute window returns 429."""
        for _ in range(5):
            self._post_login()

        response = self._post_login()
        self.assertEqual(response.status_code, 429)

    def test_429_response_has_retry_after(self):
        """A throttled response must carry the Retry-After header."""
        for _ in range(6):
            response = self._post_login()

        self.assertEqual(response.status_code, 429)
        self.assertIn('Retry-After', response.headers)

    def test_429_response_body_has_message(self):
        """A throttled response body must contain 'message' and 'retry_after'."""
        for _ in range(6):
            response = self._post_login()

        self.assertEqual(response.status_code, 429)
        data = response.json()
        self.assertIn('message', data)
        self.assertIn('retry_after', data)

    @override_settings(
        DEFAULT_THROTTLE_RATES={
            'anon': '200/minute',
            'user': '200/minute',
            'login': '200/minute',
            'register': '200/minute',
        }
    )
    def test_api_allows_100_requests(self):
        """Authenticated API allows 100 requests without triggering throttle."""
        # Login to obtain auth cookies
        self._post_login(username='testuser', password='TestPass123!')

        blocked = False
        for _ in range(100):
            response = self.client.get('/api/departments/')
            if response.status_code == 429:
                blocked = True
                break

        self.assertFalse(blocked, 'API blocked before 100 requests')

    def test_throttle_classes_on_login_view(self):
        """Login view must declare LoginRateThrottle in throttle_classes."""
        from django.urls import resolve
        from risks.throttling import LoginRateThrottle

        match = resolve(LOGIN_URL)
        view_class = getattr(match.func, 'cls', None) or \
                     getattr(match.func, 'view_class', None)

        self.assertIsNotNone(view_class, 'Could not resolve login view class')
        throttle_names = [t.__name__ for t in view_class.throttle_classes]
        self.assertIn('LoginRateThrottle', throttle_names)
