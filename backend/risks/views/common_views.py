"""
Common/shared views — Assets, Criteria, Matrix, Notifications, AuditLog, test endpoint.
"""

from rest_framework import viewsets, filters
from rest_framework.response import Response
from rest_framework.decorators import api_view, action
from django_filters.rest_framework import DjangoFilterBackend

from ..models import (
    Asset, ImpactCriteria, LikelihoodCriteria, RiskMatrix, Notification, AuditLog,
)
from ..serializers import (
    AssetSerializer, ImpactCriteriaSerializer, LikelihoodCriteriaSerializer,
    RiskMatrixSerializer, NotificationSerializer, AuditLogSerializer,
)


class AssetViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Asset model
    Provides CRUD operations with filtering and search
    """
    queryset = Asset.objects.select_related('owner', 'owner__department').all()
    serializer_class = AssetSerializer
    pagination_class = None  # Disable pagination to return all results
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'name': ['exact', 'icontains'],
        'environment': ['exact'],
        'classification': ['exact'],
        'owner': ['exact'],
        'owner__department': ['exact'],
        'owner__full_name': ['icontains'],
    }
    search_fields = ['name', 'description', 'classification', 'owner__full_name']
    ordering_fields = ['name', 'environment', 'created_at']
    ordering = ['name']

    def get_queryset(self):
        """Filter by user department if needed"""
        queryset = super().get_queryset()

        # Filter by user's department (for non-admin users)
        user = self.request.user
        if hasattr(user, 'department') and not user.is_staff:
            queryset = queryset.filter(owner__department=user.department)

        return queryset


class ImpactCriteriaViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Impact Criteria
    Read-only for most users
    """
    queryset = ImpactCriteria.objects.all()
    serializer_class = ImpactCriteriaSerializer
    pagination_class = None  # Small reference list (5 levels)
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = {
        'value': ['exact', 'gte', 'lte'],
        'name': ['icontains'],
    }
    ordering_fields = ['value', 'name']
    ordering = ['value']

    def get_permissions(self):
        """Make it read-only for non-admin users"""
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            # Add permission check here
            pass
        return super().get_permissions()


class LikelihoodCriteriaViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Likelihood Criteria
    Read-only for most users
    """
    queryset = LikelihoodCriteria.objects.all()
    serializer_class = LikelihoodCriteriaSerializer
    pagination_class = None  # Small reference list (5 levels)
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = {
        'value': ['exact', 'gte', 'lte'],
        'name': ['icontains'],
    }
    ordering_fields = ['value', 'name']
    ordering = ['value']


class RiskMatrixViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for Risk Matrix
    """
    queryset = RiskMatrix.objects.select_related('likelihood', 'impact').all()
    serializer_class = RiskMatrixSerializer
    pagination_class = None  # 5×5 matrix = 25 cells max
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'likelihood': ['exact'],
        'impact': ['exact'],
        'risk_level': ['exact'],
    }
    search_fields = ['risk_level', 'action_required']
    ordering_fields = ['likelihood', 'impact']
    ordering = ['likelihood', 'impact']


class NotificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Notification
    Provides CRUD operations with filtering
    """
    queryset = Notification.objects.select_related('recipient', 'risk').all()
    serializer_class = NotificationSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'recipient': ['exact'],
        'is_read': ['exact'],
        'risk': ['exact'],
        'notification_type': ['exact'],
        'priority': ['exact'],
    }
    search_fields = ['title', 'message', 'recipient__full_name']
    ordering_fields = ['created_at', 'is_read', 'priority']
    ordering = ['-created_at']

    def get_queryset(self):
        """Filter by recipient, read status, and type"""
        qs = Notification.objects.select_related('recipient', 'risk').filter(recipient=self.request.user)

        ntype = self.request.query_params.get('type')
        if ntype:
            qs = qs.filter(notification_type=ntype)

        is_read = self.request.query_params.get('is_read')
        if is_read == 'true':
            qs = qs.filter(is_read=True)
        elif is_read == 'false':
            qs = qs.filter(is_read=False)

        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        """Create notification — recipient defaults to current user if not provided"""
        if not serializer.validated_data.get('recipient'):
            serializer.save(recipient=self.request.user)
        else:
            serializer.save()

    @action(detail=False, methods=['post'], url_path='mark_all_read')
    def mark_all_read(self, request):
        """Mark all unread notifications as read for the current user."""
        updated = Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'ok', 'marked': updated})

    @action(detail=False, methods=['delete'], url_path='clear_all')
    def clear_all(self, request):
        """Delete all read notifications for the current user."""
        deleted_count, _ = Notification.objects.filter(recipient=request.user, is_read=True).delete()
        return Response({'deleted': deleted_count})

    @action(detail=False, methods=['get'], url_path='summary')
    def summary(self, request):
        """Return total/unread counts and unread count by type."""
        qs = Notification.objects.filter(recipient=request.user)
        total = qs.count()
        unread = qs.filter(is_read=False).count()

        by_type = {}
        for code, _ in Notification.NOTIFICATION_TYPE_CHOICES:
            by_type[code] = qs.filter(notification_type=code, is_read=False).count()

        return Response({'total': total, 'unread': unread, 'by_type': by_type})


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for AuditLog
    """
    queryset = AuditLog.objects.select_related('user').all()
    serializer_class = AuditLogSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'user': ['exact'],
        'user__full_name': ['icontains'],
        'action_type': ['exact', 'icontains'],
        'object_type': ['exact'],
        'object_id': ['exact'],
        'timestamp': ['exact', 'gte', 'lte'],
    }
    search_fields = ['action_type', 'object_type', 'user__full_name', 'old_values', 'new_values']
    ordering_fields = ['timestamp', 'action_type', 'object_type']
    ordering = ['-timestamp']


@api_view(['GET'])
def test_assets(request):
    """Simple test endpoint to isolate asset_value issue"""
    try:
        # Simple test without using Asset model
        data = [
            {'id': 1, 'name': 'Test Asset 1', 'asset_value': 5},
            {'id': 2, 'name': 'Test Asset 2', 'asset_value': 3},
        ]
        return Response(data)
    except Exception as e:
        return Response({'error': str(e)}, status=500)
