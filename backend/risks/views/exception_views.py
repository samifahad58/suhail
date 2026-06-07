"""
Risk Exception Views — سهيل GRC Platform

Full workflow ViewSet for RiskException:
  submit → pending_analyst → (escalate | resolve) → pending_manager → (approve | reject)
  Approved exceptions can be marked expired.
"""

from rest_framework import viewsets, filters, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone


class RiskExceptionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Risk Exceptions.
    Supports full workflow: submit → analyst review → manager decision.
    Permissions enforced per role: risk_owner can only see own submissions.
    """

    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'justification', 'exception_id', 'risk__risk_title']
    ordering_fields = ['submitted_at', 'updated_at', 'status']
    ordering = ['-submitted_at']

    @staticmethod
    def _notify(recipients, title, message, risk=None):
        from ..models import Notification
        try:
            for user in recipients:
                Notification.objects.create(
                    recipient=user,
                    title=title,
                    message=message,
                    risk=risk,
                )
        except Exception:
            pass

    def get_queryset(self):
        from ..models import RiskException
        qs = RiskException.objects.select_related(
            'risk', 'submitted_by', 'analyst_reviewed_by', 'manager_decision_by'
        )

        user = self.request.user
        user_role = getattr(user, 'role', None)
        if user_role == 'risk_owner':
            qs = qs.filter(submitted_by=user)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            statuses = [s.strip() for s in status_filter.split(',') if s.strip()]
            qs = qs.filter(status__in=statuses)

        risk_id = self.request.query_params.get('risk')
        if risk_id:
            qs = qs.filter(risk_id=risk_id)

        if self.request.query_params.get('expiring_soon'):
            today = timezone.now().date()
            in_7 = today + __import__('datetime').timedelta(days=7)
            qs = qs.filter(status='approved', expiry_date__gte=today, expiry_date__lte=in_7)

        return qs

    def get_serializer_class(self):
        from ..serializers import RiskExceptionSerializer
        return RiskExceptionSerializer

    def perform_create(self, serializer):
        from ..models import CRMSUser
        from ..signals import _write_audit
        from rest_framework.exceptions import PermissionDenied as DRFPermissionDenied

        user = self.request.user
        user_role = getattr(user, 'role', None)
        risk = serializer.validated_data.get('risk')

        if user_role == 'risk_owner':
            if risk.owner_primary != user and risk.owner_secondary != user:
                raise DRFPermissionDenied(
                    'You can only submit exceptions for risks where you are '
                    'listed as primary or secondary owner.'
                )

        instance = serializer.save(
            submitted_by=self.request.user,
            status='pending_analyst',
        )
        _write_audit(
            action_type='create',
            object_type='exception',
            instance=instance,
            new_values={'title': instance.title, 'risk_id': instance.risk_id, 'status': instance.status},
            description=(
                f'Risk exception "{instance.title}" submitted by '
                f'{self.request.user.full_name} for risk {instance.risk.risk_title}'
            ),
        )
        analysts = CRMSUser.objects.filter(role='risk_analyst', is_active=True)
        self._notify(
            analysts,
            title='طلب استثناء مخاطر جديد — يتطلب المراجعة',
            message=(
                f'قدّم {self.request.user.full_name} طلب استثناء جديد '
                f'للمخاطرة "{instance.risk.risk_title}" بعنوان "{instance.title}". '
                f'يرجى مراجعة الطلب واتخاذ الإجراء المناسب.'
            ),
            risk=instance.risk,
        )

    @action(detail=True, methods=['post'], url_path='escalate')
    def escalate(self, request, pk=None):
        """POST /api/risk-exceptions/{id}/escalate/ — analyst escalates to manager."""
        from ..models import CRMSUser
        from ..signals import _write_audit
        _ANALYST_ROLES = {'risk_analyst', 'grc_manager', 'admin'}
        if getattr(request.user, 'role', None) not in _ANALYST_ROLES:
            return Response(
                {'error': 'Only Risk Analysts or GRC Managers can escalate exceptions.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        exc = self.get_object()
        if exc.status != 'pending_analyst':
            return Response(
                {'error': 'Exception must be in pending_analyst status to escalate.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notes = request.data.get('analyst_notes', '')
        exc.status = 'pending_manager'
        exc.analyst_notes = notes
        exc.analyst_reviewed_by = request.user
        exc.analyst_reviewed_at = timezone.now()
        exc.save()
        _write_audit(
            action_type='status_change',
            object_type='exception',
            instance=exc,
            old_values={'status': 'pending_analyst'},
            new_values={'status': 'pending_manager', 'analyst_notes': notes},
            description=f'Exception "{exc.title}" escalated to GRC Manager by {request.user.full_name}',
        )
        managers = CRMSUser.objects.filter(role='grc_manager', is_active=True)
        self._notify(
            managers,
            title='استثناء مخاطر يتطلب قرارك — تصعيد من المحلل',
            message=(
                f'قام المحلل {request.user.full_name} بتصعيد طلب الاستثناء '
                f'"{exc.title}" للمخاطرة "{exc.risk.risk_title}" إليك لاتخاذ القرار.'
                + (f' ملاحظات المحلل: {notes}' if notes else '')
            ),
            risk=exc.risk,
        )
        from ..serializers import RiskExceptionSerializer
        return Response(RiskExceptionSerializer(exc).data)

    @action(detail=True, methods=['post'], url_path='resolve')
    def resolve(self, request, pk=None):
        """POST /api/risk-exceptions/{id}/resolve/ — analyst resolves directly."""
        from ..signals import _write_audit
        _ANALYST_ROLES = {'risk_analyst', 'grc_manager', 'admin'}
        if getattr(request.user, 'role', None) not in _ANALYST_ROLES:
            return Response(
                {'error': 'Only Risk Analysts or GRC Managers can resolve exceptions.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        exc = self.get_object()
        if exc.status != 'pending_analyst':
            return Response(
                {'error': 'Exception must be in pending_analyst status to resolve.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notes = request.data.get('analyst_notes', '')
        exc.status = 'resolved'
        exc.analyst_notes = notes
        exc.analyst_reviewed_by = request.user
        exc.analyst_reviewed_at = timezone.now()
        exc.save()
        _write_audit(
            action_type='status_change',
            object_type='exception',
            instance=exc,
            old_values={'status': 'pending_analyst'},
            new_values={'status': 'resolved', 'analyst_notes': notes},
            description=f'Exception "{exc.title}" resolved by analyst {request.user.full_name}',
        )
        if exc.submitted_by:
            self._notify(
                [exc.submitted_by],
                title='تم حل طلب الاستثناء من قِبل المحلل',
                message=(
                    f'تم حل طلب الاستثناء "{exc.title}" للمخاطرة "{exc.risk.risk_title}" '
                    f'مباشرةً بواسطة المحلل {request.user.full_name}.'
                    + (f' الملاحظات: {notes}' if notes else '')
                ),
                risk=exc.risk,
            )
        from ..serializers import RiskExceptionSerializer
        return Response(RiskExceptionSerializer(exc).data)

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        """POST /api/risk-exceptions/{id}/approve/ — GRC Manager approves."""
        from ..signals import _write_audit
        import datetime as _dt
        _MANAGER_ROLES = {'grc_manager', 'admin'}
        if getattr(request.user, 'role', None) not in _MANAGER_ROLES:
            return Response(
                {'error': 'Only GRC Managers can approve exceptions.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        exc = self.get_object()
        if exc.status != 'pending_manager':
            return Response(
                {'error': 'Exception must be pending GRC Manager decision to approve.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notes = request.data.get('manager_notes', '')
        expiry = request.data.get('expiry_date')
        exc.status = 'approved'
        exc.manager_notes = notes
        exc.manager_decision_by = request.user
        exc.manager_decision_at = timezone.now()
        if expiry:
            try:
                expiry_date = _dt.datetime.strptime(expiry, '%Y-%m-%d').date()
                today = timezone.now().date()
                max_date = today + _dt.timedelta(days=730)
                if expiry_date <= today:
                    return Response(
                        {'error': 'Expiry date must be in the future.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if expiry_date > max_date:
                    return Response(
                        {'error': 'Expiry date cannot be more than 2 years in the future.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                exc.expiry_date = expiry_date
            except (ValueError, TypeError):
                return Response(
                    {'error': 'Invalid expiry_date format. Use YYYY-MM-DD.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        exc.save()
        _write_audit(
            action_type='approve',
            object_type='exception',
            instance=exc,
            old_values={'status': 'pending_manager'},
            new_values={'status': 'approved', 'manager_notes': notes, 'approved_by': request.user.full_name},
            description=f'Risk exception "{exc.title}" APPROVED by GRC Manager {request.user.full_name}',
        )
        recipients = []
        if exc.submitted_by:
            recipients.append(exc.submitted_by)
        if exc.analyst_reviewed_by and exc.analyst_reviewed_by != exc.submitted_by:
            recipients.append(exc.analyst_reviewed_by)
        expiry_note = f' تاريخ انتهاء الاستثناء: {exc.expiry_date}.' if exc.expiry_date else ''
        self._notify(
            recipients,
            title='✅ تمت الموافقة على طلب الاستثناء',
            message=(
                f'وافق مدير GRC {request.user.full_name} على طلب الاستثناء '
                f'"{exc.title}" للمخاطرة "{exc.risk.risk_title}".'
                + expiry_note
                + (f' الملاحظات: {notes}' if notes else '')
            ),
            risk=exc.risk,
        )
        from ..serializers import RiskExceptionSerializer
        return Response(RiskExceptionSerializer(exc).data)

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        """POST /api/risk-exceptions/{id}/reject/ — GRC Manager rejects."""
        from ..signals import _write_audit
        _MANAGER_ROLES = {'grc_manager', 'admin'}
        if getattr(request.user, 'role', None) not in _MANAGER_ROLES:
            return Response(
                {'error': 'Only GRC Managers can reject exceptions.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        exc = self.get_object()
        if exc.status != 'pending_manager':
            return Response(
                {'error': 'Exception must be pending GRC Manager decision to reject.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notes = request.data.get('manager_notes', '')
        exc.status = 'rejected'
        exc.manager_notes = notes
        exc.manager_decision_by = request.user
        exc.manager_decision_at = timezone.now()
        exc.save()
        _write_audit(
            action_type='reject',
            object_type='exception',
            instance=exc,
            old_values={'status': 'pending_manager'},
            new_values={'status': 'rejected', 'manager_notes': notes, 'rejected_by': request.user.full_name},
            description=f'Risk exception "{exc.title}" REJECTED by GRC Manager {request.user.full_name}',
        )
        recipients = []
        if exc.submitted_by:
            recipients.append(exc.submitted_by)
        if exc.analyst_reviewed_by and exc.analyst_reviewed_by != exc.submitted_by:
            recipients.append(exc.analyst_reviewed_by)
        self._notify(
            recipients,
            title='❌ تم رفض طلب الاستثناء',
            message=(
                f'رفض مدير GRC {request.user.full_name} طلب الاستثناء '
                f'"{exc.title}" للمخاطرة "{exc.risk.risk_title}".'
                + (f' سبب الرفض: {notes}' if notes else '')
            ),
            risk=exc.risk,
        )
        from ..serializers import RiskExceptionSerializer
        return Response(RiskExceptionSerializer(exc).data)

    @action(detail=True, methods=['post'], url_path='expire')
    def expire(self, request, pk=None):
        """POST /api/risk-exceptions/{id}/expire/ — mark approved exception as expired."""
        from ..models import CRMSUser
        from ..signals import _write_audit
        _MANAGER_ROLES = {'grc_manager', 'admin'}
        if getattr(request.user, 'role', None) not in _MANAGER_ROLES:
            return Response(
                {'error': 'Only GRC Managers can mark exceptions as expired.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        exc = self.get_object()
        if exc.status != 'approved':
            return Response(
                {'error': 'Only approved exceptions can be marked as expired.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        exc.status = 'expired'
        exc.save(update_fields=['status', 'updated_at'])
        _write_audit(
            action_type='status_change',
            object_type='exception',
            instance=exc,
            old_values={'status': 'approved'},
            new_values={'status': 'expired'},
            description=f'Exception "{exc.title}" automatically expired (expiry_date: {exc.expiry_date})',
        )
        recipients = list(CRMSUser.objects.filter(role='grc_manager', is_active=True))
        if exc.submitted_by:
            recipients.append(exc.submitted_by)
        self._notify(
            recipients,
            title='⚠️ انتهت صلاحية استثناء المخاطر',
            message=(
                f'انتهت صلاحية استثناء المخاطر "{exc.title}" '
                f'للمخاطرة "{exc.risk.risk_title}" بتاريخ {exc.expiry_date}. '
                f'يرجى مراجعة وضع المخاطرة واتخاذ الإجراء المناسب.'
            ),
            risk=exc.risk,
        )
        from ..serializers import RiskExceptionSerializer
        return Response(RiskExceptionSerializer(exc).data)

    @action(detail=False, methods=['get'], url_path='stats')
    def stats(self, request):
        """GET /api/risk-exceptions/stats/ — aggregate statistics."""
        from ..models import RiskException
        from django.db.models import Count
        import datetime

        qs = RiskException.objects.all()
        total = qs.count()
        today = timezone.now().date()
        in_7 = today + datetime.timedelta(days=7)

        by_status = {
            item['status']: item['count']
            for item in qs.values('status').annotate(count=Count('id'))
        }

        decided = by_status.get('approved', 0) + by_status.get('rejected', 0)
        approval_rate = round(by_status.get('approved', 0) / decided * 100) if decided else 0

        # Average time-to-decision (submitted → manager decision). The
        # earlier `extra(select={'diff_days': 'DATEDIFF(...)'})` was MySQL-
        # only and raised OperationalError on SQLite, killing the whole
        # /stats endpoint and zeroing every KPI card on the Exceptions
        # page. Compute the deltas in Python instead — portable across
        # backends and identical results for the small N expected here.
        decided_rows = qs.filter(manager_decision_at__isnull=False).values_list(
            'submitted_at', 'manager_decision_at'
        )
        deltas = [
            (decided - submitted).days
            for submitted, decided in decided_rows
            if submitted is not None and decided is not None
        ]
        avg_days = round(sum(deltas) / len(deltas), 1) if deltas else None

        expiring_soon_count = qs.filter(
            status='approved',
            expiry_date__gte=today,
            expiry_date__lte=in_7,
        ).count()

        active_count = (
            qs.filter(status='approved', expiry_date__gt=today).count() +
            qs.filter(status='approved', expiry_date__isnull=True).count()
        )

        return Response({
            'total': total,
            'by_status': by_status,
            'approval_rate': approval_rate,
            'avg_resolution_days': avg_days,
            'expiring_soon_count': expiring_soon_count,
            'active_count': active_count,
            'pending_analyst': by_status.get('pending_analyst', 0),
            'pending_manager': by_status.get('pending_manager', 0),
            'approved': by_status.get('approved', 0),
            'rejected': by_status.get('rejected', 0),
            'resolved': by_status.get('resolved', 0),
            'expired': by_status.get('expired', 0),
        })
