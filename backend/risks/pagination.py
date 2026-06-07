from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class StandardResultsSetPagination(PageNumberPagination):
    """
    Standard pagination for all API endpoints.
    - Default: 50 items per page
    - Accepts ?page_size=N for customisation (max 200)
    - Returns rich metadata for the frontend
    """
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 200

    def get_paginated_response(self, data):
        return Response({
            'count':        self.page.paginator.count,
            'total_pages':  self.page.paginator.num_pages,
            'current_page': self.page.number,
            'page_size':    self.get_page_size(self.request),
            'next':         self.get_next_link(),
            'previous':     self.get_previous_link(),
            'results':      data,
        })

    def get_paginated_response_schema(self, schema):
        return {
            'type': 'object',
            'properties': {
                'count':        {'type': 'integer'},
                'total_pages':  {'type': 'integer'},
                'current_page': {'type': 'integer'},
                'page_size':    {'type': 'integer'},
                'next':         {'type': 'string', 'nullable': True},
                'previous':     {'type': 'string', 'nullable': True},
                'results':      schema,
            },
        }
