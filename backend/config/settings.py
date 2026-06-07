from django.db.backends.base.base import BaseDatabaseWrapper
BaseDatabaseWrapper.check_database_version_supported = lambda self: None

"""
Django settings for config project.
"""

import os
import dj_database_url
from pathlib import Path
from datetime import timedelta
from decouple import config, Csv

BASE_DIR = Path(__file__).resolve().parent.parent

# ── Security ──────────────────────────────────────────────────────────────────
# In production set SECRET_KEY as an environment variable on Railway
SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'django-insecure--limig+%q^bhg6)p)9=2ic++vj^$3n2e#)!6x1cm7!_mvz@1('
)

# Railway sets DEBUG=False; locally defaults to True for dev cookies (Secure=False on HTTP)
DEBUG = config('DEBUG', default=True, cast=bool)

# Never use '*' — enumerate hosts explicitly via the ALLOWED_HOSTS env variable.
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1,.railway.app', cast=Csv())

# ── Observability (Sentry) ───────────────────────────────────────────────────
# Initialized early so it captures errors raised during app startup.
# Only active when SENTRY_DSN is set — safe no-op in local dev.
SENTRY_DSN = os.environ.get('SENTRY_DSN', '')
if SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.django import DjangoIntegration
    from sentry_sdk.integrations.celery import CeleryIntegration
    from sentry_sdk.integrations.logging import LoggingIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[
            DjangoIntegration(),
            CeleryIntegration(),
            LoggingIntegration(level=None, event_level=None),  # breadcrumbs only
        ],
        traces_sample_rate=float(os.environ.get('SENTRY_TRACES_SAMPLE_RATE', '0.2')),
        profiles_sample_rate=float(os.environ.get('SENTRY_PROFILES_SAMPLE_RATE', '0.1')),
        environment=os.environ.get('DJANGO_ENV', 'production'),
        release=os.environ.get('APP_VERSION', 'suhail@2.0.0'),
        send_default_pii=False,  # do not ship user PII to Sentry
    )

# ── Installed Apps ────────────────────────────────────────────────────────────
INSTALLED_APPS = [
    'corsheaders',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django_extensions',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'drf_spectacular',
    'risks',
]

# ── Middleware ────────────────────────────────────────────────────────────────
MIDDLEWARE = [
    'risks.middleware.HealthCheckMiddleware',    # ← أول واحد — قبل Host validation
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'risks.middleware.SecurityHeadersMiddleware',   # ← Permissions-Policy + X-Permitted-Cross-Domain-Policies
    'csp.middleware.CSPMiddleware',                 # ← Content-Security-Policy (T-105)
    'whitenoise.middleware.WhiteNoiseMiddleware',   # ← Static files on Railway
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'risks.signals.AuditMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

AUTH_USER_MODEL = 'risks.CRMSUser'

# ── Database ──────────────────────────────────────────────────────────────────
# Railway automatically injects DATABASE_URL when you add a MySQL plugin.
# Locally it falls back to your local MySQL settings.

_DATABASE_URL = os.environ.get('DATABASE_URL', '')

if os.environ.get('CI') == 'true' and _DATABASE_URL:
    # GitHub Actions CI with Postgres service container
    DATABASES = {
        'default': dj_database_url.parse(
            _DATABASE_URL,
            conn_max_age=0,
            ssl_require=False,
        )
    }
elif os.environ.get('CI') == 'true':
    # GitHub Actions CI fallback: SQLite in-memory
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': ':memory:',
        }
    }
elif _DATABASE_URL:
    # Production / Railway: parse the DATABASE_URL env var
    DATABASES = {
        'default': dj_database_url.parse(
            _DATABASE_URL,
            conn_max_age=600,
            ssl_require=False,
        )
    }
else:
    # Local development: use local MySQL
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.mysql',
            'NAME': os.environ.get('DB_NAME', 'crms_db'),
            'USER': os.environ.get('DB_USER', 'root'),
            'PASSWORD': os.environ.get('DB_PASSWORD', ''),
            'HOST': os.environ.get('DB_HOST', '127.0.0.1'),
            'PORT': os.environ.get('DB_PORT', '3306'),
            'OPTIONS': {
                'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
            },
        }
    }

# ── Password Validation ───────────────────────────────────────────────────────
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# ── Internationalisation ──────────────────────────────────────────────────────
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# ── Cache ─────────────────────────────────────────────────────────────────────
# Uses Redis when REDIS_URL is set; falls back to in-memory cache for local dev
_REDIS_URL = os.environ.get('REDIS_URL', '')

if _REDIS_URL:
    CACHES = {
        'default': {
            'BACKEND': 'django_redis.cache.RedisCache',
            'LOCATION': _REDIS_URL,
            'OPTIONS': {
                'CLIENT_CLASS': 'django_redis.client.DefaultClient',
            },
        }
    }
else:
    CACHES = {
        'default': {
            'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
            'LOCATION': 'crms-cache',
        }
    }

# Executive Report cache timeout in seconds (default: 15 minutes)
EXECUTIVE_REPORT_CACHE_TIMEOUT = int(os.environ.get('EXECUTIVE_REPORT_CACHE_TIMEOUT', 900))

# ── REST Framework ────────────────────────────────────────────────────────────
REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'DEFAULT_PAGINATION_CLASS': 'risks.pagination.StandardResultsSetPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    # ── Rate Limiting (T-103) ─────────────────────────────────────────────────
    # Rates are env-configurable so dev/E2E can raise them without patching
    # code. The dashboard fans out ~15 parallel fetches on mount, which can
    # exhaust a 100/min bucket in a few pages of navigation — prod keeps the
    # strict limit, local DEBUG runs get a generous default.
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon':     os.environ.get('THROTTLE_ANON',     '1000/minute' if DEBUG else '100/minute'),
        'user':     os.environ.get('THROTTLE_USER',     '1000/minute' if DEBUG else '100/minute'),
        'login':    os.environ.get('THROTTLE_LOGIN',    '5/minute'),
        'register': os.environ.get('THROTTLE_REGISTER', '20/minute'),
    },
    'EXCEPTION_HANDLER': 'risks.exception_handlers.custom_exception_handler',
    'DEFAULT_SCHEMA_CLASS': 'risks.schema_utils.TaggedAutoSchema',
    'DEFAULT_VERSIONING_CLASS': 'rest_framework.versioning.NamespaceVersioning',
    'ALLOWED_VERSIONS': ['v1'],
    'DEFAULT_VERSION': 'v1',
}

# ── Static Files (WhiteNoise) ─────────────────────────────────────────────────
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Django 4.2 introduced STORAGES; STATICFILES_STORAGE / DEFAULT_FILE_STORAGE
# were deprecated and are removed in Django 5.1+. Using STORAGES now keeps the
# config forward-compatible while still working on 4.2.
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

# ── Media Files (User Uploads) ────────────────────────────────────────────────
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# ── File Upload Limits & Validation ──────────────────────────────────────────
FILE_UPLOAD_MAX_MEMORY_SIZE = 20 * 1024 * 1024   # 20 MB
DATA_UPLOAD_MAX_MEMORY_SIZE = 20 * 1024 * 1024   # 20 MB

MAX_EVIDENCE_FILE_SIZE = 20 * 1024 * 1024         # 20 MB
ALLOWED_EVIDENCE_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'xls', 'png', 'jpg', 'jpeg']
ALLOWED_EVIDENCE_MIME_TYPES = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'image/png',
    'image/jpeg',
]

# ── CORS ──────────────────────────────────────────────────────────────────────
# CORS_ALLOW_ALL_ORIGINS must never be True — incompatible with CORS_ALLOW_CREDENTIALS
# and allows any origin to send credentialed requests.
CORS_ALLOWED_ORIGINS = config(
    'CORS_ALLOWED_ORIGINS',
    default='http://localhost:5173,http://127.0.0.1:5173',
    cast=Csv(),
)

# Required for cookie-based auth: browser must send cookies cross-origin
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

# ── CSRF & Session Cookie Settings ────────────────────────────────────────────
# HttpOnly=False so frontend JavaScript can read the csrftoken cookie
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_NAME = 'csrftoken'
CSRF_TRUSTED_ORIGINS = config(
    'CSRF_TRUSTED_ORIGINS',
    default='http://localhost:5173,http://127.0.0.1:5173',
    cast=Csv(),
)

SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'

# ── JWT Cookie Settings ───────────────────────────────────────────────────────
# SameSite=None + Secure=True required for cross-origin cookies (Vercel → Railway)
# SameSite=Lax + Secure=False for local development (HTTP localhost)
if DEBUG:
    JWT_COOKIE_SAMESITE = 'Lax'
    JWT_COOKIE_SECURE   = False
else:
    JWT_COOKIE_SAMESITE = 'None'   # مطلوب للـ cross-origin (Vercel frontend)
    JWT_COOKIE_SECURE   = True     # مطلوب مع SameSite=None (HTTPS فقط)
JWT_ACCESS_COOKIE_NAME  = 'access_token'
JWT_REFRESH_COOKIE_NAME = 'refresh_token'
JWT_ACCESS_COOKIE_MAX_AGE  = 60 * 60        # 1 hour (seconds)
JWT_REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60  # 7 days (seconds)

# ── JWT ───────────────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
}

# ── REST Framework — Cookie-based JWT Auth ────────────────────────────────────
REST_FRAMEWORK['DEFAULT_AUTHENTICATION_CLASSES'] = [
    'risks.authentication.CookieJWTAuthentication',
]

# ── API Documentation (drf-spectacular) ──────────────────────────────────────
SPECTACULAR_SETTINGS = {
    'TITLE': 'Suhail GRC API',
    'DESCRIPTION': (
        'Suhail — Integrated GRC Platform API\n\n'
        'منصة سهيل للحوكمة وإدارة المخاطر والامتثال'
    ),
    'VERSION': '2.0.0',
    'SERVE_INCLUDE_SCHEMA': False,

    # Tags
    'TAGS': [
        {'name': 'Authentication', 'description': 'تسجيل الدخول والخروج وإدارة التوكنات'},
        {'name': 'Users', 'description': 'إدارة المستخدمين والصلاحيات'},
        {'name': 'Risks', 'description': 'سجل المخاطر وتقييمها ومعالجتها'},
        {'name': 'Treatment Plans', 'description': 'خطط معالجة المخاطر'},
        {'name': 'Compliance', 'description': 'أطر الامتثال والضوابط الأمنية'},
        {'name': 'Audit', 'description': 'التدقيق الداخلي — خطط وملاحظات وأدلة'},
        {'name': 'Governance', 'description': 'السياسات والموافقات والإصدارات والإقرارات'},
        {'name': 'Committees', 'description': 'لجان التوجيه والاجتماعات والقرارات'},
        {'name': 'Dashboard', 'description': 'لوحة التحكم والإحصائيات'},
        {'name': 'Reports', 'description': 'التقارير التنفيذية وتحليل الاتجاهات'},
        {'name': 'KRI', 'description': 'مؤشرات المخاطر الرئيسية'},
        {'name': 'Search', 'description': 'البحث الشامل'},
    ],

    # Swagger UI settings
    'SWAGGER_UI_SETTINGS': {
        'deepLinking': True,
        'persistAuthorization': True,
        'displayOperationId': False,
        'filter': True,
        'docExpansion': 'none',
        'defaultModelsExpandDepth': 1,
    },

    # Security — cookie-based JWT auth
    'SECURITY': [{'cookieAuth': []}],
    'APPEND_COMPONENTS': {
        'securitySchemes': {
            'cookieAuth': {
                'type': 'apiKey',
                'in': 'cookie',
                'name': 'access_token',
            },
        },
    },

    # Schema generation
    'SCHEMA_PATH_PREFIX': '/api/',
    'COMPONENT_SPLIT_REQUEST': True,
    'SORT_OPERATIONS': True,
}

# ── Celery ───────────────────────────────────────────────────────────────────
CELERY_BROKER_URL = config('REDIS_URL', default='redis://localhost:6379/0')
CELERY_RESULT_BACKEND = config('REDIS_URL', default='redis://localhost:6379/0')
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = 'Asia/Riyadh'
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_TIME_LIMIT = 30 * 60  # 30 minutes hard limit

try:
    from celery.schedules import crontab
    CELERY_BEAT_SCHEDULE = {
        'check-overdue-notifications': {
            'task': 'risks.tasks.check_overdue_notifications',
            'schedule': crontab(minute=0),  # every hour
        },
        'take-weekly-risk-snapshot': {
            'task': 'risks.tasks.take_risk_snapshot',
            'schedule': crontab(hour=0, minute=0, day_of_week='sunday'),
        },
        'check-overdue-vendor-findings': {
            'task': 'risks.tasks.check_overdue_vendor_findings',
            'schedule': crontab(hour=7, minute=0),  # daily at 07:00 Riyadh
        },
    }
except ImportError:
    pass  # Celery not installed — beat schedule skipped

# ── Security Headers (T-105) ──────────────────────────────────────────────────
# These are enforced by Django's built-in SecurityMiddleware + XFrameOptionsMiddleware.
X_FRAME_OPTIONS             = 'DENY'                          # X-Frame-Options
SECURE_CONTENT_TYPE_NOSNIFF = True                            # X-Content-Type-Options: nosniff
SECURE_REFERRER_POLICY      = 'strict-origin-when-cross-origin'  # Referrer-Policy

# ── Content Security Policy (T-105) ──────────────────────────────────────────
# django-csp 4.0: directives live under CONTENT_SECURITY_POLICY['DIRECTIVES'].
# Source list derived from frontend/index.html CSP meta tag.
# 'unsafe-eval' intentionally EXCLUDED — needed only by Vite HMR in dev;
# production builds don't use eval(). Report-only mode in dev means Vite
# violations are reported to the console but not blocked.
_CSP_DIRECTIVES = {
    'DIRECTIVES': {
        'default-src':  ["'self'"],
        'script-src':   ["'self'", "'unsafe-inline'", "blob:"],
        'style-src':    ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        'img-src':      ["'self'", "data:", "https:", "blob:"],
        'font-src':     ["'self'", "https://fonts.gstatic.com"],
        'connect-src':  [
            "'self'", "https:",
            "http://127.0.0.1:8000", "http://localhost:8000",
            "ws://localhost:5173", "ws://127.0.0.1:8000",
            "blob:", "wss://localhost:5173", "wss://127.0.0.1:8000",
        ],
        'media-src':        ["'self'", "blob:"],
        'object-src':       ["'self'", "blob:"],
        'frame-src':        ["'self'", "blob:"],
        'form-action':      ["'self'"],
        'frame-ancestors':  ["'none'"],
        'base-uri':         ["'self'"],
        'worker-src':       ["'self'", "blob:", "data:"],
        'child-src':        ["'self'", "blob:"],
    }
}

# CSP_REPORT_ONLY=True  → sends Content-Security-Policy-Report-Only (dev default)
# CSP_REPORT_ONLY=False → sends Content-Security-Policy (enforced, for production)
_csp_report_only = config('CSP_REPORT_ONLY', default=True, cast=bool)
if _csp_report_only:
    CONTENT_SECURITY_POLICY_REPORT_ONLY = _CSP_DIRECTIVES
else:
    CONTENT_SECURITY_POLICY = _CSP_DIRECTIVES

# ── Structured Logging ───────────────────────────────────────────────────────
# Console handler with consistent format — structured enough for log aggregators
# (Railway/Datadog/Loki) to parse, while staying readable in local dev.
LOG_LEVEL = os.environ.get('LOG_LEVEL', 'INFO').upper()

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'structured': {
            'format': '[{asctime}] {levelname:<8} {name}:{lineno} — {message}',
            'style': '{',
            'datefmt': '%Y-%m-%d %H:%M:%S',
        },
        'simple': {
            'format': '{levelname} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'structured',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': LOG_LEVEL,
    },
    'loggers': {
        'django':         {'handlers': ['console'], 'level': 'WARNING', 'propagate': False},
        'django.request': {'handlers': ['console'], 'level': 'ERROR',   'propagate': False},
        'django.db.backends': {'handlers': ['console'], 'level': 'WARNING', 'propagate': False},
        'risks':          {'handlers': ['console'], 'level': LOG_LEVEL, 'propagate': False},
        'celery':         {'handlers': ['console'], 'level': 'INFO',    'propagate': False},
    },
}

# ── MariaDB / MySQL compatibility patch ───────────────────────────────────────
try:
    from django.db.backends.mysql import features as _mysql_features
    from django.utils.functional import cached_property as _cached_property

    if isinstance(
        _mysql_features.DatabaseFeatures.__dict__.get('can_return_columns_from_insert'),
        _cached_property,
    ):
        del _mysql_features.DatabaseFeatures.can_return_columns_from_insert
    _mysql_features.DatabaseFeatures.can_return_columns_from_insert = False
    _mysql_features.DatabaseFeatures.can_return_rows_from_bulk_insert = False
    _mysql_features.DatabaseFeatures.can_return_id_from_insert = False
except Exception:
    pass
