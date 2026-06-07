"""
Policy Notification Views — سهيل GRC Platform
GET  /api/policy-notifications/            إشعارات المستخدم الحالي
POST /api/policy-notifications/{pk}/mark-read/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema_view, extend_schema, OpenApiTypes

from risks.models import PolicyApprovalNotification
from risks.serializers import PolicyApprovalNotificationSerializer


@extend_schema_view(list=extend_schema(responses={200: OpenApiTypes.OBJECT}))
class PolicyNotificationViewSet(viewsets.ViewSet):
    """
    GET  /api/policy-notifications/           — إشعارات الموافقات للمستخدم الحالي
    POST /api/policy-notifications/{pk}/mark-read/
    """
    permission_classes = [IsAuthenticated]

    def list(self, request):
        notifications = (
            PolicyApprovalNotification.objects
            .filter(recipient=request.user)
            .select_related('approval__policy')[:50]
        )
        return Response(PolicyApprovalNotificationSerializer(notifications, many=True).data)

    @extend_schema(request=None, responses={200: OpenApiTypes.OBJECT})
    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        try:
            notif = PolicyApprovalNotification.objects.get(pk=pk, recipient=request.user)
        except PolicyApprovalNotification.DoesNotExist:
            return Response({'error': 'الإشعار غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'status': 'ok'})
