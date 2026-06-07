"""
Django admin registrations for compliance, governance, audit, and committee models — سهيل GRC Platform
Covers: ComplianceFramework, PolicyDocument, PolicyApproval,
        PolicyApprovalNotification, PolicyVersion, PolicyAcknowledgment,
        ControlLibraryDocument, ControlLibraryEntry, StrategicObjective,
        AuditPlan, AuditExecution, AuditFinding, AuditEvidence, NonConformity,
        Committee, CommitteeMeeting, MeetingDecision
"""

from django.contrib import admin
from django.utils.html import format_html

from ..models import (
    ComplianceFramework, PolicyDocument,
    PolicyApproval, PolicyApprovalNotification, PolicyVersion, PolicyAcknowledgment,
    StrategicObjective,
    Committee, CommitteeMeeting, MeetingDecision,
    ControlLibraryDocument, ControlLibraryEntry,
    AuditPlan, AuditExecution, AuditFinding, AuditEvidence, NonConformity,
)


# ==========================================
# GOVERNANCE MODEL ADMINS
# ==========================================

@admin.register(ComplianceFramework)
class ComplianceFrameworkAdmin(admin.ModelAdmin):
    """Admin configuration for ComplianceFramework model"""
    list_display = [
        'name', 'framework_type', 'version', 'issuer',
        'is_active', 'created_at'
    ]
    list_filter = [
        'framework_type', 'is_active', 'issuer', 'created_at'
    ]
    search_fields = ['name', 'description', 'issuer', 'version']
    ordering = ['name']

    fieldsets = (
        ('Basic Information', {
            'fields': (
                'name', 'framework_type', 'version', 'description'
            )
        }),
        ('Issuer & Documentation', {
            'fields': ('issuer', 'official_url')
        }),
        ('Status', {
            'fields': ('is_active',)
        }),
    )


@admin.register(PolicyDocument)
class PolicyDocumentAdmin(admin.ModelAdmin):
    """Professional Admin configuration for PolicyDocument model"""
    list_display = [
        'title', 'policy_type', 'status', 'version', 'priority',
        'department', 'owner', 'next_review_date'
    ]
    list_filter = [
        'policy_type', 'status', 'priority', 'department',
        'owner', 'next_review_date'
    ]
    search_fields = ['title', 'description', 'tags']
    ordering = ['-updated_at']

    fieldsets = (
        ('Basic Information', {
            'fields': (
                'title', 'description', 'policy_type', 'version', 'previous_version'
            )
        }),
        ('Status & Priority', {
            'fields': ('status', 'priority')
        }),
        ('Ownership', {
            'fields': ('owner', 'approver', 'department')
        }),
        ('Compliance & Framework', {
            'fields': (
                'compliance_frameworks', 'control_objectives'
            )
        }),
        ('Document Management', {
            'fields': ('document_url', 'file_attachment')
        }),
        ('Review & Expiry', {
            'fields': (
                'review_frequency', 'next_review_date', 'expiry_date'
            )
        }),
        ('Implementation', {
            'fields': (
                'implementation_status', 'implementation_notes'
            )
        }),
        ('Audit & Compliance', {
            'fields': (
                'last_audited_date', 'audit_score', 'compliance_score'
            )
        }),
        ('Metadata', {
            'fields': ('tags',)
        }),
    )

    def get_queryset(self, request):
        """Filter queryset based on user role"""
        qs = super().get_queryset(request)

        # Non-admin users can only see policies from their department
        if not request.user.is_staff:
            if hasattr(request.user, 'department'):
                qs = qs.filter(department=request.user.department)
            else:
                qs = qs.filter(owner=request.user)

        return qs

    def save_model(self, request, obj):
        """Auto-set owner and approver based on user"""
        if not obj.pk:  # Creating new object
            if not obj.owner:
                obj.owner = request.user

        super().save_model(request, obj)


class PolicyApprovalInline(admin.TabularInline):
    model = PolicyApproval
    extra = 0
    readonly_fields = ('created_at', 'decided_at')
    fields = ('approver', 'level', 'status', 'comments', 'decided_at', 'created_at')


@admin.register(PolicyApproval)
class PolicyApprovalAdmin(admin.ModelAdmin):
    list_display = ('policy', 'approver', 'level', 'status', 'decided_at', 'created_at')
    list_filter = ('status', 'level')
    search_fields = ('policy__title', 'approver__full_name', 'comments')
    readonly_fields = ('created_at', 'decided_at')
    ordering = ('-created_at',)


@admin.register(PolicyApprovalNotification)
class PolicyApprovalNotificationAdmin(admin.ModelAdmin):
    list_display = ('recipient', 'message_preview', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('message', 'recipient__full_name')
    readonly_fields = ('created_at',)
    ordering = ('-created_at',)

    def message_preview(self, obj):
        return obj.message[:80] + '...' if len(obj.message) > 80 else obj.message
    message_preview.short_description = 'Message'


@admin.register(PolicyVersion)
class PolicyVersionAdmin(admin.ModelAdmin):
    list_display = ('policy', 'version_number', 'published_by', 'published_at', 'is_current')
    list_filter = ('is_current', 'published_at')
    search_fields = ('policy__title', 'change_summary')
    readonly_fields = ('published_at',)
    ordering = ('-published_at',)


@admin.register(PolicyAcknowledgment)
class PolicyAcknowledgmentAdmin(admin.ModelAdmin):
    list_display = ('policy', 'user', 'version', 'status', 'requested_at', 'acknowledged_at', 'due_date')
    list_filter = ('status', 'due_date')
    search_fields = ('policy__title', 'user__username')
    readonly_fields = ('requested_at',)


# ==========================================
# CONTROL LIBRARY ADMINS
# ==========================================

@admin.register(ControlLibraryDocument)
class ControlLibraryDocumentAdmin(admin.ModelAdmin):
    list_display = ('name', 'file_name', 'file_type', 'total_controls', 'uploaded_by', 'uploaded_at')
    list_filter = ('file_type', 'uploaded_at')
    search_fields = ('name', 'file_name')
    readonly_fields = ('uploaded_at', 'total_controls', 'file_name', 'file_type')
    ordering = ('-uploaded_at',)

    def has_change_permission(self, request, obj=None):
        return False  # Documents are read-only after upload


class ControlLibraryEntryInline(admin.TabularInline):
    model = ControlLibraryEntry
    extra = 0
    fields = ('control_id', 'title', 'domain', 'row_number')
    readonly_fields = ('control_id', 'title', 'domain', 'row_number')
    can_delete = False
    max_num = 0
    show_change_link = False


@admin.register(ControlLibraryEntry)
class ControlLibraryEntryAdmin(admin.ModelAdmin):
    list_display = ('control_id', 'title', 'domain', 'document')
    list_filter = ('document', 'domain')
    search_fields = ('control_id', 'title', 'description', 'domain')
    ordering = ('document', 'row_number')
    readonly_fields = ('document', 'control_id', 'title', 'description', 'domain',
                       'extra_fields', 'row_number')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


# ==========================================
# AUDIT MANAGEMENT ADMINS
# ==========================================

class AuditEvidenceInline(admin.TabularInline):
    model = AuditEvidence
    extra = 0
    readonly_fields = ('upload_date',)


class NonConformityInline(admin.StackedInline):
    model = NonConformity
    extra = 0


@admin.register(AuditPlan)
class AuditPlanAdmin(admin.ModelAdmin):
    list_display = ('title', 'audit_type', 'framework', 'lead_auditor', 'status', 'start_date', 'end_date')
    list_filter = ('audit_type', 'status', 'framework')
    search_fields = ('title', 'scope')
    date_hierarchy = 'start_date'


@admin.register(AuditExecution)
class AuditExecutionAdmin(admin.ModelAdmin):
    list_display = ('audit_plan', 'checklist_item', 'status', 'result', 'auditor')
    list_filter = ('status', 'result')
    search_fields = ('checklist_item', 'notes')


@admin.register(AuditFinding)
class AuditFindingAdmin(admin.ModelAdmin):
    list_display = ('title', 'audit_plan', 'severity', 'status', 'owner', 'due_date')
    list_filter = ('severity', 'status')
    search_fields = ('title', 'description')
    inlines = [AuditEvidenceInline, NonConformityInline]


@admin.register(AuditEvidence)
class AuditEvidenceAdmin(admin.ModelAdmin):
    list_display = ('file_name', 'finding', 'uploaded_by', 'upload_date')
    list_filter = ('upload_date',)
    search_fields = ('file_name', 'description')


@admin.register(NonConformity)
class NonConformityAdmin(admin.ModelAdmin):
    list_display = ('finding', 'status', 'responsible', 'target_date', 'verification_date')
    list_filter = ('status',)
    search_fields = ('root_cause', 'corrective_action')


# ==========================================
# COMMITTEE ADMINS
# ==========================================

class MeetingDecisionInline(admin.TabularInline):
    model = MeetingDecision
    extra = 0
    fields = ('decision_number', 'title', 'assigned_to', 'priority', 'status', 'due_date')


@admin.register(Committee)
class CommitteeAdmin(admin.ModelAdmin):
    list_display = ('name', 'chair', 'frequency', 'is_active', 'created_at')
    list_filter = ('frequency', 'is_active')
    search_fields = ('name', 'name_en', 'description')
    filter_horizontal = ('members',)
    ordering = ('name',)


@admin.register(CommitteeMeeting)
class CommitteeMeetingAdmin(admin.ModelAdmin):
    list_display = ('committee', 'title', 'date', 'status', 'duration_minutes', 'location')
    list_filter = ('status', 'committee')
    search_fields = ('title', 'agenda', 'minutes')
    ordering = ('-date',)
    inlines = [MeetingDecisionInline]


@admin.register(MeetingDecision)
class MeetingDecisionAdmin(admin.ModelAdmin):
    list_display = ('decision_number', 'title', 'meeting', 'assigned_to', 'priority', 'status', 'due_date')
    list_filter = ('status', 'priority')
    search_fields = ('decision_number', 'title', 'description')
    ordering = ('-created_at',)


# ==========================================
# STRATEGIC OBJECTIVE ADMIN
# ==========================================

@admin.register(StrategicObjective)
class StrategicObjectiveAdmin(admin.ModelAdmin):
    list_display = ('title', 'status', 'priority', 'progress', 'owner', 'target_date')
    list_filter = ('status', 'priority')
    search_fields = ('title', 'title_en', 'description')
