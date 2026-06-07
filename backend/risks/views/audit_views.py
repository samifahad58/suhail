"""
Audit Views — سهيل GRC Platform

ViewSets for AuditPlan, AuditExecution, AuditFinding, AuditEvidence,
NonConformity, AuditChecklistItem, EvidenceRequest management,
plus AuditDashboardView for aggregate statistics.
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiTypes
from django.db.models import Count
from django.http import FileResponse
from django.utils import timezone

from risks.models import (
    AuditPlan, AuditExecution, AuditFinding,
    AuditEvidence, NonConformity,
    AuditChecklistItem, EvidenceRequest,
    ComplianceControl,
)
from risks.permissions import AuditPermission, EvidencePermission
from risks.serializers import (
    AuditPlanSerializer, AuditPlanListSerializer,
    AuditExecutionSerializer,
    AuditFindingSerializer, AuditFindingListSerializer,
    AuditEvidenceSerializer,
    NonConformitySerializer,
    AuditChecklistItemSerializer,
    EvidenceRequestSerializer,
)


class AuditPlanViewSet(viewsets.ModelViewSet):
    """
    CRUD لخطط التدقيق
    GET  /api/audits/plans/
    POST /api/audits/plans/
    GET  /api/audits/plans/{id}/
    PATCH /api/audits/plans/{id}/
    DELETE /api/audits/plans/{id}/
    PATCH /api/audits/plans/{id}/update-status/
    """
    permission_classes = [IsAuthenticated, AuditPermission]
    pagination_class = None

    def get_queryset(self):
        return AuditPlan.objects.select_related(
            'framework', 'lead_auditor', 'created_by'
        ).prefetch_related(
            'team_members', 'executions'
        ).annotate(
            findings_count=Count('findings', distinct=True),
        )

    def get_serializer_class(self):
        if self.action == 'list':
            return AuditPlanListSerializer
        return AuditPlanSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """PATCH /api/audits/plans/{id}/update-status/"""
        plan = self.get_object()
        new_status = request.data.get('status')

        if not new_status:
            return Response(
                {'error': 'الحالة مطلوبة'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        valid_statuses = dict(AuditPlan.STATUS_CHOICES).keys()
        if new_status not in valid_statuses:
            return Response(
                {'error': f'حالة غير صالحة. القيم المسموحة: {list(valid_statuses)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan.status = new_status
        plan.save(update_fields=['status', 'updated_at'])
        serializer = self.get_serializer(plan)
        return Response(serializer.data)


class AuditExecutionViewSet(viewsets.ModelViewSet):
    """
    CRUD لتنفيذ التدقيق
    GET /api/audits/executions/
    GET /api/audits/executions/?audit_plan={id}
    """
    permission_classes = [IsAuthenticated, AuditPermission]
    serializer_class = AuditExecutionSerializer
    pagination_class = None

    def get_queryset(self):
        qs = AuditExecution.objects.select_related('audit_plan', 'control', 'auditor')
        audit_plan_id = self.request.query_params.get('audit_plan')
        if audit_plan_id:
            qs = qs.filter(audit_plan_id=audit_plan_id)
        return qs


class AuditFindingViewSet(viewsets.ModelViewSet):
    """
    CRUD لملاحظات التدقيق
    GET /api/audits/findings/
    GET /api/audits/findings/?audit_plan={id}&severity=critical&status=open
    """
    permission_classes = [IsAuthenticated, AuditPermission]
    pagination_class = None

    def get_queryset(self):
        # control_ref_cc is selected so listing AuditFindings doesn't trip
        # per-row queries in `control_label`.
        qs = AuditFinding.objects.select_related(
            'audit_plan', 'owner', 'control_ref_cc', 'created_by'
        ).prefetch_related('evidences', 'non_conformity')

        audit_plan_id = self.request.query_params.get('audit_plan')
        if audit_plan_id:
            qs = qs.filter(audit_plan_id=audit_plan_id)

        severity = self.request.query_params.get('severity')
        if severity:
            qs = qs.filter(severity=severity)

        finding_status = self.request.query_params.get('status')
        if finding_status:
            qs = qs.filter(status=finding_status)

        user = self.request.user
        user_role = getattr(user, 'role', None)
        if user_role == 'risk_owner' and not user.is_superuser and not user.is_staff:
            qs = qs.filter(owner=user)

        return qs

    def get_serializer_class(self):
        if self.action == 'list':
            return AuditFindingListSerializer
        return AuditFindingSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'], url_path='convert-to-risk')
    def convert_to_risk(self, request, pk=None):
        """
        POST /api/audits/findings/{id}/convert-to-risk/
        Creates a RiskRegister entry from this finding, stores the new risk id.
        """
        finding = self.get_object()

        if finding.converted_risk_id:
            return Response(
                {'detail': 'تم تحويل هذه الملاحظة مسبقاً', 'risk_id': finding.converted_risk_id},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Severity → likelihood/impact mapping
        SEVERITY_MAP = {
            'critical':    {'likelihood': 5, 'impact': 5},
            'major':       {'likelihood': 4, 'impact': 4},
            'minor':       {'likelihood': 3, 'impact': 3},
            'observation': {'likelihood': 2, 'impact': 2},
            'opportunity': {'likelihood': 1, 'impact': 1},
        }
        scores = SEVERITY_MAP.get(finding.severity, {'likelihood': 3, 'impact': 3})

        from risks.models import RiskRegister
        risk = RiskRegister.objects.create(
            risk_title=finding.title,
            description=finding.description or '',
            source='audit_finding',
            inherent_likelihood_id=scores['likelihood'],
            inherent_impact_id=scores['impact'],
            owner_primary=finding.owner,
            due_date=finding.due_date,
            implementation_status='Open',
        )

        finding.converted_risk_id = risk.id
        finding.save(update_fields=['converted_risk_id'])

        return Response(
            {'detail': 'تم إنشاء الخطر بنجاح', 'risk_id': risk.id},
            status=status.HTTP_201_CREATED,
        )


class AuditEvidenceViewSet(viewsets.ModelViewSet):
    """
    CRUD لأدلة التدقيق مع دعم رفع الملفات
    POST /api/audits/evidence/ (multipart/form-data)
    GET  /api/audits/evidence/{id}/download/
    """
    permission_classes = [IsAuthenticated, EvidencePermission]
    serializer_class = AuditEvidenceSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = None

    def get_queryset(self):
        qs = AuditEvidence.objects.select_related('finding', 'uploaded_by')
        finding_id = self.request.query_params.get('finding')
        if finding_id:
            qs = qs.filter(finding_id=finding_id)
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def perform_create(self, serializer):
        file = self.request.FILES.get('file')
        file_name = file.name if file else serializer.validated_data.get('file_name', '')
        serializer.save(uploaded_by=self.request.user, file_name=file_name)

    @action(detail=True, methods=['get'], url_path='download')
    def download(self, request, pk=None):
        """GET /api/audits/evidence/{id}/download/ — تحميل الملف"""
        evidence = self.get_object()
        try:
            response = FileResponse(
                evidence.file.open('rb'),
                content_type='application/octet-stream',
            )
            response['Content-Disposition'] = (
                f'attachment; filename="{evidence.file_name}"'
            )
            return response
        except (FileNotFoundError, OSError):
            return Response(
                {'error': 'الملف غير موجود على الخادم'},
                status=status.HTTP_404_NOT_FOUND,
            )


class NonConformityViewSet(viewsets.ModelViewSet):
    """
    CRUD لحالات عدم المطابقة
    GET /api/audits/non-conformities/
    GET /api/audits/non-conformities/?finding={id}&status=identified
    """
    permission_classes = [IsAuthenticated, AuditPermission]
    serializer_class = NonConformitySerializer
    pagination_class = None

    def get_queryset(self):
        qs = NonConformity.objects.select_related('finding', 'responsible', 'verified_by')

        finding_id = self.request.query_params.get('finding')
        if finding_id:
            qs = qs.filter(finding_id=finding_id)

        nc_status = self.request.query_params.get('status')
        if nc_status:
            qs = qs.filter(status=nc_status)

        return qs


@extend_schema_view(list=extend_schema(responses={200: OpenApiTypes.OBJECT}))
class AuditDashboardView(viewsets.ViewSet):
    """
    GET /api/audits/dashboard/ — إحصائيات التدقيق
    """
    permission_classes = [IsAuthenticated]

    def list(self, request):
        now = timezone.now().date()

        plans = AuditPlan.objects.all()
        plans_by_status = {
            key: plans.filter(status=key).count()
            for key, _ in AuditPlan.STATUS_CHOICES
        }

        findings = AuditFinding.objects.all()
        findings_by_severity = {
            key: findings.filter(severity=key).count()
            for key, _ in AuditFinding.SEVERITY_CHOICES
        }
        findings_by_status = {
            key: findings.filter(status=key).count()
            for key, _ in AuditFinding.STATUS_CHOICES
        }

        overdue_findings = findings.filter(
            due_date__lt=now,
            status__in=['open', 'in_progress'],
        ).count()

        open_nc = NonConformity.objects.exclude(status__in=['verified', 'closed']).count()

        return Response({
            'total_plans': plans.count(),
            'plans_by_status': plans_by_status,
            'total_findings': findings.count(),
            'findings_by_severity': findings_by_severity,
            'findings_by_status': findings_by_status,
            'overdue_findings': overdue_findings,
            'open_non_conformities': open_nc,
            'active_plans_count': plans.filter(status='in_progress').count(),
        })


class AuditChecklistItemViewSet(viewsets.ModelViewSet):
    """
    CRUD لبنود checklist التدقيق
    GET /api/audit-checklist/?execution={id}
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AuditChecklistItemSerializer
    pagination_class = None

    def get_queryset(self):
        qs = AuditChecklistItem.objects.select_related('control', 'assessed_by', 'execution')
        execution_id = self.request.query_params.get('execution')
        if execution_id:
            qs = qs.filter(execution_id=execution_id)
        domain = self.request.query_params.get('domain')
        if domain:
            qs = qs.filter(domain=domain)
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_update(self, serializer):
        if 'status' in serializer.validated_data and serializer.validated_data['status'] != 'not_assessed':
            serializer.save(assessed_by=self.request.user, assessed_at=timezone.now())
        else:
            serializer.save()

    @action(detail=False, methods=['post'], url_path='generate-from-framework')
    def generate_from_framework(self, request):
        """POST /api/audit-checklist/generate-from-framework/"""
        execution_id = request.data.get('execution_id')
        framework_id = request.data.get('framework_id')
        if not execution_id or not framework_id:
            return Response({'error': 'execution_id و framework_id مطلوبين'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            execution = AuditExecution.objects.get(id=execution_id)
        except AuditExecution.DoesNotExist:
            return Response({'error': 'التنفيذ غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        existing = AuditChecklistItem.objects.filter(execution=execution).count()
        if existing > 0:
            return Response({
                'error': f'يوجد {existing} بند بالفعل. احذفها أولاً لإعادة التوليد.',
                'existing_count': existing,
            }, status=status.HTTP_400_BAD_REQUEST)

        # Generates AuditChecklistItem rows from ComplianceControl (canonical
        # for all 11 frameworks). Writes the `control_cc` FK.
        controls = (
            ComplianceControl.objects
            .filter(framework_id=framework_id)
            .select_related('subdomain__domain')
            .order_by('code')
        )
        if not controls.exists():
            return Response({'error': 'لا توجد ضوابط في هذا الإطار'}, status=status.HTTP_404_NOT_FOUND)

        items = []
        for i, ctrl in enumerate(controls):
            domain_name = ''
            if ctrl.subdomain and ctrl.subdomain.domain:
                domain_name = ctrl.subdomain.domain.name_en or ctrl.subdomain.domain.name_ar or ''
            items.append(AuditChecklistItem(
                execution=execution,
                control_cc=ctrl,
                control_ref=ctrl.code or str(ctrl.id),
                control_name=ctrl.name_en or ctrl.name_ar or '',
                domain=domain_name,
                order=i,
            ))
        AuditChecklistItem.objects.bulk_create(items)
        return Response({'message': f'تم توليد {len(items)} بند من الإطار', 'count': len(items)})

    @action(detail=False, methods=['post'], url_path='bulk-update')
    def bulk_update_items(self, request):
        """POST /api/audit-checklist/bulk-update/"""
        items_data = request.data.get('items', [])
        updated = 0
        for item_data in items_data:
            try:
                item = AuditChecklistItem.objects.get(id=item_data.get('id'))
                if 'status' in item_data:
                    item.status = item_data['status']
                    if item_data['status'] != 'not_assessed':
                        item.assessed_by = request.user
                        item.assessed_at = timezone.now()
                if 'notes' in item_data:
                    item.notes = item_data['notes']
                item.save()
                updated += 1
            except AuditChecklistItem.DoesNotExist:
                continue
        return Response({'updated': updated})

    @action(detail=False, methods=['get'], url_path='progress')
    def progress(self, request):
        """GET /api/audit-checklist/progress/?execution={id}"""
        execution_id = request.query_params.get('execution')
        if not execution_id:
            return Response({'error': 'execution مطلوب'}, status=status.HTTP_400_BAD_REQUEST)

        qs = AuditChecklistItem.objects.filter(execution_id=execution_id)
        total = qs.count()
        if total == 0:
            return Response({'total': 0, 'assessed': 0, 'progress_pct': 0, 'by_status': {}, 'by_domain': []})

        assessed = qs.exclude(status='not_assessed').count()
        by_status = {}
        for choice_key, _ in AuditChecklistItem.STATUS_CHOICES:
            by_status[choice_key] = qs.filter(status=choice_key).count()

        domains = qs.values('domain').distinct()
        by_domain = []
        for d in domains:
            domain_name = d['domain'] or 'غير مصنف'
            domain_qs = qs.filter(domain=d['domain'])
            domain_total = domain_qs.count()
            domain_assessed = domain_qs.exclude(status='not_assessed').count()
            by_domain.append({
                'domain': domain_name,
                'total': domain_total,
                'assessed': domain_assessed,
                'progress_pct': round(domain_assessed / domain_total * 100) if domain_total > 0 else 0,
            })

        return Response({
            'total': total,
            'assessed': assessed,
            'progress_pct': round(assessed / total * 100),
            'by_status': by_status,
            'by_domain': by_domain,
        })


class EvidenceRequestViewSet(viewsets.ModelViewSet):
    """
    CRUD لطلبات الأدلة
    GET /api/evidence-requests/?execution={id}
    """
    permission_classes = [IsAuthenticated]
    serializer_class = EvidenceRequestSerializer
    pagination_class = None

    def get_queryset(self):
        qs = EvidenceRequest.objects.select_related(
            'execution', 'checklist_item', 'requested_from', 'requested_by', 'department'
        )
        execution_id = self.request.query_params.get('execution')
        if execution_id:
            qs = qs.filter(execution_id=execution_id)
        my_requests = self.request.query_params.get('assigned_to_me')
        if my_requests == 'true':
            qs = qs.filter(requested_from=self.request.user)
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        serializer.save(requested_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='respond')
    def respond(self, request, pk=None):
        """PATCH /api/evidence-requests/{id}/respond/"""
        evidence_request = self.get_object()
        new_status = request.data.get('status')
        notes = request.data.get('response_notes', '')
        if new_status:
            evidence_request.status = new_status
        if notes:
            evidence_request.response_notes = notes
        evidence_request.save()
        return Response(self.get_serializer(evidence_request).data)

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """GET /api/evidence-requests/dashboard/?execution={id}"""
        qs = self.get_queryset()
        total = qs.count()
        pending = qs.filter(status='pending').count()
        submitted = qs.filter(status='submitted').count()
        accepted = qs.filter(status='accepted').count()
        overdue = qs.filter(status='pending', due_date__lt=timezone.now().date()).count()
        return Response({
            'total': total, 'pending': pending, 'submitted': submitted,
            'accepted': accepted, 'overdue': overdue,
        })
