"""
Treatment Plan Views — سهيل GRC Platform

ViewSets for TreatmentPlan and EvidenceFile management,
including workflow actions (approve, reject, revision) and bulk operations.
"""

from rest_framework import viewsets, filters, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from django.utils import timezone

from ..models import TreatmentPlan, TreatmentDecisionLog, EvidenceFile, Notification
from ..serializers import TreatmentPlanSerializer, TreatmentDecisionLogSerializer, EvidenceFileSerializer
from ..permissions import TreatmentPlanObjectPermission


class TreatmentPlanViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Treatment Plans.

    Supports workflow actions: approve, reject, request-revision.
    Provides dashboard statistics and bulk update operations.
    """

    permission_classes = [IsAuthenticated, TreatmentPlanObjectPermission]

    queryset = TreatmentPlan.objects.select_related(
        'risk', 'assigned_to', 'assigned_to__department'
    ).all()
    serializer_class = TreatmentPlanSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'risk': ['exact'],
        'risk__risk_unique_id': ['exact'],
        'assigned_to': ['exact'],
        'assigned_to__full_name': ['icontains'],
        'status': ['exact'],
        'strategy': ['exact'],
        'priority': ['exact'],
        'deadline': ['exact', 'gte', 'lte'],
    }
    search_fields = [
        'action_item', 'description', 'risk__risk_title', 'risk__risk_unique_id',
        'assigned_to__full_name'
    ]
    ordering_fields = ['deadline', 'status', 'created_at', 'strategy', 'priority', 'completion_percentage']
    ordering = ['deadline']

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if getattr(user, 'role', None) == 'risk_owner':
            queryset = queryset.filter(
                Q(risk__owner_primary=user) | Q(risk__owner_secondary=user)
            )

        my_tasks = self.request.query_params.get('my_tasks')
        if my_tasks == 'true' and hasattr(user, 'id'):
            queryset = queryset.filter(assigned_to=user)

        overdue_only = self.request.query_params.get('overdue_only')
        if overdue_only == 'true':
            today = timezone.now().date()
            queryset = queryset.filter(
                deadline__lt=today,
                status__in=['Pending', 'In Progress']
            )
        return queryset

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """GET /api/treatment-plans/dashboard/ — treatment plan statistics."""
        qs = self.get_queryset()
        total = qs.count()
        today = timezone.now().date()

        by_status = {}
        for code, _label in TreatmentPlan.STATUS_CHOICES:
            by_status[code] = qs.filter(status=code).count()

        by_strategy = {}
        for code, _label in TreatmentPlan.STRATEGY_CHOICES:
            by_strategy[code] = qs.filter(strategy=code).count()

        overdue = qs.filter(
            deadline__lt=today,
        ).exclude(status__in=['Completed', 'Cancelled', 'Rejected']).count()

        due_this_week = qs.filter(
            deadline__gte=today,
            deadline__lte=today + timezone.timedelta(days=7),
        ).exclude(status__in=['Completed', 'Cancelled', 'Rejected']).count()

        completed = by_status.get('Completed', 0)
        completion_rate = round(completed / total * 100) if total > 0 else 0

        by_priority = {}
        for code, _label in TreatmentPlan.PRIORITY_CHOICES:
            by_priority[code] = qs.filter(priority=code).count()

        return Response({
            'total': total,
            'by_status': by_status,
            'by_strategy': by_strategy,
            'by_priority': by_priority,
            'overdue': overdue,
            'due_this_week': due_this_week,
            'completion_rate': completion_rate,
        })

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        """POST /api/treatment-plans/{id}/approve/"""
        plan = self.get_object()
        reason = request.data.get('reason', '')
        old_status = plan.status
        plan.status = 'In Progress'
        plan.save(update_fields=['status', 'updated_at'])
        TreatmentDecisionLog.objects.create(
            treatment_plan=plan, decision='approved', reason=reason,
            decided_by=request.user, previous_status=old_status, new_status='In Progress',
        )
        return Response({'message': 'Plan approved', 'plan': TreatmentPlanSerializer(plan).data})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        """POST /api/treatment-plans/{id}/reject/"""
        plan = self.get_object()
        reason = request.data.get('reason', '')
        if not reason:
            return Response({'error': 'Rejection reason is required'}, status=status.HTTP_400_BAD_REQUEST)
        old_status = plan.status
        plan.status = 'Rejected'
        plan.save(update_fields=['status', 'updated_at'])
        TreatmentDecisionLog.objects.create(
            treatment_plan=plan, decision='rejected', reason=reason,
            decided_by=request.user, previous_status=old_status, new_status='Rejected',
        )
        if plan.assigned_to:
            try:
                Notification.objects.create(
                    recipient=plan.assigned_to,
                    title=f'Treatment plan rejected: {plan.action_item[:80]}',
                    message=f'Reason: {reason}',
                    is_read=False,
                )
            except Exception:
                pass
        return Response({'message': 'Plan rejected', 'plan': TreatmentPlanSerializer(plan).data})

    @action(detail=True, methods=['post'], url_path='request-revision')
    def request_revision(self, request, pk=None):
        """POST /api/treatment-plans/{id}/request-revision/"""
        plan = self.get_object()
        reason = request.data.get('reason', '')
        if not reason:
            return Response({'error': 'Revision reason is required'}, status=status.HTTP_400_BAD_REQUEST)
        old_status = plan.status
        plan.status = 'Pending'
        plan.save(update_fields=['status', 'updated_at'])
        TreatmentDecisionLog.objects.create(
            treatment_plan=plan, decision='revision_requested', reason=reason,
            decided_by=request.user, previous_status=old_status, new_status='Pending',
        )
        return Response({'message': 'Revision requested', 'plan': TreatmentPlanSerializer(plan).data})

    @action(detail=True, methods=['get'], url_path='decisions')
    def decisions(self, request, pk=None):
        """GET /api/treatment-plans/{id}/decisions/"""
        plan = self.get_object()
        qs = plan.decisions.select_related('decided_by').all()
        return Response(TreatmentDecisionLogSerializer(qs, many=True).data)

    @action(detail=False, methods=['post'], url_path='bulk-update')
    def bulk_update(self, request):
        """
        POST /api/treatment-plans/bulk-update/
        body: { ids: [1,2,3], action: "change_status", value: "In Progress" }
              { ids: [1,2,3], action: "change_assigned", value: 5 }
              { ids: [1,2,3], action: "delete" }
        """
        ids = request.data.get('ids', [])
        action_type = request.data.get('action', '')
        value = request.data.get('value', '')

        if not ids:
            return Response({'error': 'لم يتم تحديد سجلات'}, status=400)

        qs = TreatmentPlan.objects.filter(id__in=ids)
        count = qs.count()
        if count == 0:
            return Response({'error': 'لم يتم العثور على السجلات'}, status=404)

        if action_type == 'change_status':
            if not value:
                return Response({'error': 'الحالة مطلوبة'}, status=400)
            qs.update(status=value)
            msg = f'تم تغيير حالة {count} خطة إلى {value}'

        elif action_type == 'change_assigned':
            if not value:
                return Response({'error': 'المسؤول مطلوب'}, status=400)
            from django.contrib.auth import get_user_model
            User = get_user_model()
            try:
                user = User.objects.get(id=value)
            except User.DoesNotExist:
                return Response({'error': 'المستخدم غير موجود'}, status=404)
            qs.update(assigned_to=user)
            msg = f'تم تغيير مسؤول {count} خطة'

        elif action_type == 'delete':
            qs.delete()
            msg = f'تم حذف {count} خطة'

        else:
            return Response({'error': 'إجراء غير معروف'}, status=400)

        return Response({'message': msg, 'count': count})

    def destroy(self, request, *args, **kwargs):
        from django.db.models.deletion import ProtectedError, RestrictedError
        from django.db import IntegrityError
        try:
            return super().destroy(request, *args, **kwargs)
        except (ProtectedError, RestrictedError) as exc:
            blocking = [str(o) for o in list(exc.protected_objects)[:5]]
            return Response(
                {
                    'error': 'cannot_delete',
                    'detail': 'لا يمكن حذف هذه المهمة لأنها مرتبطة بسجلات أخرى.',
                    'blocking_records': blocking,
                },
                status=status.HTTP_409_CONFLICT,
            )
        except IntegrityError as exc:
            return Response(
                {'error': 'integrity_error', 'detail': str(exc)},
                status=status.HTTP_409_CONFLICT,
            )


class EvidenceFileViewSet(viewsets.ModelViewSet):
    """ViewSet for EvidenceFile — file uploads attached to risk register entries."""

    queryset = EvidenceFile.objects.select_related('risk').all()
    serializer_class = EvidenceFileSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'risk': ['exact'],
        'risk__risk_unique_id': ['exact'],
        'uploaded_by': ['exact'],
    }
    search_fields = ['file_path', 'description', 'risk__title', 'risk__risk_unique_id']
    ordering_fields = ['uploaded_at', 'risk__title']
    ordering = ['-uploaded_at']
