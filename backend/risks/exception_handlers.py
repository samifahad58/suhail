"""
Custom DRF exception handler for CRMS.

Extends the default handler to return a structured 429 response with
a Retry-After header and a bilingual user-facing message.
"""

from rest_framework.views import exception_handler
from rest_framework.exceptions import Throttled
from rest_framework.response import Response
from rest_framework import status


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if isinstance(exc, Throttled):
        wait_seconds = int(exc.wait) if exc.wait else 60
        response = Response(
            {
                'error': 'too_many_requests',
                'message': f'تم تجاوز الحد المسموح. حاول مرة أخرى بعد {wait_seconds} ثانية.',
                'message_en': f'Too many requests. Please retry after {wait_seconds} seconds.',
                'retry_after': wait_seconds,
            },
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
        response['Retry-After'] = str(wait_seconds)

    return response
