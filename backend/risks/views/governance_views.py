"""
Governance views — PolicyDocument, ControlLibrary.
"""

from datetime import timedelta

from rest_framework import viewsets, filters, parsers, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from django.utils import timezone

from ..models import PolicyDocument, PolicyTemplate, ControlLibraryDocument, ControlLibraryEntry, StrategicObjective
from ..serializers import (
    PolicyDocumentSerializer, PolicyDocumentDetailSerializer,
    PolicyTemplateSerializer,
    ControlLibraryDocumentSerializer, ControlLibraryEntrySerializer,
    StrategicObjectiveSerializer,
)
from ..permissions import CanReadRisk, CanWriteRisk
from .policy_workflow_mixin import PolicyWorkflowMixin
from .policy_notification_views import PolicyNotificationViewSet  # noqa: F401


# Column name hints for auto-mapping file columns to standard fields
_COLUMN_HINTS = {
    'control_id':  ['id', 'code', 'number', 'no', 'ref', 'control id', 'control_id',
                    'control code', 'control_code', 'rqmt', 'requirement id',
                    'subdomain', 'clause', 'article',
                    'رقم', 'كود', 'رقم الضابط', 'معرف'],
    'title':       ['title', 'name', 'control', 'requirement', 'control name',
                    'control title', 'description header', 'subject',
                    'عنوان', 'اسم', 'الضابط', 'عنوان الضابط', 'المتطلب'],
    'description': ['description', 'detail', 'details', 'guidance', 'objective',
                    'statement', 'criteria', 'text', 'content', 'body',
                    'وصف', 'تفاصيل', 'المتطلب', 'الوصف', 'التفاصيل'],
    'domain':      ['domain', 'category', 'area', 'section', 'chapter',
                    'subdomain', 'control domain', 'control area', 'theme',
                    'مجال', 'قسم', 'نطاق', 'تصنيف', 'الفئة'],
}


def _auto_map_columns(headers):
    """Map raw file column headers to standard field names (best-effort)."""
    mapping = {}
    lower_headers = [h.lower().strip() for h in headers]
    for field, hints in _COLUMN_HINTS.items():
        if field in mapping:
            continue
        for h_raw, h_low in zip(headers, lower_headers):
            if any(hint in h_low for hint in hints):
                mapping[field] = h_raw
                break
    return mapping


def _parse_file(file_obj, ext):
    """
    Parse an uploaded file (xlsx / xls / csv / pdf) and return a list of dicts.
    Each dict maps column header → cell value.
    """
    ext = ext.lower()

    if ext in ('xlsx', 'xls'):
        import openpyxl
        wb = openpyxl.load_workbook(file_obj, read_only=True, data_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            return []
        headers = [str(h).strip() if h is not None else f'Col{i}'
                   for i, h in enumerate(all_rows[0])]
        result = []
        for row in all_rows[1:]:
            if any(cell is not None and str(cell).strip() for cell in row):
                result.append(dict(zip(headers, [str(c) if c is not None else '' for c in row])))
        return result

    elif ext == 'csv':
        import csv
        import io
        raw = file_obj.read()
        for enc in ('utf-8-sig', 'utf-8', 'cp1256', 'latin-1'):
            try:
                text = raw.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        reader = csv.DictReader(io.StringIO(text))
        return [dict(row) for row in reader if any(v.strip() for v in row.values())]

    elif ext == 'pdf':
        import pdfplumber
        rows = []
        headers = []
        with pdfplumber.open(file_obj) as pdf:
            for page in pdf.pages:
                tables = page.extract_tables() or []
                for table in tables:
                    if not table:
                        continue
                    if not headers:
                        headers = [str(c).strip() if c else f'Col{i}'
                                   for i, c in enumerate(table[0])]
                        data_rows = table[1:]
                    else:
                        data_rows = table
                    for row in data_rows:
                        if any(cell for cell in row):
                            rows.append(dict(zip(headers,
                                [str(c) if c else '' for c in row])))
        return rows

    raise ValueError(f'Unsupported file type: {ext}')


class PolicyDocumentViewSet(PolicyWorkflowMixin, viewsets.ModelViewSet):
    """Professional ViewSet for Policy Documents"""
    queryset = PolicyDocument.objects.all()
    serializer_class = PolicyDocumentSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'policy_type', 'department', 'priority', 'owner']
    search_fields = ['title', 'description', 'tags']
    ordering_fields = ['updated_at', 'created_at', 'title', 'status']
    ordering = ['-updated_at']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAuthenticated, CanWriteRisk]
        else:
            permission_classes = [IsAuthenticated, CanReadRisk]
        return [permission() for permission in permission_classes]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return PolicyDocumentDetailSerializer
        return PolicyDocumentSerializer

    def perform_create(self, serializer):
        owner = serializer.validated_data.get('owner') or self.request.user
        serializer.save(owner=owner, created_by=self.request.user)

    @action(detail=False, methods=['get'], url_path='review-alerts',
            permission_classes=[IsAuthenticated])
    def review_alerts(self, request):
        """
        GET /api/policies/review-alerts/
        Returns policies that are expired or due for review within 30 days.
        """
        today        = timezone.now().date()
        warning_date = today + timedelta(days=30)

        expired_qs = PolicyDocument.objects.filter(
            next_review_date__lt=today,
            status='expired',
        ).values('id', 'title', 'next_review_date', 'status')

        upcoming_qs = PolicyDocument.objects.filter(
            next_review_date__gte=today,
            next_review_date__lte=warning_date,
            status__in=['published', 'approved'],
        ).values('id', 'title', 'next_review_date', 'status')

        expired  = list(expired_qs)
        upcoming = list(upcoming_qs)

        return Response({
            'expired':        expired,
            'upcoming':       upcoming,
            'expired_count':  len(expired),
            'upcoming_count': len(upcoming),
            'total_published': PolicyDocument.objects.filter(
                status__in=['published', 'approved']
            ).count(),
        })


class ControlLibraryViewSet(viewsets.ModelViewSet):
    """
    CRUD for Control Library Documents (uploaded reference frameworks).
    Extra actions:
      POST   /control-library/upload/       → parse & save a new document
      GET    /control-library/{id}/entries/ → paginated/filtered entries
    """
    queryset = ControlLibraryDocument.objects.all()
    serializer_class = ControlLibraryDocumentSerializer
    pagination_class = None
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'], url_path='upload',
            parser_classes=[parsers.MultiPartParser, parsers.FormParser])
    def upload(self, request):
        name = (request.data.get('name') or '').strip() or 'Untitled Framework'
        file = request.data.get('file')

        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        ext = file.name.rsplit('.', 1)[-1].lower() if '.' in file.name else ''
        if ext not in ('xlsx', 'xls', 'csv', 'pdf'):
            return Response(
                {'error': f'Unsupported file type ".{ext}". Allowed: xlsx, xls, csv, pdf'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            rows = _parse_file(file, ext)
        except Exception as exc:
            return Response({'error': f'Failed to parse file: {exc}'},
                            status=status.HTTP_400_BAD_REQUEST)

        if not rows:
            return Response({'error': 'No data rows found in the file'},
                            status=status.HTTP_400_BAD_REQUEST)

        col_map = _auto_map_columns(list(rows[0].keys()))

        doc = ControlLibraryDocument.objects.create(
            name=name,
            file_name=file.name,
            file_type=ext,
            uploaded_by=request.user,
            total_controls=len(rows),
        )

        mapped_keys = set(col_map.values())
        entries = []
        for i, row in enumerate(rows):
            entries.append(ControlLibraryEntry(
                document=doc,
                row_number=i,
                control_id=str(row.get(col_map.get('control_id', ''), '') or '').strip(),
                title=str(row.get(col_map.get('title', ''), '') or '').strip(),
                description=str(row.get(col_map.get('description', ''), '') or '').strip(),
                domain=str(row.get(col_map.get('domain', ''), '') or '').strip(),
                extra_fields={k: v for k, v in row.items() if k not in mapped_keys},
            ))
        ControlLibraryEntry.objects.bulk_create(entries, batch_size=500)

        return Response(
            ControlLibraryDocumentSerializer(doc).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['get'], url_path='entries')
    def entries(self, request, pk=None):
        doc = self.get_object()
        qs = doc.entries.all()
        q = request.query_params.get('q', '').strip()
        domain = request.query_params.get('domain', '').strip()
        if q:
            qs = qs.filter(
                Q(control_id__icontains=q) |
                Q(title__icontains=q) |
                Q(description__icontains=q) |
                Q(domain__icontains=q)
            )
        if domain:
            qs = qs.filter(domain__iexact=domain)
        return Response(ControlLibraryEntrySerializer(qs, many=True).data)


class StrategicObjectiveViewSet(viewsets.ModelViewSet):
    """CRUD ViewSet for StrategicObjective model"""
    queryset = StrategicObjective.objects.select_related('owner', 'created_by').prefetch_related(
        'related_risks'
    ).all()
    serializer_class = StrategicObjectiveSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='update-progress')
    def update_progress(self, request, pk=None):
        """PATCH /api/strategic-objectives/{id}/update-progress/"""
        obj = self.get_object()
        progress = request.data.get('progress')
        new_status = request.data.get('status')
        if progress is not None:
            obj.progress = min(max(int(progress), 0), 100)
        if new_status:
            obj.status = new_status
        obj.save(update_fields=['progress', 'status', 'updated_at'])
        return Response(self.get_serializer(obj).data)


class PolicyTemplateViewSet(viewsets.ReadOnlyModelViewSet):
    """Arabic policy templates — read-only + copy as draft."""
    permission_classes = [IsAuthenticated]
    serializer_class = PolicyTemplateSerializer
    queryset = PolicyTemplate.objects.filter(is_active=True)
    pagination_class = None

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)
        return qs

    @action(detail=True, methods=['post'], url_path='use-template')
    def use_template(self, request, pk=None):
        """POST /api/policy-templates/{id}/use-template/ — copy template as draft policy."""
        template = self.get_object()

        sections = template.content or {}
        full_text = ''
        for key in ['purpose', 'scope', 'responsibilities', 'procedures', 'penalties', 'review']:
            section = sections.get(key, {})
            if section:
                full_text += f"\n\n{'=' * 40}\n{section.get('title', '')}\n{'=' * 40}\n\n{section.get('body', '')}"

        custom_title = request.data.get('title', template.name)

        policy = PolicyDocument.objects.create(
            title=custom_title,
            description=template.description,
            status='draft',
            created_by=request.user,
            owner=request.user,
        )
        # related_frameworks is a JSON list of framework_type codes → resolve to M2M
        from risks.models import ComplianceFramework as CF
        framework_codes = template.related_frameworks if isinstance(template.related_frameworks, list) else []
        frameworks = CF.objects.filter(framework_type__in=framework_codes)
        if frameworks.exists():
            policy.compliance_frameworks.set(frameworks)

        template.usage_count += 1
        template.save(update_fields=['usage_count'])

        return Response({
            'message': f'تم إنشاء مسودة سياسة من قالب "{template.name}"',
            'policy_id': policy.id,
            'template_content': template.content,
        })
