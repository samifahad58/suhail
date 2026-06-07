"""
Django admin registrations for risk-related models — سهيل GRC Platform
Covers: Department, Risk, CRMSUser, Asset, ImpactCriteria, LikelihoodCriteria,
        RiskMatrix, RiskRegister, TreatmentPlan, RiskLibrary,
        EvidenceFile, AuditLog, Notification, RiskSnapshot
"""

from django.contrib import admin
from django.utils.html import format_html

from ..models import (
    Asset, CRMSUser, Department,
    Risk, RiskRegister, TreatmentPlan, RiskLibrary,
    ImpactCriteria, LikelihoodCriteria, RiskMatrix,
    EvidenceFile, AuditLog, Notification, RiskSnapshot,
)


# ==========================================
# CORE MODEL ADMINS
# ==========================================

@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    """Admin configuration for Department"""
    list_display = ['name', 'code', 'manager_name']
    search_fields = ['name', 'code', 'manager_name']
    list_filter = ['name']
    ordering = ['name']


@admin.register(Risk)
class RiskAdmin(admin.ModelAdmin):
    """Admin configuration for Risk model"""
    list_display = [
        'risk_id', 'title', 'inherent_score', 'residual_score',
        'owner', 'implementation_status', 'created_at'
    ]
    search_fields = ['risk_id', 'title', 'description']
    list_filter = [
        'implementation_status', 'inherent_score', 'residual_score',
        'owner', 'created_at'
    ]
    ordering = ['-created_at']

    fieldsets = (
        ('Basic Information', {
            'fields': (
                'risk_id', 'title', 'description', 'risk_area'
            )
        }),
        ('Risk Analysis', {
            'fields': (
                'inherent_impact', 'inherent_likelihood', 'inherent_score',
                'residual_impact', 'residual_likelihood', 'residual_score'
            )
        }),
        ('Ownership', {
            'fields': ('owner', 'assessor')
        }),
        ('Assets', {
            'fields': ('assets',)
        }),
        ('Status', {
            'fields': ('implementation_status',)
        }),
    )


@admin.register(CRMSUser)
class UserAdmin(admin.ModelAdmin):
    """Enhanced admin configuration for CRMSUser"""
    list_display = ('username', 'full_name', 'email', 'role', 'department', 'is_active', 'created_at')
    list_filter = ('role', 'department', 'is_active', 'created_at')
    search_fields = ('username', 'full_name', 'email', 'role')
    ordering = ('username',)
    readonly_fields = ('created_at',)

    fieldsets = (
        ('Basic Information', {
            'fields': ('username', 'email', 'full_name', 'password_hash')
        }),
        ('Role & Department', {
            'fields': ('role', 'department', 'is_active')
        }),
        ('Contact Information', {
            'fields': ('phone',)
        }),
        ('System Information', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )


@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    """Enhanced admin configuration for Asset"""
    list_display = ('name', 'environment', 'classification', 'owner', 'criticality_level', 'created_at')
    list_filter = ('environment', 'classification', 'owner__department', 'created_at')
    search_fields = ('name', 'description', 'owner__full_name', 'owner__email')
    ordering = ('name',)
    readonly_fields = ('created_at',)

    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'description', 'environment', 'classification')
        }),
        ('CIA Impact', {
            'fields': ('confidentiality', 'integrity', 'availability')
        }),
        ('Ownership', {
            'fields': ('owner',)
        }),
        ('System Information', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )

    def criticality_level(self, obj):
        """Display asset criticality with color coding"""
        asset_value = obj.asset_value_property  # Use the renamed property
        if asset_value >= 4:
            return format_html('<span style="color: #d32f2f; font-weight: bold;">Critical</span>')
        elif asset_value >= 3:
            return format_html('<span style="color: #f57c00; font-weight: bold;">High</span>')
        elif asset_value >= 2:
            return format_html('<span style="color: #fbc02d; font-weight: bold;">Medium</span>')
        else:
            return format_html('<span style="color: #388e3c; font-weight: bold;">Low</span>')
    criticality_level.short_description = 'Criticality'


@admin.register(ImpactCriteria)
class ImpactCriteriaAdmin(admin.ModelAdmin):
    """Admin configuration for Impact Criteria"""
    list_display = ('value', 'name', 'description')
    list_filter = ('value',)
    search_fields = ('name', 'description')
    ordering = ('value',)


@admin.register(LikelihoodCriteria)
class LikelihoodCriteriaAdmin(admin.ModelAdmin):
    """Admin configuration for Likelihood Criteria"""
    list_display = ('value', 'name', 'description')
    list_filter = ('value',)
    search_fields = ('name', 'description')
    ordering = ('value',)


@admin.register(RiskMatrix)
class RiskMatrixAdmin(admin.ModelAdmin):
    """Admin configuration for Risk Matrix"""
    list_display = ('likelihood', 'impact', 'score', 'risk_level', 'color_display', 'action_required')
    list_filter = ('risk_level', 'likelihood', 'impact')
    search_fields = ('risk_level', 'action_required')
    ordering = ('likelihood', 'impact')

    def color_display(self, obj):
        """Display color as actual color"""
        if obj.color_code:
            return format_html(
                '<span style="background-color: {}; padding: 2px 8px; border-radius: 3px; color: white;">{}</span>',
                obj.color_code, obj.color_code
            )
        return obj.color_code
    color_display.short_description = 'Color'


# ==========================================
# RISK MANAGEMENT ADMINS
# ==========================================

@admin.register(RiskRegister)
class RiskRegisterAdmin(admin.ModelAdmin):
    """Comprehensive admin configuration for Risk Register"""
    list_display = (
        'risk_unique_id',
        'risk_title',
        'inherent_score',
        'residual_score',
        'treatment_strategy',
        'implementation_status',
        'due_date',
        'created_at',
    )
    list_filter = (
        'treatment_strategy',
        'implementation_status',
        'due_date',
        'created_at',
    )
    search_fields = (
        'risk_unique_id',
        'risk_title',
        'description',
        'current_control_description',
        'associated_threats',
        'associated_vulnerability',
        'threat_source',
    )
    ordering = ('-created_at',)
    readonly_fields = ('created_at', 'updated_at', 'inherent_score', 'residual_score', 'date')

    fieldsets = (
        ('Basic Information', {
            'fields': (
                'risk_unique_id',
                'risk_id',
                'risk_title',
                'assets',
                'associated_threats',
                'associated_vulnerability',
                'risk_area',
                'tactical_risk',
                'description',
                'threat_source',
            )
        }),
        ('Risk Analysis', {
            'fields': (
                'inherent_likelihood', 'inherent_impact', 'inherent_score',
                'inherent_evaluation_status',
                'current_control_description', 'current_control_type', 'control_effectiveness',
                'residual_likelihood', 'residual_impact', 'residual_score',
                'residual_evaluation_status',
            )
        }),
        ('Risk Management', {
            'fields': (
                'assessed_by_primary', 'assessed_by_secondary',
                'owner_primary', 'owner_secondary',
                'action_plan',
                'treatment_strategy',
                'treatment_control_type',
                'start_date',
                'due_date',
                'implementation_status',
            )
        }),
        ('System Information', {
            'fields': ('date', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def risk_level_display(self, obj):
        """Display risk level with color coding"""
        if obj.inherent_score >= 16:
            return format_html('<span style="color: #d32f2f; font-weight: bold;">Critical</span>')
        elif obj.inherent_score >= 10:
            return format_html('<span style="color: #f57c00; font-weight: bold;">High</span>')
        elif obj.inherent_score >= 5:
            return format_html('<span style="color: #fbc02d; font-weight: bold;">Medium</span>')
        else:
            return format_html('<span style="color: #388e3c; font-weight: bold;">Low</span>')
    risk_level_display.short_description = 'Risk Level'

    def days_overdue(self, obj):
        """Calculate and display days overdue"""
        if obj.due_date:
            from django.utils import timezone
            days_overdue = (timezone.now().date() - obj.due_date).days
            if days_overdue > 0:
                return format_html('<span style="color: #d32f2f; font-weight: bold;">{} days</span>', days_overdue)
            else:
                return format_html('<span style="color: #388e3c;">{} days</span>', abs(days_overdue))
        return '-'
    days_overdue.short_description = 'Days Overdue'

    def get_queryset(self, request):
        """Optimize queryset with related objects"""
        queryset = super().get_queryset(request)
        return queryset.select_related(
            'inherent_likelihood', 'inherent_impact',
            'residual_likelihood', 'residual_impact',
            'assessed_by_primary', 'assessed_by_secondary',
            'owner_primary', 'owner_secondary',
        ).prefetch_related('assets')


@admin.register(TreatmentPlan)
class TreatmentPlanAdmin(admin.ModelAdmin):
    """Enhanced admin configuration for Treatment Plans"""
    list_display = ('action_item', 'risk', 'assigned_to', 'status', 'deadline', 'days_until_deadline', 'is_overdue_display')
    list_filter = ('status', 'assigned_to__department', 'deadline')
    search_fields = (
        'action_item', 'risk__risk_title', 'risk__risk_unique_id',
        'assigned_to__full_name', 'assigned_to__email'
    )
    ordering = ('deadline',)

    def days_until_deadline(self, obj):
        """Calculate days until deadline"""
        if obj.deadline:
            from django.utils import timezone
            days = (obj.deadline - timezone.now().date()).days
            if days < 0:
                return format_html('<span style="color: #d32f2f; font-weight: bold;">{} days overdue</span>', abs(days))
            elif days <= 3:
                return format_html('<span style="color: #f57c00; font-weight: bold;">{} days</span>', days)
            else:
                return f"{days} days"
        return '-'
    days_until_deadline.short_description = 'Days Until Deadline'

    def is_overdue_display(self, obj):
        """Display overdue status"""
        if obj.deadline and obj.status not in ['Completed', 'Closed']:
            from django.utils import timezone
            is_overdue = timezone.now().date() > obj.deadline
            if is_overdue:
                return format_html('<span style="color: #d32f2f; font-weight: bold;">Overdue</span>')
        return '-'
    is_overdue_display.short_description = 'Overdue'


@admin.register(RiskLibrary)
class RiskLibraryAdmin(admin.ModelAdmin):
    """Admin configuration for Risk Library"""
    list_display = ('tactical_risk', 'risk_taxonomy', 'vulnerability_preview', 'scenario_preview')
    list_filter = ('risk_taxonomy',)
    search_fields = ('tactical_risk', 'risk_taxonomy', 'vulnerability', 'risk_scenario')
    ordering = ('risk_taxonomy', 'tactical_risk')

    def vulnerability_preview(self, obj):
        if obj.vulnerability:
            return obj.vulnerability[:100] + '...' if len(obj.vulnerability) > 100 else obj.vulnerability
        return '-'
    vulnerability_preview.short_description = 'Vulnerability'

    def scenario_preview(self, obj):
        if obj.risk_scenario:
            return obj.risk_scenario[:100] + '...' if len(obj.risk_scenario) > 100 else obj.risk_scenario
        return '-'
    scenario_preview.short_description = 'Risk Scenario'


# ==========================================
# EVIDENCE & AUDIT ADMINS
# ==========================================

@admin.register(EvidenceFile)
class EvidenceFileAdmin(admin.ModelAdmin):
    """Admin configuration for EvidenceFile"""
    list_display = ('file_path', 'risk', 'description', 'uploaded_by', 'uploaded_at')
    list_filter = ('risk', 'uploaded_by', 'uploaded_at')
    search_fields = ('file_path', 'description', 'risk__risk_title')
    readonly_fields = ('uploaded_at',)


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    """Admin configuration for AuditLog"""
    list_display = ('user', 'action_type', 'object_type', 'object_name', 'timestamp')
    list_filter = ('action_type', 'object_type', 'user', 'timestamp')
    search_fields = ('action_type', 'object_type', 'user__full_name', 'user__email', 'object_name')
    readonly_fields = ('timestamp', 'ip_address', 'user_agent')

    def has_add_permission(self, request):
        """Prevent manual creation of audit logs"""
        return False

    def has_change_permission(self, request, obj=None):
        """Prevent manual editing of audit logs"""
        return False


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    """Admin configuration for Notification"""
    list_display = ('title', 'recipient', 'is_read', 'risk', 'created_at')
    list_filter = ('is_read', 'recipient__department', 'created_at')
    search_fields = ('title', 'message', 'recipient__full_name', 'risk__risk_title')
    readonly_fields = ('created_at',)


@admin.register(RiskSnapshot)
class RiskSnapshotAdmin(admin.ModelAdmin):
    """Admin configuration for RiskSnapshot"""
    list_display = ('period_name', 'snapshot_date', 'total_risks', 'critical_risks', 'created_at')
    list_filter = ('snapshot_date', 'created_at')
    search_fields = ('period_name',)
    readonly_fields = ('created_at',)
