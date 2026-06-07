"""
TPRM views — Vendors, Contracts, Assessments, Findings.

Endpoints:
    GET/POST          /api/vendors/
    GET/PUT/PATCH/DELETE /api/vendors/{id}/
    GET               /api/vendors/stats/
    GET/POST          /api/vendors/{id}/contracts/
    GET/POST          /api/vendors/{id}/assessments/
    POST              /api/vendor-assessments/{id}/findings/
    GET/POST          /api/vendor-contracts/       (flat)
    GET/POST          /api/vendor-assessments/     (flat)
    GET/POST          /api/vendor-findings/        (flat)
"""

from django.db.models import Count, Q
from django.utils import timezone

from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from ..models import (
    Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding,
)
from ..serializers import (
    VendorSerializer, VendorDetailSerializer,
    VendorContractSerializer,
    VendorAssessmentSerializer, VendorAssessmentFindingSerializer,
)
from ..permissions import VendorPermission


class VendorViewSet(viewsets.ModelViewSet):
    """
    CRUD for Vendor + nested convenience actions for a single vendor's
    contracts and assessments. Admin + grc_manager write, everyone else reads.
    """
    queryset = Vendor.objects.all().select_related('owner', 'created_by')
    permission_classes = [VendorPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'criticality', 'vendor_type', 'country', 'owner']
    search_fields = ['name', 'name_ar', 'legal_name', 'commercial_reg', 'primary_contact_name']
    ordering_fields = ['name', 'criticality', 'status', 'next_review_date', 'created_at', 'updated_at']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return VendorDetailSerializer
        return VendorSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    # ── /api/vendors/stats/ ───────────────────────────────────────────────────
    @action(detail=False, methods=['get'], url_path='stats')
    def stats(self, request):
        """Portfolio-wide TPRM metrics for the dashboard."""
        qs = self.get_queryset()
        today = timezone.now().date()

        by_status = dict(qs.values_list('status').annotate(n=Count('id')).values_list('status', 'n'))
        by_criticality = dict(
            qs.values_list('criticality').annotate(n=Count('id')).values_list('criticality', 'n')
        )
        by_type = dict(
            qs.values_list('vendor_type').annotate(n=Count('id')).values_list('vendor_type', 'n')
        )

        return Response({
            'total_vendors':         qs.count(),
            'active_vendors':        qs.filter(status='active').count(),
            'critical_vendors':      qs.filter(criticality='critical').count(),
            'high_risk_vendors':     qs.filter(criticality__in=('high', 'critical')).count(),
            'overdue_reviews':       qs.filter(next_review_date__lt=today).count(),
            'active_contracts':      VendorContract.objects.filter(
                Q(end_date__isnull=True) | Q(end_date__gte=today)
            ).count(),
            'open_findings':         VendorAssessmentFinding.objects.filter(
                status__in=('open', 'in_progress')
            ).count(),
            'assessments_in_progress': VendorAssessment.objects.filter(
                status__in=('draft', 'in_progress', 'submitted')
            ).count(),
            'expiring_contracts_30': VendorContract.objects.filter(
                end_date__gte=today,
                end_date__lte=today + timezone.timedelta(days=30),
            ).count(),
            'expiring_contracts_60': VendorContract.objects.filter(
                end_date__gte=today,
                end_date__lte=today + timezone.timedelta(days=60),
            ).count(),
            'expiring_contracts_90': VendorContract.objects.filter(
                end_date__gte=today,
                end_date__lte=today + timezone.timedelta(days=90),
            ).count(),
            'by_status':      by_status,
            'by_criticality': by_criticality,
            'by_type':        by_type,
        })

    # ── /api/vendors/{id}/contracts/ ──────────────────────────────────────────
    @action(detail=True, methods=['get', 'post'], url_path='contracts')
    def contracts(self, request, pk=None):
        vendor = self.get_object()
        if request.method == 'GET':
            qs = vendor.contracts.all()
            ser = VendorContractSerializer(qs, many=True)
            return Response(ser.data)

        # POST — nested create
        data = request.data.copy()
        data['vendor'] = vendor.id
        ser = VendorContractSerializer(data=data)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data, status=status.HTTP_201_CREATED)

    # ── /api/vendors/{id}/assessments/ ───────────────────────────────────────
    @action(detail=True, methods=['get', 'post'], url_path='assessments')
    def assessments(self, request, pk=None):
        vendor = self.get_object()
        if request.method == 'GET':
            qs = vendor.assessments.all().select_related('assessed_by', 'reviewed_by')
            ser = VendorAssessmentSerializer(qs, many=True)
            return Response(ser.data)

        # POST — nested create
        data = request.data.copy()
        data['vendor'] = vendor.id
        ser = VendorAssessmentSerializer(data=data)
        ser.is_valid(raise_exception=True)
        ser.save(assessed_by=request.user)
        return Response(ser.data, status=status.HTTP_201_CREATED)


class VendorContractViewSet(viewsets.ModelViewSet):
    queryset = VendorContract.objects.all().select_related('vendor')
    serializer_class = VendorContractSerializer
    permission_classes = [VendorPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['vendor', 'renewal_type', 'has_dpa', 'has_sla', 'currency']
    search_fields = ['contract_number', 'title', 'vendor__name']
    ordering_fields = ['start_date', 'end_date', 'annual_value', 'created_at']
    ordering = ['-start_date']


class VendorAssessmentViewSet(viewsets.ModelViewSet):
    queryset = VendorAssessment.objects.all().select_related('vendor', 'assessed_by', 'reviewed_by')
    serializer_class = VendorAssessmentSerializer
    permission_classes = [VendorPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['vendor', 'status', 'assessment_type', 'assessed_by']
    search_fields = ['vendor__name', 'findings_summary']
    ordering_fields = ['created_at', 'next_review_date', 'inherent_risk_score', 'residual_risk_score']
    ordering = ['-created_at']

    def perform_create(self, serializer):
        serializer.save(assessed_by=self.request.user)

    # ── /api/vendor-assessments/{id}/findings/ ────────────────────────────────
    @action(detail=True, methods=['get', 'post'], url_path='findings')
    def findings(self, request, pk=None):
        assessment = self.get_object()
        if request.method == 'GET':
            qs = assessment.findings.all()
            ser = VendorAssessmentFindingSerializer(qs, many=True)
            return Response(ser.data)

        data = request.data.copy()
        data['assessment'] = assessment.id
        ser = VendorAssessmentFindingSerializer(data=data)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data, status=status.HTTP_201_CREATED)

    # ── /api/vendor-assessments/{id}/submit-wizard/ ──────────────────────────
    @action(detail=True, methods=['post'], url_path='submit-wizard')
    def submit_wizard(self, request, pk=None):
        """Score a vendor assessment from the 15-question wizard.

        Accepts ``{"answers": {"q1": true, "q2": "restricted", ...}}``
        and returns the computed score, risk band, and auto-generated
        recommendations. Also persists the answers into
        ``questionnaire_responses`` and updates both the assessment's
        and the vendor's ``inherent_risk_score``.
        """
        assessment = self.get_object()
        answers = request.data.get('answers', {})

        if not isinstance(answers, dict) or not answers:
            return Response(
                {'detail': 'answers object is required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        score, breakdown, recommendations = _score_wizard(answers)
        band = _risk_band(score)

        assessment.questionnaire_responses = {
            'answers': answers,
            'breakdown': breakdown,
            'score': score,
            'band': band,
        }
        assessment.inherent_risk_score = score
        assessment.status = 'submitted'
        assessment.assessed_by = request.user
        assessment.assessed_at = timezone.now()
        assessment.save(update_fields=[
            'questionnaire_responses', 'inherent_risk_score',
            'status', 'assessed_by', 'assessed_at', 'updated_at',
        ])

        vendor = assessment.vendor
        vendor.inherent_risk_score = score
        vendor.save(update_fields=['inherent_risk_score', 'updated_at'])

        return Response({
            'score': score,
            'band': band,
            'breakdown': breakdown,
            'recommendations': recommendations,
        })


# ── Wizard scoring engine ────────────────────────────────────────────────────
# Each question has an ID, a max_points weight, and a scoring function that
# maps the answer value to a point tally. Higher = riskier.

WIZARD_QUESTIONS = {
    # ── Step 2: Service scope & data classification ──────────────────────────
    'processes_pii':       {'max': 10, 'score': lambda a: 10 if a else 0},
    'internal_network':    {'max': 8,  'score': lambda a: 8 if a else 0},
    'data_classification': {'max': 10, 'score': lambda a: {
        'public': 0, 'internal': 3, 'confidential': 7, 'restricted': 10,
    }.get(a, 0)},
    'data_volume':         {'max': 5,  'score': lambda a: {
        'none': 0, 'low': 1, 'medium': 3, 'high': 5,
    }.get(a, 0)},

    # ── Step 3: Security posture ─────────────────────────────────────────────
    'has_iso27001':        {'max': 10, 'score': lambda a: 0 if a else 10},
    'has_soc2':            {'max': 8,  'score': lambda a: 0 if a else 8},
    'recent_pentest':      {'max': 8,  'score': lambda a: 0 if a else 8},
    'has_ir_plan':         {'max': 7,  'score': lambda a: 0 if a else 7},
    'mfa_enabled':         {'max': 5,  'score': lambda a: 0 if a else 5},

    # ── Step 4: Continuity & contractual ─────────────────────────────────────
    'has_bcp':             {'max': 7,  'score': lambda a: 0 if a else 7},
    'has_sla':             {'max': 5,  'score': lambda a: 0 if a else 5},
    'has_dpa':             {'max': 7,  'score': lambda a: 0 if a else 7},
    'contract_duration':   {'max': 4,  'score': lambda a: {
        'short': 2, 'medium': 1, 'long': 4,
    }.get(a, 0)},
    'single_source':       {'max': 3,  'score': lambda a: 3 if a else 0},
    'subcontractors':      {'max': 3,  'score': lambda a: 3 if a else 0},
}

_MAX_TOTAL = sum(q['max'] for q in WIZARD_QUESTIONS.values())  # 100


def _score_wizard(answers: dict) -> tuple:
    """Return (total_score, breakdown_dict, recommendations_list)."""
    breakdown = {}
    total = 0
    for qid, q in WIZARD_QUESTIONS.items():
        raw = answers.get(qid)
        points = q['score'](raw) if raw is not None else 0
        breakdown[qid] = {'answer': raw, 'points': points, 'max': q['max']}
        total += points

    score = round(total / _MAX_TOTAL * 100) if _MAX_TOTAL else 0

    recs = []
    if answers.get('processes_pii') and not answers.get('has_dpa'):
        recs.append('DPA is required when processing personal data.')
    if not answers.get('has_iso27001') and not answers.get('has_soc2'):
        recs.append('Require the vendor to obtain ISO 27001 or SOC 2 certification.')
    if not answers.get('recent_pentest'):
        recs.append('Request a penetration test report from the last 12 months.')
    if not answers.get('has_ir_plan'):
        recs.append('Verify the vendor has a documented incident response plan.')
    if not answers.get('has_bcp'):
        recs.append('Require a business continuity plan before onboarding.')
    if not answers.get('mfa_enabled'):
        recs.append('Require multi-factor authentication on all access points.')
    if answers.get('internal_network') and not answers.get('has_iso27001'):
        recs.append('Vendors with internal network access must hold ISO 27001.')
    if answers.get('subcontractors'):
        recs.append('Perform due diligence on subcontractors with access to data.')
    if answers.get('data_classification') in ('confidential', 'restricted') and not answers.get('has_dpa'):
        recs.append('Confidential/restricted data mandates a signed DPA.')

    return score, breakdown, recs


def _risk_band(score: int) -> str:
    if score >= 80:
        return 'critical'
    if score >= 60:
        return 'high'
    if score >= 40:
        return 'medium'
    return 'low'


class VendorFindingViewSet(viewsets.ModelViewSet):
    queryset = VendorAssessmentFinding.objects.all().select_related('assessment', 'assessment__vendor')
    serializer_class = VendorAssessmentFindingSerializer
    permission_classes = [VendorPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['assessment', 'assessment__vendor', 'severity', 'status']
    search_fields = ['title', 'description', 'recommendation']
    ordering_fields = ['severity', 'status', 'due_date', 'created_at']
    ordering = ['-created_at']
