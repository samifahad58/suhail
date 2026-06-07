"""
Custom middleware for CRMS backend.

HealthCheckMiddleware:
  Intercepts requests from Railway's health-check probe before any other
  middleware (including Host-header validation) and returns a plain 200 OK.
  This avoids adding healthcheck.railway.app to ALLOWED_HOSTS.

SecurityHeadersMiddleware:
  Adds security-related response headers not covered by Django's built-in
  SecurityMiddleware or django-csp:
  - Permissions-Policy  — restricts access to browser APIs
  - X-Permitted-Cross-Domain-Policies — prevents Flash/PDF cross-domain reads
"""

from django.http import HttpResponse


class HealthCheckMiddleware:
    """
    Return 200 OK for Railway health-check probes.
    Responds to /health/ path OR healthcheck.railway.app host.
    Must be the *first* MIDDLEWARE entry — runs before Host validation.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == '/health/' or request.META.get('HTTP_HOST', '').startswith('healthcheck.'):
            return HttpResponse('{"status":"ok"}', content_type='application/json')
        return self.get_response(request)


class SecurityHeadersMiddleware:
    """Adds Permissions-Policy and X-Permitted-Cross-Domain-Policies to every response."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        # Restrict browser feature APIs not used by this application
        response['Permissions-Policy'] = (
            'camera=(), '
            'microphone=(), '
            'geolocation=(), '
            'payment=()'
        )

        # Prevent Flash/Silverlight/PDF readers from making cross-domain requests
        response['X-Permitted-Cross-Domain-Policies'] = 'none'

        return response
