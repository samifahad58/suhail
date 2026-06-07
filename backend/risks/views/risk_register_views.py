"""
Risk Register Views — سهيل GRC Platform

ViewSets for RiskLibrary, Risk, and RiskRegister CRUD operations
including bulk-update and score calculation.
"""

from rest_framework import viewsets, filters, renderers, parsers, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema_view
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from django.utils import timezone

from ..models import (
    Risk, RiskRegister, RiskLibrary,
    ImpactCriteria, LikelihoodCriteria,
)
from ..serializers import (
    RiskSerializer,
    RiskRegisterSerializer, RiskRegisterListSerializer,
    RiskRegisterCreateSerializer, RiskRegisterUpdateSerializer,
    RiskLibrarySerializer,
)
from ..permissions import CanReadRisk, CanWriteRisk, RiskObjectPermission


class RiskLibraryViewSet(viewsets.ModelViewSet):
    """ViewSet for Risk Library — aligned with Excel schema."""

    queryset = RiskLibrary.objects.all()
    serializer_class = RiskLibrarySerializer
    pagination_class = None  # Return all rows — reference table
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'risk_taxonomy': ['exact', 'icontains'],
        'tactical_risk': ['exact', 'icontains'],
    }
    search_fields = ['risk_taxonomy', 'tactical_risk', 'vulnerability', 'risk_scenario']
    ordering_fields = ['risk_taxonomy', 'tactical_risk']
    ordering = ['risk_taxonomy', 'tactical_risk']

    @action(detail=True, methods=['post'], url_path='create-risk', permission_classes=[IsAuthenticated])
    def create_risk(self, request, pk=None):
        """
        POST /api/risk-library/{id}/create-risk/
        Creates a RiskRegister entry pre-filled from this library item.
        """
        entry = self.get_object()

        likelihood_val = int(request.data.get('likelihood', 3))
        impact_val = int(request.data.get('impact', 3))
        likelihood_val = max(1, min(5, likelihood_val))
        impact_val = max(1, min(5, impact_val))

        likelihood_obj = LikelihoodCriteria.objects.filter(value=likelihood_val).first()
        impact_obj = ImpactCriteria.objects.filter(value=impact_val).first()

        parts = []
        if entry.risk_taxonomy:
            parts.append(f"التصنيف: {entry.risk_taxonomy}")
        if entry.tactical_risk:
            parts.append(f"الخطر التكتيكي: {entry.tactical_risk}")
        if entry.vulnerability:
            parts.append(f"الثغرة: {entry.vulnerability}")
        if entry.risk_scenario:
            parts.append(f"السيناريو: {entry.risk_scenario}")
        description = "\n\n".join(parts) if parts else "تم الاستيراد من مكتبة المخاطر"

        risk = RiskRegister.objects.create(
            risk_title=entry.tactical_risk or entry.risk_taxonomy or f"Library Risk #{entry.pk}",
            tactical_risk=entry.tactical_risk or '',
            description=description,
            associated_vulnerability=entry.vulnerability or '',
            risk_taxonomy=entry.risk_taxonomy or '',
            vulnerability=entry.vulnerability or '',
            risk_scenario=entry.risk_scenario or '',
            library_reference=entry,
            library_source=entry,
            inherent_likelihood=likelihood_obj,
            inherent_impact=impact_obj,
            inherent_score=likelihood_val * impact_val,
            implementation_status='Open',
            source='library',
            owner_primary=request.user,
        )

        return Response({
            'message': f'تم إنشاء الخطر من المكتبة: {risk.risk_title}',
            'risk_id': risk.pk,
            'risk_title': risk.risk_title,
            'score': risk.inherent_score,
        }, status=201)


class RiskViewSet(viewsets.ModelViewSet):
    """ViewSet for the basic Risk model."""

    queryset = Risk.objects.select_related(
        'owner', 'assessor', 'inherent_impact', 'inherent_likelihood',
        'residual_impact', 'residual_likelihood'
    ).prefetch_related('assets').all()
    serializer_class = RiskSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'risk_area': ['exact', 'icontains'],
        'implementation_status': ['exact'],
        'owner': ['exact'],
        'inherent_score': ['gte', 'lte'],
        'residual_score': ['gte', 'lte'],
    }
    search_fields = ['risk_id', 'title', 'description', 'risk_area']
    ordering_fields = ['risk_id', 'title', 'inherent_score', 'residual_score', 'created_at']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAuthenticated, CanWriteRisk]
        else:
            permission_classes = [IsAuthenticated, CanReadRisk]
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        if not serializer.validated_data.get('owner'):
            serializer.validated_data['owner'] = self.request.user
        serializer.save()


class RiskRegisterViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Risk Register.

    Provides CRUD operations with advanced filtering, search, and bulk actions.
    Permissions: RiskObjectPermission (role-based ownership enforcement).
    """

    permission_classes = [IsAuthenticated, RiskObjectPermission]

    queryset = RiskRegister.objects.select_related(
        'owner_primary', 'owner_primary__department', 'owner_secondary',
        'inherent_likelihood', 'inherent_impact',
        'residual_likelihood', 'residual_impact',
        'library_reference', 'vendor',
    ).prefetch_related(
        'assets',
        'treatment_plans',
        'evidence_files'
    ).all()

    renderer_classes = [renderers.JSONRenderer, renderers.BrowsableAPIRenderer]
    parser_classes = [parsers.JSONParser, parsers.FormParser, parsers.MultiPartParser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'risk_unique_id': ['exact', 'icontains'],
        'risk_title': ['icontains'],
        'implementation_status': ['exact'],
        'treatment_strategy': ['exact'],
        'owner_primary': ['exact'],
        'owner_primary__full_name': ['icontains'],
        'owner_primary__department': ['exact'],
        'inherent_score': ['gte', 'lte'],
        'residual_score': ['gte', 'lte'],
        'due_date': ['exact', 'gte', 'lte'],
        'created_at': ['exact', 'gte', 'lte'],
        'updated_at': ['exact', 'gte', 'lte'],
        'vendor': ['exact'],
    }
    search_fields = [
        'risk_unique_id', 'risk_title', 'description', 'current_control_description',
        'assets__name', 'owner_primary__full_name'
    ]
    ordering_fields = [
        'risk_unique_id', 'risk_title', 'inherent_score', 'residual_score',
        'implementation_status', 'due_date', 'created_at', 'updated_at'
    ]
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return RiskRegisterCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return RiskRegisterUpdateSerializer
        elif self.action == 'list':
            return RiskRegisterListSerializer
        return RiskRegisterSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        queryset = queryset.exclude(source='assessment')

        user = self.request.user
        if getattr(user, 'role', None) == 'risk_owner':
            queryset = queryset.filter(
                Q(owner_primary=user) | Q(owner_secondary=user)
            )

        risk_level = self.request.query_params.get('risk_level')
        if risk_level:
            if risk_level == 'critical':
                queryset = queryset.filter(inherent_score__gte=16)
            elif risk_level == 'high':
                queryset = queryset.filter(inherent_score__gte=10, inherent_score__lte=15)
            elif risk_level == 'medium':
                queryset = queryset.filter(inherent_score__gte=5, inherent_score__lte=9)
            elif risk_level == 'low':
                queryset = queryset.filter(inherent_score__lte=4)

        overdue_only = self.request.query_params.get('overdue_only')
        if overdue_only == 'true':
            today = timezone.now().date()
            queryset = queryset.filter(
                due_date__lt=today,
                implementation_status__in=['Open', 'In Progress']
            )

        my_risks = self.request.query_params.get('my_risks')
        if my_risks == 'true':
            queryset = queryset.filter(owner_primary=user)

        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        data = serializer.data
        data.update({
            'can_edit': self._can_edit_risk(request.user, instance),
            'can_delete': self._can_delete_risk(request.user, instance),
            'treatment_count': instance.treatment_plans.count(),
            'evidence_count': instance.evidence_files.count(),
        })
        return Response(data)

    def perform_create(self, serializer):
        extra = {}
        if not serializer.validated_data.get('owner_primary'):
            extra['owner_primary'] = self.request.user
        if not serializer.validated_data.get('implementation_status'):
            extra['implementation_status'] = 'Open'
        serializer.save(**extra)

    def destroy(self, request, *args, **kwargs):
        from django.db.models.deletion import ProtectedError, RestrictedError
        from django.db import IntegrityError

        instance = self.get_object()

        treatment_count = instance.treatment_plans.count()
        if treatment_count > 0:
            return Response(
                {
                    'error': 'cannot_delete',
                    'detail': f'Cannot delete this risk: {treatment_count} treatment plan(s) are attached. '
                              f'Remove or reassign the treatment plans before deleting.',
                    'blocking_records': [str(tp) for tp in instance.treatment_plans.all()[:5]],
                },
                status=status.HTTP_409_CONFLICT,
            )

        evidence_count = instance.evidence_files.count()
        if evidence_count > 0:
            return Response(
                {
                    'error': 'cannot_delete',
                    'detail': f'Cannot delete this risk: {evidence_count} evidence file(s) are attached. '
                              f'Remove the evidence files before deleting.',
                    'blocking_records': [str(e) for e in instance.evidence_files.all()[:5]],
                },
                status=status.HTTP_409_CONFLICT,
            )

        try:
            return super().destroy(request, *args, **kwargs)
        except (ProtectedError, RestrictedError) as exc:
            blocking = [str(o) for o in list(exc.protected_objects)[:5]]
            return Response(
                {
                    'error': 'cannot_delete',
                    'detail': 'Cannot delete this risk: it is referenced by other records.',
                    'blocking_records': blocking,
                },
                status=status.HTTP_409_CONFLICT,
            )
        except IntegrityError as exc:
            return Response(
                {'error': 'integrity_error', 'detail': str(exc)},
                status=status.HTTP_409_CONFLICT,
            )

    @action(detail=False, methods=['post'], url_path='bulk-update')
    def bulk_update(self, request):
        """
        POST /api/risks/bulk-update/
        body: { ids: [1,2,3], action: "change_status", value: "In Progress" }
              { ids: [1,2,3], action: "change_owner",  value: 5 }
              { ids: [1,2,3], action: "delete" }
        """
        ids = request.data.get('ids', [])
        action_type = request.data.get('action', '')
        value = request.data.get('value', '')

        if not ids:
            return Response({'error': 'لم يتم تحديد أي سجلات'}, status=400)

        qs = RiskRegister.objects.filter(id__in=ids)
        count = qs.count()
        if count == 0:
            return Response({'error': 'لم يتم العثور على السجلات'}, status=404)

        if action_type == 'change_status':
            if not value:
                return Response({'error': 'الحالة مطلوبة'}, status=400)
            qs.update(implementation_status=value)
            msg = f'تم تغيير حالة {count} خطر إلى {value}'

        elif action_type == 'change_owner':
            if not value:
                return Response({'error': 'المالك مطلوب'}, status=400)
            from django.contrib.auth import get_user_model
            User = get_user_model()
            try:
                owner = User.objects.get(id=value)
            except User.DoesNotExist:
                return Response({'error': 'المستخدم غير موجود'}, status=404)
            qs.update(owner_primary=owner)
            msg = f'تم تغيير مالك {count} خطر إلى {owner.full_name or owner.username}'

        elif action_type == 'delete':
            qs.delete()
            msg = f'تم حذف {count} خطر'

        else:
            return Response({'error': 'الإجراء غير معروف'}, status=400)

        try:
            from risks.models import AuditLog
            AuditLog.objects.create(
                user=request.user,
                action_type='update',
                object_type='risk',
                description=msg,
                new_values={'action': action_type, 'value': str(value), 'count': count, 'ids': list(ids)},
            )
        except Exception:
            pass

        return Response({'message': msg, 'count': count})

    def _can_edit_risk(self, user, risk):
        if user.is_staff:
            return True
        if hasattr(user, 'id') and risk.owner_primary_id == user.id:
            return True
        return False

    def _can_delete_risk(self, user, risk):
        if user.is_staff:
            return True
        return False
