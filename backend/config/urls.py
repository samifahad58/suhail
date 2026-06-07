from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from django.conf import settings
from django.conf.urls.static import static
from django.db import connection
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from risks.urls import router, urlpatterns as risks_urlpatterns
from risks.views import DashboardKPIs


def readiness_check(request):
    """Readiness probe with real DB round-trip.

    Separate from /health/ (handled by HealthCheckMiddleware), which is a
    fast liveness probe that bypasses Host validation for Railway. This
    endpoint runs SELECT 1 and returns 503 on failure so a load balancer
    can stop sending traffic to a degraded instance.
    """
    db_ok = False
    db_error = None
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
        db_ok = True
    except Exception as exc:
        db_error = str(exc)[:200]

    payload = {
        'status':  'ready' if db_ok else 'degraded',
        'db':      'ok' if db_ok else 'error',
        'version': getattr(settings, 'APP_VERSION', '2.0.0'),
    }
    if db_error:
        payload['db_error'] = db_error
    return JsonResponse(payload, status=200 if db_ok else 503)


urlpatterns = [
    path('admin/', admin.site.urls),
    path('ready/', readiness_check),

    # API endpoints - directly include risks URLs (includes JWT endpoints)
    path('', include('risks.urls')),

    # Dashboard endpoints
    path('dashboard/kpis/', DashboardKPIs.as_view(), name='dashboard-kpis'),

    # API Documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)