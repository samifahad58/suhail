"""
Custom DRF throttle classes for CRMS.

These complement the default AnonRateThrottle / UserRateThrottle set in
settings.REST_FRAMEWORK['DEFAULT_THROTTLE_CLASSES'] with stricter,
endpoint-specific limits for auth endpoints.
"""

from rest_framework.throttling import AnonRateThrottle


class LoginRateThrottle(AnonRateThrottle):
    """5 login attempts per minute per IP."""

    scope = 'login'

    def get_cache_key(self, request, view):
        return self.cache_format % {
            'scope': self.scope,
            'ident': self.get_ident(request),
        }


class RegisterRateThrottle(AnonRateThrottle):
    """20 registration attempts per minute per IP."""

    scope = 'register'

    def get_cache_key(self, request, view):
        return self.cache_format % {
            'scope': self.scope,
            'ident': self.get_ident(request),
        }
