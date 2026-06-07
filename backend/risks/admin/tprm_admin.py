"""
Django admin registrations for TPRM models:
    Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding
"""

from django.contrib import admin

from ..models import (
    Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding,
)


class VendorContractInline(admin.TabularInline):
    model = VendorContract
    extra = 0
    fields = ('contract_number', 'title', 'start_date', 'end_date', 'annual_value', 'currency')
    readonly_fields = ()


class VendorAssessmentInline(admin.TabularInline):
    model = VendorAssessment
    extra = 0
    fields = ('assessment_type', 'status', 'inherent_risk_score', 'residual_risk_score', 'assessed_by', 'next_review_date')
    readonly_fields = ()


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ('name', 'vendor_type', 'criticality', 'status', 'owner', 'next_review_date', 'created_at')
    list_filter  = ('status', 'criticality', 'vendor_type', 'country')
    search_fields = ('name', 'name_ar', 'legal_name', 'commercial_reg', 'primary_contact_name', 'primary_contact_email')
    ordering = ('-created_at',)
    date_hierarchy = 'created_at'
    inlines = [VendorContractInline, VendorAssessmentInline]
    fieldsets = (
        ('Identity', {
            'fields': (
                'name', 'name_ar', 'legal_name', 'commercial_reg', 'country', 'website',
                'primary_contact_name', 'primary_contact_email', 'primary_contact_phone',
            ),
        }),
        ('Classification', {
            'fields': ('vendor_type', 'criticality', 'status'),
        }),
        ('Risk Posture', {
            'fields': ('inherent_risk_score', 'residual_risk_score', 'services'),
        }),
        ('Ownership & Dates', {
            'fields': ('owner', 'onboarding_date', 'termination_date', 'next_review_date'),
        }),
        ('Metadata', {
            'fields': ('notes', 'created_by', 'created_at', 'updated_at'),
        }),
    )
    readonly_fields = ('created_at', 'updated_at')


@admin.register(VendorContract)
class VendorContractAdmin(admin.ModelAdmin):
    list_display = ('contract_number', 'vendor', 'start_date', 'end_date', 'annual_value', 'currency', 'renewal_type')
    list_filter  = ('renewal_type', 'has_dpa', 'has_sla', 'currency')
    search_fields = ('contract_number', 'title', 'vendor__name')
    ordering = ('-start_date',)
    date_hierarchy = 'start_date'


class VendorAssessmentFindingInline(admin.TabularInline):
    model = VendorAssessmentFinding
    extra = 0
    fields = ('title', 'severity', 'status', 'due_date')


@admin.register(VendorAssessment)
class VendorAssessmentAdmin(admin.ModelAdmin):
    list_display = (
        'vendor', 'assessment_type', 'status',
        'inherent_risk_score', 'residual_risk_score',
        'assessed_by', 'assessed_at', 'next_review_date',
    )
    list_filter  = ('status', 'assessment_type')
    search_fields = ('vendor__name', 'findings_summary')
    ordering = ('-created_at',)
    date_hierarchy = 'created_at'
    inlines = [VendorAssessmentFindingInline]


@admin.register(VendorAssessmentFinding)
class VendorAssessmentFindingAdmin(admin.ModelAdmin):
    list_display = ('title', 'assessment', 'severity', 'status', 'due_date', 'closed_at')
    list_filter  = ('severity', 'status')
    search_fields = ('title', 'description', 'assessment__vendor__name')
    ordering = ('-created_at',)
