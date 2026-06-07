"""
Authentication views — Login, Logout, Refresh, CSRF, CurrentUser, TokenVerify.
Cookie-based JWT auth (HttpOnly).
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status
from rest_framework_simplejwt.views import TokenObtainPairView
from drf_spectacular.utils import extend_schema, OpenApiTypes
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from django.contrib.auth import authenticate
from django.conf import settings
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.utils.decorators import method_decorator

from ..throttling import LoginRateThrottle


def _set_auth_cookies(response, refresh):
    """
    Helper: writes access_token and refresh_token as HttpOnly cookies.
    secure=False in development (localhost HTTP), True in production.
    """
    secure   = getattr(settings, 'JWT_COOKIE_SECURE', not settings.DEBUG)
    samesite = getattr(settings, 'JWT_COOKIE_SAMESITE', 'Lax')

    response.set_cookie(
        key      = 'access_token',
        value    = str(refresh.access_token),
        max_age  = getattr(settings, 'JWT_ACCESS_COOKIE_MAX_AGE', 3600),
        httponly = True,
        secure   = secure,
        samesite = samesite,
        path     = '/',
    )
    response.set_cookie(
        key      = 'refresh_token',
        value    = str(refresh),
        max_age  = getattr(settings, 'JWT_REFRESH_COOKIE_MAX_AGE', 604800),
        httponly = True,
        secure   = secure,
        samesite = samesite,
        path     = '/api/auth/',
    )


def _delete_auth_cookies(response):
    """Helper: clears both auth cookies from the browser."""
    response.delete_cookie('access_token', path='/')
    response.delete_cookie('refresh_token', path='/api/auth/')


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Login view — accepts username + password.
    Sets access_token and refresh_token as HttpOnly cookies.
    Returns only user profile data in the response body (NO tokens).
    """
    permission_classes = [AllowAny]
    throttle_classes   = [LoginRateThrottle]

    def post(self, request, *args, **kwargs):
        username = request.data.get("username", "").strip()
        password = request.data.get("password", "")

        if not username or not password:
            return Response(
                {'error': 'Username and password are required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            from ..models import CRMSUser
            user_obj = CRMSUser.objects.get(username=username)
        except CRMSUser.DoesNotExist:
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user_obj.is_active:
            return Response(
                {'error': 'Account is disabled'},
                status=status.HTTP_403_FORBIDDEN,
            )

        authenticated_user = authenticate(
            request, username=user_obj.email, password=password
        )
        if authenticated_user is None:
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(authenticated_user)

        roles = list(authenticated_user.groups.values_list('name', flat=True))
        user_role = getattr(authenticated_user, 'role', None)
        if user_role and user_role not in roles:
            roles.append(user_role)

        user_data = {
            'id':           authenticated_user.id,
            'username':     authenticated_user.username,
            'email':        authenticated_user.email,
            'full_name':    getattr(authenticated_user, 'full_name', '') or authenticated_user.username,
            'role':         user_role,
            'roles':        roles,
            'is_staff':     authenticated_user.is_staff,
            'is_superuser': authenticated_user.is_superuser,
            'is_admin':     authenticated_user.is_superuser or user_role == 'admin',
        }

        response = Response({'user': user_data}, status=status.HTTP_200_OK)
        _set_auth_cookies(response, refresh)
        get_token(request)
        return response


@extend_schema(request=None, responses={200: OpenApiTypes.OBJECT, 401: OpenApiTypes.OBJECT})
class CookieTokenRefreshView(APIView):
    """
    Refresh access token — reads refresh_token from cookie, issues new pair,
    overwrites cookies. Implements Refresh Token Rotation server-side.
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get('refresh_token')
        if not refresh_token:
            return Response(
                {'error': 'No refresh token cookie found'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh = RefreshToken(refresh_token)
            refresh.set_jti()
            refresh.set_exp()

            response = Response({'detail': 'Token refreshed'}, status=status.HTTP_200_OK)
            _set_auth_cookies(response, refresh)
            return response

        except (TokenError, InvalidToken) as exc:
            response = Response(
                {'error': 'Invalid or expired refresh token', 'detail': str(exc)},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _delete_auth_cookies(response)
            return response


@extend_schema(request=None, responses={200: OpenApiTypes.OBJECT})
class LogoutView(APIView):
    """
    Logout — clears both auth cookies. No token in body needed.
    Works regardless of authentication state (idempotent).
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        response = Response({'detail': 'Logged out successfully'}, status=status.HTTP_200_OK)
        _delete_auth_cookies(response)
        return response


@extend_schema(responses={200: OpenApiTypes.OBJECT})
@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfTokenView(APIView):
    """
    GET /api/auth/csrf/
    Forces Django to set the csrftoken cookie so the frontend can read it.
    """
    permission_classes = [AllowAny]

    def get(self, request, *args, **kwargs):
        return Response({'detail': 'CSRF cookie set'}, status=status.HTTP_200_OK)


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        roles = list(user.groups.values_list('name', flat=True))
        user_role = getattr(user, 'role', None)
        if user_role and user_role not in roles:
            roles.append(user_role)
        is_admin = user.is_superuser or getattr(user, 'role', None) == 'admin'

        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'full_name': getattr(user, 'full_name', '') or user.username,
            'role': user_role,
            'roles': roles,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'is_admin': is_admin,
        })


class TokenVerifyView(APIView):
    permission_classes = []

    def post(self, request):
        token = request.data.get('token', None)
        if not token:
            return Response({'error': 'Token is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            from rest_framework_simplejwt.authentication import JWTAuthentication
            from rest_framework_simplejwt.tokens import AccessToken

            jwt_auth = JWTAuthentication()
            validated_token = jwt_auth.get_validated_token(token)

            if validated_token:
                return Response({'valid': True}, status=status.HTTP_200_OK)
            else:
                return Response({'error': 'Invalid token'}, status=status.HTTP_401_UNAUTHORIZED)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
