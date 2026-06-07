"""
CookieJWTAuthentication
=======================
Reads the JWT access token from an HttpOnly cookie (access_token)
instead of the Authorization header.

This closes the XSS token-theft vector present in localStorage/sessionStorage
solutions because HttpOnly cookies are inaccessible to JavaScript.
"""

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


class CookieJWTAuthentication(JWTAuthentication):
    """
    Extends SimpleJWT's JWTAuthentication to read the token from
    request.COOKIES['access_token'] rather than the Authorization header.

    Falls back to the Authorization header so existing tools (e.g. Django
    Admin, DRF browsable API, Postman) continue to work during development.
    """

    def authenticate(self, request):
        # 1. Try cookie first
        raw_token = request.COOKIES.get('access_token')

        # 2. Fall back to Authorization header (dev tools / Postman)
        if raw_token is None:
            header = self.get_header(request)
            if header is not None:
                raw_token = self.get_raw_token(header)

        if raw_token is None:
            return None

        try:
            validated_token = self.get_validated_token(raw_token)
            user = self.get_user(validated_token)
            return user, validated_token
        except (InvalidToken, TokenError):
            return None
