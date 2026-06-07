"""
Root conftest.py — mocks optional dependencies so unit tests run
without requiring a Celery broker or Redis instance.

Celery is listed in requirements.txt but may not be installed in all
test environments. This shim makes @shared_task act as a plain decorator.
"""
import sys
import functools
from unittest.mock import MagicMock


def _retry_raises(exc=None, **_kwargs):
    """Side-effect for the mocked Celery task self.retry()."""
    raise exc or Exception('celery:retry')


def _make_shared_task(*task_args, **task_kwargs):
    """
    Mock replacement for celery.shared_task.

    Supports both calling forms:
      @shared_task           → called with the function directly
      @shared_task(bind=True) → called with keyword args, returns decorator

    When bind=True, a MagicMock is injected as `self` so task functions
    can be called as plain functions in tests.
    """
    bind = task_kwargs.get('bind', False)

    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            if bind:
                mock_self = MagicMock()
                mock_self.retry.side_effect = _retry_raises
                return func(mock_self, *args, **kwargs)
            return func(*args, **kwargs)
        return wrapper

    # @shared_task without parentheses — task_args[0] is the function
    if task_args and callable(task_args[0]):
        return decorator(task_args[0])
    return decorator


# Only mock celery if it is not already importable
if 'celery' not in sys.modules:
    try:
        import importlib
        importlib.import_module('celery')
    except ImportError:
        _mock_celery = MagicMock()
        _mock_celery.shared_task = _make_shared_task
        sys.modules['celery'] = _mock_celery
