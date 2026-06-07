import os

# Only install pymysql when using MySQL (not SQLite in CI)
if os.environ.get('CI') != 'true':
    import pymysql

    pymysql.version_info = (2, 2, 1, "final", 0)
    pymysql.install_as_MySQLdb()

# Expose Celery app for `celery -A config` invocation (no-op if Celery not installed)
try:
    from .celery import app as celery_app  # noqa: E402
    __all__ = ('celery_app',)
except ImportError:
    pass