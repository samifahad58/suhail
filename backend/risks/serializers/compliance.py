"""
Compliance serializers — Legislator, ComplianceFramework,
ComplianceDomain/Subdomain, ComplianceControl, FrameworkDetail,
Evidence, ControlEvidence.
"""

from rest_framework import serializers
from ..models import (
    Legislator, ComplianceFramework,
    ComplianceDomain, ComplianceSubdomain, ComplianceControl,
    Evidence, ControlEvidence,
)


class LegislatorSerializer(serializers.ModelSerializer):
    """Serializer for Legislators (regulatory bodies)"""
    frameworks_count = serializers.SerializerMethodField()

    def get_frameworks_count(self, obj) -> int:
        return obj.frameworks.count()

    class Meta:
        model = Legislator
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class ComplianceFrameworkSerializer(serializers.ModelSerializer):
    """Serializer for Compliance Frameworks"""
    framework_type_display = serializers.CharField(source='get_framework_type_display', read_only=True)
    controls_count = serializers.SerializerMethodField()
    legislator_name = serializers.CharField(source='legislator.name', read_only=True)

    def get_controls_count(self, obj) -> int:
        return obj.ecc_controls.count()

    class Meta:
        model = ComplianceFramework
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


# ── Compliance evidence repository ────────────────────────────────────────────


class EvidenceSerializer(serializers.ModelSerializer):
    """Read/write serializer for the Evidence repository."""
    uploaded_by_name = serializers.SerializerMethodField()
    last_reviewed_by_name = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    file_type = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()
    freshness_status = serializers.CharField(read_only=True)
    linked_controls_count = serializers.SerializerMethodField()
    usage_count = serializers.SerializerMethodField()  # alias used by the evidence-repo UI

    def get_uploaded_by_name(self, obj) -> str:
        if obj.uploaded_by:
            return obj.uploaded_by.get_full_name() or obj.uploaded_by.username
        return ''

    def get_last_reviewed_by_name(self, obj) -> str:
        if obj.last_reviewed_by:
            return obj.last_reviewed_by.get_full_name() or obj.last_reviewed_by.username
        return ''

    def get_file_size(self, obj) -> int:
        try:
            return obj.file.size if obj.file else 0
        except Exception:
            return 0

    def get_file_type(self, obj) -> str:
        import os
        name = obj.file_name or (obj.file.name if obj.file else '')
        _, ext = os.path.splitext(name)
        return ext.lstrip('.').lower()

    def get_download_url(self, obj) -> str:
        request = self.context.get('request')
        if request and obj.pk:
            return request.build_absolute_uri(f'/api/compliance-evidence/{obj.pk}/download/')
        return ''

    def get_linked_controls_count(self, obj) -> int:
        # Prefer the prefetched count when available
        if hasattr(obj, '_prefetched_links_count'):
            return obj._prefetched_links_count
        return obj.control_links.count()

    def get_usage_count(self, obj) -> int:
        # Same value as linked_controls_count — exposed under the UI-friendly
        # name. Annotated upstream so this is O(1) per row.
        return self.get_linked_controls_count(obj)

    def validate_file(self, value):
        import os
        if value.size > Evidence.MAX_FILE_SIZE:
            raise serializers.ValidationError(
                f"File size must not exceed {Evidence.MAX_FILE_SIZE // (1024*1024)} MB."
            )
        _, ext = os.path.splitext(value.name)
        ext = ext.lstrip('.').lower()
        if ext not in Evidence.ALLOWED_EXTENSIONS:
            raise serializers.ValidationError(
                f"File type '.{ext}' is not allowed. Allowed: {', '.join(Evidence.ALLOWED_EXTENSIONS)}"
            )
        return value

    class Meta:
        model = Evidence
        fields = [
            'id', 'file', 'file_name', 'description',
            'uploaded_by', 'uploaded_by_name', 'uploaded_at', 'updated_at',
            'valid_until', 'last_reviewed_at',
            'last_reviewed_by', 'last_reviewed_by_name',
            'freshness_status',
            'file_size', 'file_type', 'download_url',
            'linked_controls_count', 'usage_count',
        ]
        read_only_fields = [
            'id', 'uploaded_at', 'updated_at', 'uploaded_by',
            'last_reviewed_at', 'last_reviewed_by',
        ]


class ControlEvidenceLinkSerializer(serializers.ModelSerializer):
    """Through-model serializer — used when listing evidence linked to a control."""
    evidence = EvidenceSerializer(read_only=True)
    linked_by_name = serializers.SerializerMethodField()

    def get_linked_by_name(self, obj) -> str:
        if obj.linked_by:
            return obj.linked_by.get_full_name() or obj.linked_by.username
        return ''

    class Meta:
        model = ControlEvidence
        fields = [
            'id', 'control', 'evidence',
            'linked_at', 'linked_by', 'linked_by_name',
            'is_primary', 'notes',
        ]
        read_only_fields = ['id', 'linked_at', 'linked_by']


# ── Compliance Domain / Subdomain serializers ─────────────────────────────────

class ComplianceSubdomainSerializer(serializers.ModelSerializer):
    controls_count   = serializers.SerializerMethodField()
    compliant_count  = serializers.SerializerMethodField()
    partial_count    = serializers.SerializerMethodField()

    def get_controls_count(self, obj) -> int:
        return obj.ecc_controls.count()

    def get_compliant_count(self, obj) -> int:
        return obj.ecc_controls.filter(compliance_status='compliant').count()

    def get_partial_count(self, obj) -> int:
        return obj.ecc_controls.filter(compliance_status='partial').count()

    class Meta:
        model = ComplianceSubdomain
        fields = ['id', 'domain', 'code', 'name_en', 'name_ar', 'order',
                  'controls_count', 'compliant_count', 'partial_count']


class ComplianceDomainSerializer(serializers.ModelSerializer):
    subdomains        = ComplianceSubdomainSerializer(many=True, read_only=True)
    controls_count    = serializers.SerializerMethodField()
    compliant_count   = serializers.SerializerMethodField()
    partial_count     = serializers.SerializerMethodField()

    def get_controls_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj).count()

    def get_compliant_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj, compliance_status='compliant').count()

    def get_partial_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj, compliance_status='partial').count()

    class Meta:
        model = ComplianceDomain
        fields = ['id', 'framework', 'code', 'name_en', 'name_ar', 'order',
                  'subdomains', 'controls_count', 'compliant_count', 'partial_count']


# ── ComplianceControl serializers (ECC-2024 dedicated model) ──────────────────

class ControlSerializer(serializers.ModelSerializer):
    """Flat serializer for a single ECC-2024 ComplianceControl."""
    subdomain_code   = serializers.CharField(source='subdomain.code',    read_only=True)
    subdomain_name_en = serializers.CharField(source='subdomain.name_en', read_only=True)
    subdomain_name_ar = serializers.CharField(source='subdomain.name_ar', read_only=True)
    domain_code      = serializers.CharField(source='subdomain.domain.code',    read_only=True)
    domain_name_en   = serializers.CharField(source='subdomain.domain.name_en', read_only=True)
    domain_name_ar   = serializers.CharField(source='subdomain.domain.name_ar', read_only=True)
    evidence_summary = serializers.SerializerMethodField()

    def get_evidence_summary(self, obj) -> dict:
        """
        Aggregated evidence stats per control. Driven by a `prefetch_related`
        on `evidence_links__evidence` in the list view, so this stays O(1)
        per row regardless of framework size.

        Returns:
          {
            "count": int,
            "worst_freshness": "fresh|expiring_soon|needs_review|expired|none",
            "items": [ {id, freshness_status, is_primary, file_name} ... ]
          }
        """
        links = getattr(obj, '_prefetched_objects_cache', {}).get('evidence_links')
        if links is None:
            links = list(obj.evidence_links.select_related('evidence').all())
        active_links = [l for l in links if l.evidence and not l.evidence.is_deleted]
        if not active_links:
            return {'count': 0, 'worst_freshness': 'none', 'items': []}

        rank = {'fresh': 0, 'needs_review': 1, 'expiring_soon': 2, 'expired': 3}
        worst = 'fresh'
        items = []
        for link in active_links:
            ev = link.evidence
            fs = ev.freshness_status
            if rank.get(fs, 0) > rank.get(worst, 0):
                worst = fs
            items.append({
                'id': ev.id,
                'file_name': ev.file_name,
                'freshness_status': fs,
                'is_primary': link.is_primary,
            })
        return {'count': len(active_links), 'worst_freshness': worst, 'items': items}

    class Meta:
        model  = ComplianceControl
        fields = [
            'id', 'code', 'name_en', 'name_ar', 'description_en', 'description_ar',
            'priority', 'compliance_status', 'notes', 'evidence', 'updated_by',
            'subdomain', 'subdomain_code', 'subdomain_name_en', 'subdomain_name_ar',
            'framework', 'domain_code', 'domain_name_en', 'domain_name_ar',
            'evidence_summary',
            # `is_custom` distinguishes drift rows (e.g. the 7 ECC drift rows
            # created by `migrate_ecc_audit_fks` with is_custom=True) from
            # spec-faithful seeded rows. Frontend uses this to render a
            # "Custom" badge. Added in Phase 4D after a Phase 4C audit
            # caught the field returning None for every row.
            'is_custom',
            # TODO: also expose `is_applicable`, `justification` (SoA
            # fields) and `guidance_en` / `guidance_ar` (bilingual guidance
            # text) when their UI surfaces land.
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'code', 'framework', 'subdomain', 'is_custom', 'created_at', 'updated_at']


# Alias used by compliance_views.py
ComplianceControlSerializer = ControlSerializer


class SubdomainWithControlsSerializer(serializers.ModelSerializer):
    """Subdomain with nested ECC controls."""
    controls         = ControlSerializer(source='ecc_controls', many=True, read_only=True)
    controls_count   = serializers.SerializerMethodField()
    compliant_count  = serializers.SerializerMethodField()
    partial_count    = serializers.SerializerMethodField()
    not_compliant_count = serializers.SerializerMethodField()

    def get_controls_count(self, obj) -> int:
        return obj.ecc_controls.count()

    def get_compliant_count(self, obj) -> int:
        return obj.ecc_controls.filter(compliance_status='compliant').count()

    def get_partial_count(self, obj) -> int:
        return obj.ecc_controls.filter(compliance_status='partial').count()

    def get_not_compliant_count(self, obj) -> int:
        return obj.ecc_controls.filter(compliance_status='not_compliant').count()

    class Meta:
        model  = ComplianceSubdomain
        fields = [
            'id', 'code', 'name_en', 'name_ar', 'order',
            'controls', 'controls_count', 'compliant_count', 'partial_count', 'not_compliant_count',
        ]


class DomainWithSubdomainsSerializer(serializers.ModelSerializer):
    """Domain with nested subdomains (each containing ECC controls)."""
    subdomains          = SubdomainWithControlsSerializer(many=True, read_only=True)
    total_controls      = serializers.SerializerMethodField()
    compliant_count     = serializers.SerializerMethodField()
    partial_count       = serializers.SerializerMethodField()
    not_compliant_count = serializers.SerializerMethodField()
    compliance_percentage = serializers.SerializerMethodField()

    def get_total_controls(self, obj):
        return ComplianceControl.objects.filter(subdomain__domain=obj).count()

    def get_compliant_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj, compliance_status='compliant').count()

    def get_partial_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj, compliance_status='partial').count()

    def get_not_compliant_count(self, obj) -> int:
        return ComplianceControl.objects.filter(subdomain__domain=obj, compliance_status='not_compliant').count()

    def get_compliance_percentage(self, obj):
        # Centralised math — see risks/compliance_math.py. ComplianceControl
        # schema has no NA bucket, so behaviour is identical to the old
        # inline calculation; routed through the utility for consistency.
        from ..compliance_math import calculate_compliance_rate
        qs = ComplianceControl.objects.filter(subdomain__domain=obj)
        rate = calculate_compliance_rate(
            compliant=qs.filter(compliance_status='compliant').count(),
            partial=qs.filter(compliance_status='partial').count(),
            non_compliant=qs.filter(compliance_status='not_compliant').count(),
        )
        return rate if rate is not None else 0

    class Meta:
        model  = ComplianceDomain
        fields = [
            'id', 'code', 'name_en', 'name_ar', 'order',
            'subdomains', 'total_controls', 'compliant_count', 'partial_count',
            'not_compliant_count', 'compliance_percentage',
        ]


class FrameworkDetailSerializer(serializers.ModelSerializer):
    """Full framework detail with domain → subdomain → control hierarchy."""
    domains             = DomainWithSubdomainsSerializer(many=True, read_only=True)
    total_controls      = serializers.SerializerMethodField()
    compliant_count     = serializers.SerializerMethodField()
    partial_count       = serializers.SerializerMethodField()
    not_compliant_count = serializers.SerializerMethodField()
    compliance_percentage = serializers.SerializerMethodField()

    def get_total_controls(self, obj):
        return ComplianceControl.objects.filter(framework=obj).count()

    def get_compliant_count(self, obj) -> int:
        return ComplianceControl.objects.filter(framework=obj, compliance_status='compliant').count()

    def get_partial_count(self, obj) -> int:
        return ComplianceControl.objects.filter(framework=obj, compliance_status='partial').count()

    def get_not_compliant_count(self, obj) -> int:
        return ComplianceControl.objects.filter(framework=obj, compliance_status='not_compliant').count()

    def get_compliance_percentage(self, obj):
        # Centralised math — see risks/compliance_math.py.
        from ..compliance_math import calculate_compliance_rate
        qs = ComplianceControl.objects.filter(framework=obj)
        rate = calculate_compliance_rate(
            compliant=qs.filter(compliance_status='compliant').count(),
            partial=qs.filter(compliance_status='partial').count(),
            non_compliant=qs.filter(compliance_status='not_compliant').count(),
        )
        return rate if rate is not None else 0

    class Meta:
        model  = ComplianceFramework
        fields = [
            'id', 'name', 'framework_type', 'version', 'description',
            'domains', 'total_controls', 'compliant_count', 'partial_count',
            'not_compliant_count', 'compliance_percentage',
        ]
