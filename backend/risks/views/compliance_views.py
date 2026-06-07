"""
Compliance views — Legislator, ComplianceFramework, ComplianceDomain,
ComplianceSubdomain, ComplianceControl, Evidence.
"""

import os
from django.utils import timezone
from rest_framework import viewsets, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiTypes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.http import FileResponse, Http404
from django_filters.rest_framework import DjangoFilterBackend

from ..models import (
    Legislator, ComplianceFramework,
    ComplianceDomain, ComplianceSubdomain, ComplianceControl,
    Evidence, ControlEvidence,
)
from ..serializers import (
    LegislatorSerializer, ComplianceFrameworkSerializer,
    ComplianceDomainSerializer, ComplianceSubdomainSerializer,
    ComplianceControlSerializer, FrameworkDetailSerializer,
    EvidenceSerializer, ControlEvidenceLinkSerializer,
)
from ..permissions import CanReadRisk, CanWriteRisk, CanManageEvidence


class LegislatorViewSet(viewsets.ModelViewSet):
    """ViewSet for Legislators (regulatory bodies that issue frameworks)"""
    queryset = Legislator.objects.all()
    serializer_class = LegislatorSerializer
    pagination_class = None
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'full_name', 'country']
    ordering_fields = ['name', 'country']
    ordering = ['name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAuthenticated, CanWriteRisk]
        else:
            permission_classes = [IsAuthenticated, CanReadRisk]
        return [permission() for permission in permission_classes]


class ComplianceFrameworkViewSet(viewsets.ModelViewSet):
    """ViewSet for Compliance Frameworks"""
    queryset = ComplianceFramework.objects.select_related('legislator').all()
    serializer_class = ComplianceFrameworkSerializer
    pagination_class = None  # Return all frameworks — small reference list
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['framework_type', 'is_active', 'legislator']
    search_fields = ['name', 'description', 'issuer', 'legislator__name']
    ordering_fields = ['name', 'created_at', 'updated_at']
    ordering = ['name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAuthenticated, CanWriteRisk]
        else:
            permission_classes = [IsAuthenticated, CanReadRisk]
        return [permission() for permission in permission_classes]


# ── Compliance evidence repository (new) ──────────────────────────────────────


class EvidenceViewSet(viewsets.ModelViewSet):
    """
    CRUD for the Evidence repository. Soft-delete on destroy.

    Note: registered at /api/compliance-evidence/ — chose this URL because
    /api/evidence/ is already taken by the risk-side EvidenceFileViewSet.

    Endpoints:
      GET    /api/compliance-evidence/              — list active evidence
      GET    /api/compliance-evidence/{id}/         — retrieve
      POST   /api/compliance-evidence/              — create (multipart upload)
      PATCH  /api/compliance-evidence/{id}/         — partial update
      DELETE /api/compliance-evidence/{id}/         — soft-delete
      GET    /api/compliance-evidence/{id}/download/— stream file
      GET    /api/compliance-evidence/{id}/usage/   — list controls + frameworks using this evidence
      POST   /api/compliance-evidence/{id}/review/  — mark reviewed by current user
    """
    serializer_class = EvidenceSerializer
    parser_classes = [MultiPartParser, FormParser]
    # 25-per-page (PageNumberPagination is the project default — declared globally).
    # The list endpoint paginates; retrieve/usage/download/review are unaffected.
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = ['uploaded_by']
    ordering_fields = ['uploaded_at', 'updated_at', 'valid_until', 'last_reviewed_at']
    ordering = ['-uploaded_at']
    search_fields = ['file_name', 'description']

    # Reads (list / retrieve / download / usage) — any authenticated user.
    # Writes (create / update / destroy / review / bulk_link) — evidence managers.
    def get_permissions(self):
        write_actions = {'create', 'update', 'partial_update', 'destroy', 'review', 'bulk_link'}
        if self.action in write_actions:
            return [IsAuthenticated(), CanManageEvidence()]
        return [IsAuthenticated()]

    def get_queryset(self):
        """
        Filter parameters supported on the list endpoint:

          freshness     CSV (fresh,expiring_soon,needs_review,expired)
                        — post-evaluated against the property since it
                        depends on `now()` and would require a recomputed
                        column to express in raw SQL.
          uploaded_by   FK id
          framework     ComplianceFramework id — keeps results to evidence
                        linked to at least one control within that framework.
          has_controls  linked | orphan
          date_from     ISO date — filter by uploaded_at >= date
          date_to       ISO date — filter by uploaded_at <= date
          search        icontains on file_name + description (built-in)
        """
        from django.db.models import Count, Q

        qs = (
            Evidence.objects
            .select_related('uploaded_by', 'last_reviewed_by')
            .annotate(_prefetched_links_count=Count('control_links', distinct=True))
        )

        params = self.request.query_params

        # framework — evidence linked to any control in that framework
        framework_id = params.get('framework')
        if framework_id:
            qs = qs.filter(control_links__control__framework_id=framework_id).distinct()

        # has_controls
        has_controls = (params.get('has_controls') or '').lower()
        if has_controls == 'orphan':
            qs = qs.filter(_prefetched_links_count=0)
        elif has_controls == 'linked':
            qs = qs.filter(_prefetched_links_count__gt=0)

        # date range
        date_from = params.get('date_from')
        date_to = params.get('date_to')
        if date_from:
            qs = qs.filter(uploaded_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(uploaded_at__date__lte=date_to)

        # freshness CSV — computed property, filter in Python by materialising
        # the queryset only after the DB-level filters have shrunk it.
        freshness_csv = params.get('freshness')
        if freshness_csv:
            wanted = {v.strip() for v in freshness_csv.split(',') if v.strip()}
            if wanted:
                ids = [e.id for e in qs if e.freshness_status in wanted]
                qs = Evidence.objects.filter(pk__in=ids).select_related(
                    'uploaded_by', 'last_reviewed_by',
                ).annotate(_prefetched_links_count=Count('control_links', distinct=True))

        return qs

    def perform_create(self, serializer):
        file_obj = self.request.FILES.get('file')
        file_name = file_obj.name if file_obj else ''
        serializer.save(uploaded_by=self.request.user, file_name=file_name)

    def perform_destroy(self, instance):
        """Soft delete — preserves audit trail and existing links."""
        instance.is_deleted = True
        instance.deleted_at = timezone.now()
        instance.save(update_fields=['is_deleted', 'deleted_at'])

    @action(detail=True, methods=['get'], url_path='download')
    def download(self, request, pk=None):
        evidence = self.get_object()
        try:
            file_handle = evidence.file.open('rb')
        except (FileNotFoundError, ValueError):
            raise Http404("File not found.")
        mime = _guess_mime(evidence.file_name)
        response = FileResponse(file_handle, content_type=mime)
        response['Content-Disposition'] = f'attachment; filename="{evidence.file_name}"'
        return response

    @action(detail=True, methods=['get'], url_path='usage')
    def usage(self, request, pk=None):
        """
        Returns every ComplianceControl + ComplianceFramework that uses this
        evidence. Used by the evidence repo's "Usage" badge / tree modal.
        """
        evidence = self.get_object()
        links = (
            ControlEvidence.objects
            .filter(evidence=evidence)
            .select_related(
                'control', 'control__framework', 'control__subdomain__domain',
            )
            .order_by('control__framework__name', 'control__code')
        )

        controls = []
        frameworks_seen = {}
        for link in links:
            ctrl = link.control
            fw = ctrl.framework
            controls.append({
                'control_id': ctrl.id,
                'control_code': ctrl.code,
                'control_name_en': ctrl.name_en,
                'control_name_ar': ctrl.name_ar,
                'framework_id': fw.id,
                'framework_name': fw.name,
                'framework_type': fw.framework_type,
                'is_primary': link.is_primary,
                'linked_at': link.linked_at,
            })
            frameworks_seen[fw.id] = {
                'id': fw.id,
                'name': fw.name,
                'framework_type': fw.framework_type,
            }

        return Response({
            'evidence_id': evidence.id,
            'controls': controls,
            'frameworks': list(frameworks_seen.values()),
            'controls_count': len(controls),
            'frameworks_count': len(frameworks_seen),
        })

    @action(detail=True, methods=['post'], url_path='review')
    def review(self, request, pk=None):
        """Mark evidence as reviewed by the current user — one click."""
        evidence = self.get_object()
        evidence.last_reviewed_at = timezone.now()
        evidence.last_reviewed_by = request.user
        evidence.save(update_fields=['last_reviewed_at', 'last_reviewed_by', 'updated_at'])
        return Response(EvidenceSerializer(evidence, context={'request': request}).data)

    @action(
        detail=False, methods=['post'], url_path='bulk-link',
        parser_classes=[JSONParser],
    )
    def bulk_link(self, request):
        """
        POST /api/compliance-evidence/bulk-link/

        Body: { control_ids: [int...], evidence_ids: [int...] }

        Creates the full cross-product of links in a single round-trip using
        bulk_create(ignore_conflicts=True). Skips existing links silently.
        """
        control_ids = request.data.get('control_ids') or []
        evidence_ids = request.data.get('evidence_ids') or []
        if not isinstance(control_ids, list) or not control_ids:
            return Response({'detail': 'control_ids must be a non-empty list.'}, status=400)
        if not isinstance(evidence_ids, list) or not evidence_ids:
            return Response({'detail': 'evidence_ids must be a non-empty list.'}, status=400)

        valid_control_ids = set(
            ComplianceControl.objects.filter(pk__in=control_ids).values_list('pk', flat=True)
        )
        valid_evidence_ids = set(
            Evidence.objects.filter(pk__in=evidence_ids).values_list('pk', flat=True)
        )

        before = ControlEvidence.objects.filter(
            control_id__in=valid_control_ids,
            evidence_id__in=valid_evidence_ids,
        ).count()

        rows = [
            ControlEvidence(
                control_id=cid, evidence_id=eid,
                linked_by=request.user, is_primary=False,
            )
            for cid in valid_control_ids
            for eid in valid_evidence_ids
        ]
        ControlEvidence.objects.bulk_create(rows, ignore_conflicts=True)

        after = ControlEvidence.objects.filter(
            control_id__in=valid_control_ids,
            evidence_id__in=valid_evidence_ids,
        ).count()

        return Response({
            'attempted': len(rows),
            'created': after - before,
            'already_linked': len(rows) - (after - before),
            'controls_targeted': len(valid_control_ids),
            'evidence_targeted': len(valid_evidence_ids),
            'invalid_control_ids': [cid for cid in control_ids if cid not in valid_control_ids],
            'invalid_evidence_ids': [eid for eid in evidence_ids if eid not in valid_evidence_ids],
        }, status=201)


# ── Per-control evidence linking (nested endpoints) ───────────────────────────


class ComplianceControlEvidenceView(APIView):
    """
    Nested endpoints under /api/compliance-controls/{control_id}/evidence/.

    GET                    — list evidence linked to this control
    POST .../link/         — link existing evidence IDs to this control
    POST .../upload/       — upload a new evidence file and link it
    DELETE .../{evidence_id}/ — unlink one evidence (does NOT delete the repo entry)
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def _get_control(self, control_id):
        try:
            return ComplianceControl.objects.select_related('framework').get(pk=control_id)
        except ComplianceControl.DoesNotExist:
            raise Http404("Control not found.")

    def get(self, request, control_id):
        control = self._get_control(control_id)
        links = (
            ControlEvidence.objects
            .filter(control=control, evidence__is_deleted=False)
            .select_related('evidence', 'evidence__uploaded_by',
                            'evidence__last_reviewed_by', 'linked_by')
            .order_by('-is_primary', '-linked_at')
        )
        serializer = ControlEvidenceLinkSerializer(
            links, many=True, context={'request': request}
        )
        return Response(serializer.data)

    def post(self, request, control_id):
        """Generic POST is not allowed — use /link/ or /upload/ sub-routes."""
        return Response(
            {'detail': 'Use /link/ to link existing evidence or /upload/ to upload new.'},
            status=405,
        )


class ComplianceControlEvidenceLinkView(APIView):
    """POST /api/compliance-controls/{control_id}/evidence/link/ — body: {evidence_ids: [...], is_primary?, notes?}"""
    permission_classes = [IsAuthenticated, CanManageEvidence]

    def post(self, request, control_id):
        try:
            control = ComplianceControl.objects.get(pk=control_id)
        except ComplianceControl.DoesNotExist:
            raise Http404("Control not found.")

        evidence_ids = request.data.get('evidence_ids') or []
        if not isinstance(evidence_ids, list) or not evidence_ids:
            return Response({'detail': 'evidence_ids must be a non-empty list.'}, status=400)

        is_primary = bool(request.data.get('is_primary', False))
        notes = request.data.get('notes', '') or ''

        evidence_qs = Evidence.objects.filter(pk__in=evidence_ids)
        valid_ids = set(evidence_qs.values_list('pk', flat=True))
        missing = [eid for eid in evidence_ids if eid not in valid_ids]

        created = []
        skipped = []
        for ev in evidence_qs:
            link, was_created = ControlEvidence.objects.get_or_create(
                control=control,
                evidence=ev,
                defaults={
                    'linked_by': request.user,
                    'is_primary': is_primary,
                    'notes': notes,
                },
            )
            (created if was_created else skipped).append(ev.pk)

        return Response({
            'control_id': control.id,
            'linked': created,
            'already_linked': skipped,
            'not_found': missing,
        }, status=201 if created else 200)


class ComplianceControlEvidenceUploadView(APIView):
    """POST /api/compliance-controls/{control_id}/evidence/upload/ — multipart, file + optional valid_until / description / is_primary."""
    permission_classes = [IsAuthenticated, CanManageEvidence]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, control_id):
        try:
            control = ComplianceControl.objects.get(pk=control_id)
        except ComplianceControl.DoesNotExist:
            raise Http404("Control not found.")

        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({'detail': 'file is required.'}, status=400)

        valid_until = request.data.get('valid_until') or None
        description = request.data.get('description', '') or ''
        is_primary = bool(request.data.get('is_primary', False))

        ev_serializer = EvidenceSerializer(
            data={
                'file': file_obj,
                'description': description,
                'valid_until': valid_until,
            },
            context={'request': request},
        )
        ev_serializer.is_valid(raise_exception=True)
        evidence = ev_serializer.save(uploaded_by=request.user, file_name=file_obj.name)

        ControlEvidence.objects.create(
            control=control,
            evidence=evidence,
            linked_by=request.user,
            is_primary=is_primary,
        )

        return Response(
            EvidenceSerializer(evidence, context={'request': request}).data,
            status=201,
        )


class ComplianceControlEvidenceUnlinkView(APIView):
    """DELETE /api/compliance-controls/{control_id}/evidence/{evidence_id}/ — removes link only, evidence stays in repo."""
    permission_classes = [IsAuthenticated, CanManageEvidence]

    def delete(self, request, control_id, evidence_id):
        deleted, _ = ControlEvidence.objects.filter(
            control_id=control_id, evidence_id=evidence_id,
        ).delete()
        if not deleted:
            raise Http404("Link not found.")
        return Response(status=204)


# Bulk link is implemented as @action on EvidenceViewSet — keeps it under
# the same router URL space and avoids colliding with /<pk>/ patterns.


def _guess_mime(file_name):
    """Return a basic MIME type from the file extension."""
    import mimetypes
    mime, _ = mimetypes.guess_type(file_name or '')
    return mime or 'application/octet-stream'


# ── ECC-2024 Domain / Subdomain / Control views ───────────────────────────────

class ComplianceDomainViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only list + detail of compliance domains.
    GET /api/compliance-domains/                → all domains
    GET /api/compliance-domains/?framework=<id> → domains for one framework
    """
    serializer_class = ComplianceDomainSerializer
    pagination_class = None
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['framework']
    ordering = ['order', 'code']

    def get_queryset(self):
        return ComplianceDomain.objects.prefetch_related(
            'subdomains'
        ).select_related('framework').all()


class ComplianceSubdomainViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only list of subdomains.
    GET /api/compliance-subdomains/?domain=<id>
    """
    serializer_class = ComplianceSubdomainSerializer
    pagination_class = None
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['domain', 'domain__framework']
    ordering = ['order', 'code']

    def get_queryset(self):
        return ComplianceSubdomain.objects.select_related('domain', 'domain__framework').all()


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class ControlListView(APIView):
    """
    GET /api/ecc-controls/ — all controls with optional filters:
    ?framework=<id>&subdomain=<id>&compliance_status=<x>&priority=<x>
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.db.models import Prefetch
        qs = ComplianceControl.objects.select_related(
            'subdomain', 'subdomain__domain', 'subdomain__domain__framework', 'framework'
        ).prefetch_related(
            Prefetch(
                'evidence_links',
                queryset=ControlEvidence.objects.select_related('evidence').filter(
                    evidence__is_deleted=False
                ),
            ),
        )
        framework_id    = request.query_params.get('framework')
        subdomain_id    = request.query_params.get('subdomain')
        status_filter   = request.query_params.get('compliance_status')
        priority_filter = request.query_params.get('priority')

        if framework_id:
            qs = qs.filter(framework_id=framework_id)
        if subdomain_id:
            qs = qs.filter(subdomain_id=subdomain_id)
        if status_filter:
            qs = qs.filter(compliance_status=status_filter)
        if priority_filter:
            qs = qs.filter(priority=priority_filter)

        return Response(ComplianceControlSerializer(qs, many=True).data)


class ControlUpdateView(APIView):
    """
    PATCH /api/ecc-controls/<id>/ — update compliance_status, priority, notes, evidence
    """
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def patch(self, request, pk):
        try:
            ctrl = ComplianceControl.objects.get(pk=pk)
        except ComplianceControl.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        allowed = {'compliance_status', 'priority', 'notes', 'evidence', 'updated_by'}
        data = {k: v for k, v in request.data.items() if k in allowed}
        if 'updated_by' not in data:
            data['updated_by'] = request.user.get_full_name() or request.user.username

        serializer = ComplianceControlSerializer(ctrl, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class FrameworkDetailView(APIView):
    """
    GET /api/ecc-frameworks/<pk>/ — full domain→subdomain→control hierarchy
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            fw = ComplianceFramework.objects.get(pk=pk)
        except ComplianceFramework.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)
        return Response(FrameworkDetailSerializer(fw).data)


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class ComplianceStatsView(APIView):
    """
    GET /api/ecc-stats/?framework=<id> — aggregate compliance stats
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        framework_id = request.query_params.get('framework')
        qs = ComplianceControl.objects.all()
        if framework_id:
            qs = qs.filter(framework_id=framework_id)

        from ..compliance_math import calculate_compliance_rate
        total         = qs.count()
        compliant     = qs.filter(compliance_status='compliant').count()
        partial       = qs.filter(compliance_status='partial').count()
        not_compliant = qs.filter(compliance_status='not_compliant').count()
        rate = calculate_compliance_rate(
            compliant=compliant, partial=partial, non_compliant=not_compliant,
        )
        return Response({
            'total_controls':        total,
            'compliant_count':       compliant,
            'partial_count':         partial,
            'not_compliant_count':   not_compliant,
            'compliance_percentage': rate if rate is not None else 0,
        })


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class ComplianceControlSoAView(APIView):
    """
    GET /api/compliance-controls/soa/?framework=<id>

    Statement of Applicability built from ComplianceControl. The response
    shape matches the legacy SoA endpoint shape so SoAPage continues to
    work without UI changes.

    `compliance_status` on ComplianceControl is mapped to the legacy
    `implementation_status` enum the frontend was built against:
        compliant     → IMPLEMENTED
        partial       → PARTIAL
        not_compliant → PLANNED
        (is_applicable=False overrides → NOT_APPLICABLE)
    """
    permission_classes = [IsAuthenticated]

    _STATUS_MAP = {
        'compliant':     'IMPLEMENTED',
        'partial':       'PARTIAL',
        'not_compliant': 'PLANNED',
    }

    def get(self, request):
        framework_id = request.query_params.get('framework')
        if not framework_id:
            return Response({'error': 'framework parameter is required'}, status=400)
        try:
            framework = ComplianceFramework.objects.get(id=framework_id)
        except ComplianceFramework.DoesNotExist:
            return Response({'error': 'Framework not found'}, status=404)

        controls_qs = (
            ComplianceControl.objects
            .filter(framework=framework)
            .select_related('subdomain', 'subdomain__domain')
            .prefetch_related('evidence_links__evidence')
            .order_by('subdomain__domain__order', 'subdomain__order', 'code')
        )

        domains_map = {}
        for ctrl in controls_qs:
            domain_obj = ctrl.subdomain.domain if ctrl.subdomain else None
            domain_label = domain_obj.name_en if domain_obj else 'Unclassified'

            if not ctrl.is_applicable:
                impl_status = 'NOT_APPLICABLE'
            else:
                impl_status = self._STATUS_MAP.get(ctrl.compliance_status, 'PLANNED')

            evidence_count = sum(
                1 for link in ctrl.evidence_links.all()
                if link.evidence and not link.evidence.is_deleted
            )

            domains_map.setdefault(domain_label, []).append({
                'id':                    ctrl.id,
                'control_id':            ctrl.code,
                'name':                  ctrl.name_en,
                'name_ar':               ctrl.name_ar or '',
                'description':           ctrl.description_en or '',
                'implementation_status': impl_status,
                'compliance_status':     ctrl.compliance_status,
                'is_applicable':         ctrl.is_applicable,
                'justification':         ctrl.justification or '',
                'evidence_count':        evidence_count,
                'priority':              ctrl.priority,
                # `automated` is a legacy field ComplianceControl does
                # not track; kept in the payload as False because the
                # frontend reads it for the Excel export column.
                'automated':             False,
            })

        total = controls_qs.count()
        applicable_qs = controls_qs.filter(is_applicable=True)
        applicable = applicable_qs.count()
        implemented = applicable_qs.filter(compliance_status='compliant').count()
        partial = applicable_qs.filter(compliance_status='partial').count()
        planned = applicable_qs.filter(compliance_status='not_compliant').count()
        not_assessed = applicable - implemented - partial - planned

        generated_by = getattr(request.user, 'full_name', None) or request.user.username

        return Response({
            'framework': {
                'id':             framework.id,
                'name':           framework.name,
                'version':        framework.version,
                'framework_type': framework.framework_type,
            },
            'summary': {
                'total':                 total,
                'applicable':            applicable,
                'not_applicable':        total - applicable,
                'implemented':           implemented,
                'partially_implemented': partial,
                'planned':               planned,
                'not_assessed':          max(not_assessed, 0),
                'implementation_rate':   round(implemented / applicable * 100) if applicable > 0 else 0,
            },
            'domains': [
                {
                    'name':        domain,
                    'controls':    ctrls,
                    'total':       len(ctrls),
                    'applicable':  sum(1 for c in ctrls if c['is_applicable']),
                    'implemented': sum(1 for c in ctrls if c['implementation_status'] == 'IMPLEMENTED'),
                }
                for domain, ctrls in domains_map.items()
            ],
            'generated_at': timezone.now().strftime('%Y-%m-%d %H:%M'),
            'generated_by': generated_by,
        })


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class GapAnalysisView(APIView):
    """
    GET /api/gap-analysis/                    → all active frameworks
    GET /api/gap-analysis/?framework=<id>     → single framework

    Returns per-framework compliance rates + per-domain breakdown + top gaps.
    Sourced from ComplianceControl (canonical for all 11 frameworks).
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        framework_id = request.query_params.get('framework')
        frameworks_qs = ComplianceFramework.objects.all()
        if framework_id:
            frameworks_qs = frameworks_qs.filter(pk=framework_id)

        results = []
        for fw in frameworks_qs:
            cc_count = ComplianceControl.objects.filter(framework=fw).count()
            if cc_count > 0:
                results.append(self._analyze_compliance_controls(fw))
            else:
                results.append(self._empty_framework(fw))

        avg = (
            round(sum(r['compliance_rate'] for r in results) / len(results), 1)
            if results else 0
        )
        return Response({
            'summary': {
                'total_frameworks':   len(results),
                'average_compliance': avg,
                'total_controls':     sum(r['total_controls'] for r in results),
                'total_gaps':         sum(r['not_implemented'] for r in results),
            },
            'frameworks': results,
        })

    # ── ComplianceControl path (ECC-2024) ─────────────────────────────────────
    def _analyze_compliance_controls(self, fw):
        from django.db.models import Count, Q
        from ..compliance_math import calculate_compliance_rate

        qs = ComplianceControl.objects.filter(framework=fw)
        total       = qs.count()
        compliant   = qs.filter(compliance_status='compliant').count()
        partial     = qs.filter(compliance_status='partial').count()
        not_comp    = qs.filter(compliance_status='not_compliant').count()
        rate        = calculate_compliance_rate(
            compliant=compliant, partial=partial, non_compliant=not_comp,
        ) or 0.0

        domains_data = []
        for domain in ComplianceDomain.objects.filter(framework=fw).order_by('order', 'code'):
            dqs    = qs.filter(subdomain__domain=domain)
            d_tot  = dqs.count()
            if d_tot == 0:
                continue
            d_comp   = dqs.filter(compliance_status='compliant').count()
            d_part   = dqs.filter(compliance_status='partial').count()
            d_not    = dqs.filter(compliance_status='not_compliant').count()
            d_rate   = calculate_compliance_rate(
                compliant=d_comp, partial=d_part, non_compliant=d_not,
            ) or 0.0
            domains_data.append({
                'name':            domain.name_en,
                'name_ar':         domain.name_ar,
                'code':            domain.code,
                'total':           d_tot,
                'implemented':     d_comp,
                'partially':       d_part,
                'not_implemented': d_not,
                'not_applicable':  0,
                'compliance_rate': d_rate,
            })
        domains_data.sort(key=lambda x: x['compliance_rate'])

        gaps_qs = (
            qs.filter(compliance_status='not_compliant')
            .select_related('subdomain__domain')
            .values('id', 'code', 'name_en', 'name_ar', 'compliance_status',
                    'priority', 'subdomain__domain__name_en')[:10]
        )
        top_gaps = []
        for g in gaps_qs:
            top_gaps.append({
                'id':               g['id'],
                'control_code':     g['code'],
                'name':             g['name_en'],
                'name_ar':          g['name_ar'],
                'status':           g['compliance_status'],
                'priority':         g['priority'],
                'domain_name':      g['subdomain__domain__name_en'] or '',
            })

        return {
            'framework_id':          fw.id,
            'framework_name':        fw.name,
            'framework_type':        fw.framework_type,
            'control_model':         'compliance_control',
            'total_controls':        total,
            'compliance_rate':       rate,
            'implemented':           compliant,
            'partially_implemented': partial,
            'not_implemented':       not_comp,
            'not_applicable':        0,
            'domains':               domains_data,
            'top_gaps':              top_gaps,
        }

    # ── Framework with no controls ────────────────────────────────────────────
    def _empty_framework(self, fw):
        return {
            'framework_id':          fw.id,
            'framework_name':        fw.name,
            'framework_type':        fw.framework_type,
            'control_model':         None,
            'total_controls':        0,
            'compliance_rate':       0.0,
            'implemented':           0,
            'partially_implemented': 0,
            'not_implemented':       0,
            'not_applicable':        0,
            'domains':               [],
            'top_gaps':              [],
        }
