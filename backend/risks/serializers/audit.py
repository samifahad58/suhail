"""
Audit management serializers — AuditEvidence, NonConformity, AuditFinding,
AuditExecution, AuditPlan, AuditChecklistItem, EvidenceRequest.
"""

from rest_framework import serializers
from ..models import (
    AuditPlan, AuditExecution, AuditFinding,
    AuditEvidence, NonConformity,
    AuditChecklistItem, EvidenceRequest,
)


class AuditEvidenceSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.full_name', read_only=True)
    download_url     = serializers.SerializerMethodField()
    file_size        = serializers.SerializerMethodField()
    file_type        = serializers.SerializerMethodField()

    class Meta:
        model = AuditEvidence
        fields = [
            'id', 'finding', 'file', 'file_name', 'description',
            'uploaded_by', 'uploaded_by_name', 'upload_date',
            'download_url', 'file_size', 'file_type',
        ]
        read_only_fields = ['uploaded_by', 'upload_date', 'file_name']

    def validate_file(self, value):
        from django.conf import settings as _s
        import os as _os

        max_size = getattr(_s, 'MAX_EVIDENCE_FILE_SIZE', 20 * 1024 * 1024)
        if value.size > max_size:
            raise serializers.ValidationError(
                f'حجم الملف يتجاوز الحد المسموح ({max_size // (1024 * 1024)} MB)'
            )

        ext = _os.path.splitext(value.name)[1].lower().lstrip('.')
        allowed = getattr(_s, 'ALLOWED_EVIDENCE_EXTENSIONS',
                          ['pdf', 'docx', 'xlsx', 'xls', 'png', 'jpg', 'jpeg'])
        if ext not in allowed:
            raise serializers.ValidationError(
                f'نوع الملف غير مسموح. الأنواع المسموحة: {", ".join(allowed)}'
            )

        return value

    def get_download_url(self, obj) -> str:
        request = self.context.get('request')
        if obj.file and request:
            try:
                return request.build_absolute_uri(obj.file.url)
            except Exception:
                return ''
        return ''

    def get_file_size(self, obj) -> int:
        try:
            return obj.file.size if obj.file else 0
        except (FileNotFoundError, OSError):
            return 0

    def get_file_type(self, obj) -> str:
        import os as _os
        if obj.file_name:
            return _os.path.splitext(obj.file_name)[1].lower().lstrip('.')
        return ''


class NonConformitySerializer(serializers.ModelSerializer):
    responsible_name = serializers.CharField(source='responsible.full_name', read_only=True)
    verified_by_name = serializers.CharField(source='verified_by.full_name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = NonConformity
        fields = [
            'id', 'finding', 'root_cause', 'root_cause_method',
            'corrective_action', 'preventive_action', 'status', 'status_display',
            'responsible', 'responsible_name', 'target_date',
            'verification_date', 'verified_by', 'verified_by_name',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class AuditFindingSerializer(serializers.ModelSerializer):
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    # Label for the linked ComplianceControl (control_ref_cc), if any.
    control_label = serializers.SerializerMethodField()
    evidences = AuditEvidenceSerializer(many=True, read_only=True)
    non_conformity = NonConformitySerializer(read_only=True)
    is_converted = serializers.SerializerMethodField()

    class Meta:
        model = AuditFinding
        fields = [
            'id', 'audit_plan', 'title', 'description',
            'severity', 'severity_display', 'status', 'status_display',
            'owner', 'owner_name', 'due_date',
            'control_ref_cc', 'control_label',
            'recommendation', 'evidences', 'non_conformity',
            'converted_risk_id', 'is_converted',
            'created_at', 'updated_at', 'created_by', 'created_by_name',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by', 'converted_risk_id']

    def get_control_label(self, obj) -> str | None:
        if obj.control_ref_cc_id:
            cc = obj.control_ref_cc
            return cc.name_en or cc.name_ar or None
        return None

    def get_is_converted(self, obj) -> bool:
        return obj.converted_risk_id is not None


class AuditFindingListSerializer(serializers.ModelSerializer):
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    is_converted = serializers.SerializerMethodField()

    class Meta:
        model = AuditFinding
        fields = [
            'id', 'audit_plan', 'title', 'severity', 'severity_display',
            'status', 'status_display', 'owner', 'owner_name', 'due_date',
            'converted_risk_id', 'is_converted', 'created_at',
        ]

    def get_is_converted(self, obj) -> bool:
        return obj.converted_risk_id is not None


class AuditExecutionSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    result_display = serializers.CharField(source='get_result_display', read_only=True)
    auditor_name = serializers.CharField(source='auditor.full_name', read_only=True)
    progress = serializers.IntegerField(source='progress_percentage', read_only=True)

    class Meta:
        model = AuditExecution
        fields = [
            'id', 'audit_plan', 'control', 'checklist_item',
            'status', 'status_display', 'result', 'result_display',
            'notes', 'auditor', 'auditor_name', 'executed_at', 'progress',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class AuditPlanSerializer(serializers.ModelSerializer):
    audit_type_display = serializers.CharField(source='get_audit_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    lead_auditor_name = serializers.CharField(source='lead_auditor.full_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    framework_name = serializers.CharField(source='framework.name', read_only=True, default=None)
    findings_count = serializers.IntegerField(read_only=True)
    execution_progress = serializers.SerializerMethodField()

    class Meta:
        model = AuditPlan
        fields = [
            'id', 'title', 'audit_type', 'audit_type_display',
            'framework', 'framework_name', 'scope', 'objectives',
            'start_date', 'end_date', 'lead_auditor', 'lead_auditor_name',
            'team_members', 'status', 'status_display',
            'findings_count', 'execution_progress',
            'created_at', 'updated_at', 'created_by', 'created_by_name',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by']

    def get_execution_progress(self, obj) -> int:
        executions = obj.executions.all()
        total = len(executions)
        if total == 0:
            return 0
        completed = sum(1 for e in executions if e.status == 'completed')
        return round(completed * 100 / total)


class AuditPlanListSerializer(serializers.ModelSerializer):
    audit_type_display = serializers.CharField(source='get_audit_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    lead_auditor_name = serializers.CharField(source='lead_auditor.full_name', read_only=True)
    framework_name = serializers.CharField(source='framework.name', read_only=True, default=None)
    findings_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = AuditPlan
        fields = [
            'id', 'title', 'audit_type', 'audit_type_display',
            'framework_name', 'status', 'status_display',
            'lead_auditor_name', 'start_date', 'end_date',
            'findings_count', 'created_at',
        ]


class AuditChecklistItemSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    assessed_by_name = serializers.SerializerMethodField()
    evidence_requests_count = serializers.SerializerMethodField()

    class Meta:
        model = AuditChecklistItem
        fields = [
            'id', 'execution', 'control_cc', 'control_ref', 'control_name', 'domain',
            'status', 'status_display', 'notes', 'assessed_by', 'assessed_by_name',
            'assessed_at', 'order', 'evidence_requests_count',
        ]
        read_only_fields = ['assessed_at']

    def get_assessed_by_name(self, obj) -> str:
        return obj.assessed_by.full_name if obj.assessed_by_id else ''

    def get_evidence_requests_count(self, obj) -> int:
        return obj.evidence_requests.count() if hasattr(obj, 'evidence_requests') else 0


class EvidenceRequestSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    requested_from_name = serializers.SerializerMethodField()
    requested_by_name = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = EvidenceRequest
        fields = [
            'id', 'execution', 'checklist_item', 'title', 'description',
            'requested_from', 'requested_from_name',
            'requested_by', 'requested_by_name',
            'department', 'department_name',
            'priority', 'priority_display', 'status', 'status_display',
            'due_date', 'response_notes', 'is_overdue',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['requested_by', 'created_at', 'updated_at']

    def get_requested_from_name(self, obj) -> str:
        return obj.requested_from.full_name if obj.requested_from_id else ''

    def get_requested_by_name(self, obj) -> str:
        return obj.requested_by.full_name if obj.requested_by_id else ''

    def get_department_name(self, obj) -> str:
        return obj.department.name if obj.department_id else ''
