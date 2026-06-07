"""
TPRM serializers — Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding.
"""

from rest_framework import serializers

from ..models import (
    Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding,
)


class VendorContractSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source='vendor.name', read_only=True)
    renewal_type_display = serializers.CharField(source='get_renewal_type_display', read_only=True)

    class Meta:
        model = VendorContract
        fields = [
            'id', 'vendor', 'vendor_name', 'contract_number', 'title',
            'start_date', 'end_date',
            'annual_value', 'currency',
            'renewal_type', 'renewal_type_display',
            'has_dpa', 'has_sla', 'sla_summary',
            'document', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ('id', 'created_at', 'updated_at', 'vendor_name', 'renewal_type_display')


class VendorAssessmentFindingSerializer(serializers.ModelSerializer):
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display   = serializers.CharField(source='get_status_display', read_only=True)
    vendor_id        = serializers.IntegerField(source='assessment.vendor_id', read_only=True)
    vendor_name      = serializers.CharField(source='assessment.vendor.name', read_only=True, default='')

    class Meta:
        model = VendorAssessmentFinding
        fields = [
            'id', 'assessment', 'vendor_id', 'vendor_name',
            'title', 'description', 'recommendation',
            'severity', 'severity_display',
            'status', 'status_display',
            'due_date', 'closed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = ('id', 'created_at', 'updated_at', 'severity_display', 'status_display', 'vendor_id', 'vendor_name')


class VendorAssessmentSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source='vendor.name', read_only=True)
    assessed_by_name = serializers.CharField(source='assessed_by.full_name', read_only=True, default='')
    reviewed_by_name = serializers.CharField(source='reviewed_by.full_name', read_only=True, default='')
    assessment_type_display = serializers.CharField(source='get_assessment_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    findings_count: serializers.IntegerField = serializers.SerializerMethodField()

    def get_findings_count(self, obj) -> int:
        return obj.findings.count()

    class Meta:
        model = VendorAssessment
        fields = [
            'id', 'vendor', 'vendor_name',
            'assessment_type', 'assessment_type_display',
            'status', 'status_display',
            'inherent_risk_score', 'residual_risk_score',
            'questionnaire_responses', 'findings_summary',
            'assessed_by', 'assessed_by_name',
            'reviewed_by', 'reviewed_by_name',
            'assessed_at', 'reviewed_at', 'next_review_date',
            'findings_count',
            'created_at', 'updated_at',
        ]
        read_only_fields = (
            'id', 'created_at', 'updated_at',
            'vendor_name', 'assessed_by_name', 'reviewed_by_name',
            'assessment_type_display', 'status_display', 'findings_count',
        )


class VendorSerializer(serializers.ModelSerializer):
    """List/detail serializer for Vendor."""
    owner_name = serializers.CharField(source='owner.full_name', read_only=True, default='')
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default='')
    vendor_type_display = serializers.CharField(source='get_vendor_type_display', read_only=True)
    criticality_display = serializers.CharField(source='get_criticality_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    active_contracts_count: serializers.IntegerField = serializers.SerializerMethodField()
    open_findings_count: serializers.IntegerField = serializers.SerializerMethodField()

    def get_active_contracts_count(self, obj) -> int:
        return obj.active_contracts_count

    def get_open_findings_count(self, obj) -> int:
        return obj.open_findings_count

    class Meta:
        model = Vendor
        fields = [
            'id', 'name', 'name_ar', 'legal_name', 'commercial_reg', 'country', 'website',
            'primary_contact_name', 'primary_contact_email', 'primary_contact_phone',
            'vendor_type', 'vendor_type_display',
            'criticality', 'criticality_display',
            'status', 'status_display',
            'services',
            'inherent_risk_score', 'residual_risk_score',
            'owner', 'owner_name',
            'onboarding_date', 'termination_date', 'next_review_date',
            'notes',
            'active_contracts_count', 'open_findings_count',
            'created_by', 'created_by_name',
            'created_at', 'updated_at',
        ]
        read_only_fields = (
            'id', 'created_at', 'updated_at', 'created_by',
            'owner_name', 'created_by_name',
            'vendor_type_display', 'criticality_display', 'status_display',
            'active_contracts_count', 'open_findings_count',
        )


class VendorDetailSerializer(VendorSerializer):
    """Nested detail view with contracts + assessments inlined."""
    contracts   = VendorContractSerializer(many=True, read_only=True)
    assessments = VendorAssessmentSerializer(many=True, read_only=True)

    class Meta(VendorSerializer.Meta):
        fields = VendorSerializer.Meta.fields + ['contracts', 'assessments']
