"""
Third-Party Risk Management (TPRM) — Phase 1
============================================
Domain models for vendor lifecycle and due-diligence assessments:
    - Vendor                   → the third party itself
    - VendorContract           → legal agreements tied to a vendor
    - VendorAssessment         → periodic / event-driven risk assessments
    - VendorAssessmentFinding  → open findings from an assessment

Services a vendor provides live on Vendor.services (JSONField) —
intentionally denormalized to keep the model surface small in Phase 1.
"""

from django.db import models
from django.conf import settings


class Vendor(models.Model):
    """Top-level third-party entity the organization deals with."""

    VENDOR_TYPES = [
        ('technology',   'Technology / SaaS'),
        ('hosting',      'Hosting / Cloud Infrastructure'),
        ('consulting',   'Consulting'),
        ('legal',        'Legal'),
        ('financial',    'Financial Services'),
        ('hardware',     'Hardware / Equipment'),
        ('outsourcing',  'Outsourcing / Managed Services'),
        ('other',        'Other'),
    ]

    CRITICALITY_LEVELS = [
        ('low',      'Low'),
        ('medium',   'Medium'),
        ('high',     'High'),
        ('critical', 'Critical'),
    ]

    STATUS_CHOICES = [
        ('prospective', 'Prospective'),
        ('active',      'Active'),
        ('suspended',   'Suspended'),
        ('terminated',  'Terminated'),
    ]

    # ── Identity ─────────────────────────────────────────────────────────────
    name            = models.CharField(max_length=200, verbose_name='Vendor Name')
    name_ar         = models.CharField(max_length=200, blank=True, verbose_name='الاسم بالعربية')
    legal_name      = models.CharField(max_length=255, blank=True, verbose_name='Legal Name')
    commercial_reg  = models.CharField(max_length=50, blank=True, verbose_name='Commercial Registration')
    country         = models.CharField(max_length=80, blank=True, verbose_name='Country')
    website         = models.URLField(blank=True, verbose_name='Website')
    primary_contact_name  = models.CharField(max_length=150, blank=True, verbose_name='Primary Contact')
    primary_contact_email = models.EmailField(blank=True, verbose_name='Contact Email')
    primary_contact_phone = models.CharField(max_length=50, blank=True, verbose_name='Contact Phone')

    # ── Classification ───────────────────────────────────────────────────────
    vendor_type = models.CharField(
        max_length=20, choices=VENDOR_TYPES, default='other',
        verbose_name='Vendor Type',
    )
    criticality = models.CharField(
        max_length=10, choices=CRITICALITY_LEVELS, default='medium',
        verbose_name='Criticality',
    )
    status = models.CharField(
        max_length=15, choices=STATUS_CHOICES, default='prospective',
        verbose_name='Status',
    )

    # ── Services (denormalized — see module docstring) ──────────────────────
    # Schema: [{"name": str, "data_classification": "none|internal|confidential|restricted",
    #           "processes_pii": bool}]
    services = models.JSONField(
        default=list, blank=True,
        verbose_name='Services Provided',
        help_text='List of service objects with name, data_classification, processes_pii',
    )

    # ── Risk posture (manual entry in Phase 1 — Assessment Wizard is Phase 2) ─
    inherent_risk_score = models.IntegerField(
        null=True, blank=True,
        verbose_name='Inherent Risk Score',
        help_text='Score 1–25 before controls (manual entry in Phase 1)',
    )
    residual_risk_score = models.IntegerField(
        null=True, blank=True,
        verbose_name='Residual Risk Score',
        help_text='Score 1–25 after controls',
    )

    # ── Ownership & dates ────────────────────────────────────────────────────
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='owned_vendors',
        verbose_name='Relationship Owner',
    )
    onboarding_date  = models.DateField(null=True, blank=True, verbose_name='Onboarding Date')
    termination_date = models.DateField(null=True, blank=True, verbose_name='Termination Date')
    next_review_date = models.DateField(null=True, blank=True, verbose_name='Next Review Date')

    notes = models.TextField(blank=True, verbose_name='Notes')

    # ── Timestamps ───────────────────────────────────────────────────────────
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='created_vendors',
        verbose_name='Created By',
    )

    class Meta:
        app_label = 'risks'
        db_table = 'vendors'
        verbose_name = 'Vendor'
        verbose_name_plural = 'Vendors'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['criticality']),
            models.Index(fields=['vendor_type']),
            models.Index(fields=['next_review_date']),
        ]

    def __str__(self):
        return f'{self.name} ({self.get_criticality_display()})'

    @property
    def active_contracts_count(self):
        from django.utils import timezone
        today = timezone.now().date()
        return self.contracts.filter(
            models.Q(end_date__isnull=True) | models.Q(end_date__gte=today)
        ).count()

    @property
    def open_findings_count(self):
        return VendorAssessmentFinding.objects.filter(
            assessment__vendor=self,
            status__in=('open', 'in_progress'),
        ).count()


class VendorContract(models.Model):
    """Legal contract tied to a vendor."""

    RENEWAL_TYPES = [
        ('auto',      'Auto-renewal'),
        ('manual',    'Manual renewal'),
        ('one_time',  'One-time'),
    ]

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name='contracts',
        verbose_name='Vendor',
    )
    contract_number = models.CharField(max_length=80, verbose_name='Contract Number')
    title           = models.CharField(max_length=255, blank=True, verbose_name='Title')
    start_date      = models.DateField(verbose_name='Start Date')
    end_date        = models.DateField(null=True, blank=True, verbose_name='End Date')
    annual_value    = models.DecimalField(
        max_digits=14, decimal_places=2,
        null=True, blank=True,
        verbose_name='Annual Value',
    )
    currency = models.CharField(max_length=10, default='SAR', verbose_name='Currency')
    renewal_type = models.CharField(
        max_length=10, choices=RENEWAL_TYPES, default='manual',
        verbose_name='Renewal Type',
    )
    has_dpa = models.BooleanField(default=False, verbose_name='Has DPA')
    has_sla = models.BooleanField(default=False, verbose_name='Has SLA')
    sla_summary = models.TextField(blank=True, verbose_name='SLA Summary')
    document = models.FileField(
        upload_to='vendor_contracts/%Y/%m/',
        blank=True, null=True,
        verbose_name='Contract Document',
    )
    notes = models.TextField(blank=True, verbose_name='Notes')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        db_table = 'vendor_contracts'
        verbose_name = 'Vendor Contract'
        verbose_name_plural = 'Vendor Contracts'
        ordering = ['-start_date']
        indexes = [
            models.Index(fields=['vendor', '-start_date'], name='idx_vcontract_vendor_start'),
            models.Index(fields=['end_date']),
        ]

    def __str__(self):
        return f'{self.vendor.name} — {self.contract_number}'


class VendorAssessment(models.Model):
    """Due-diligence / security assessment performed on a vendor."""

    ASSESSMENT_TYPES = [
        ('initial',         'Initial Due Diligence'),
        ('annual',          'Annual Re-assessment'),
        ('incident_driven', 'Incident-driven'),
        ('ad_hoc',          'Ad-hoc'),
    ]

    STATUS_CHOICES = [
        ('draft',        'Draft'),
        ('in_progress',  'In Progress'),
        ('submitted',    'Submitted for Review'),
        ('reviewed',     'Reviewed'),
        ('approved',     'Approved'),
    ]

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name='assessments',
        verbose_name='Vendor',
    )
    assessment_type = models.CharField(
        max_length=20, choices=ASSESSMENT_TYPES, default='initial',
        verbose_name='Assessment Type',
    )
    status = models.CharField(
        max_length=15, choices=STATUS_CHOICES, default='draft',
        verbose_name='Status',
    )

    # Scoring — entered manually in Phase 1
    inherent_risk_score = models.IntegerField(
        null=True, blank=True,
        verbose_name='Inherent Risk Score',
        help_text='1–25, manual entry in Phase 1',
    )
    residual_risk_score = models.IntegerField(
        null=True, blank=True,
        verbose_name='Residual Risk Score',
        help_text='1–25, manual entry in Phase 1',
    )

    # Phase 2 will populate this via the Assessment Wizard; Phase 1 accepts
    # freeform JSON so the contract is stable across phases.
    questionnaire_responses = models.JSONField(
        default=dict, blank=True,
        verbose_name='Questionnaire Responses',
    )

    findings_summary = models.TextField(blank=True, verbose_name='Findings Summary')

    assessed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='vendor_assessments_conducted',
        verbose_name='Assessed By',
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='vendor_assessments_reviewed',
        verbose_name='Reviewed By',
    )

    assessed_at      = models.DateTimeField(null=True, blank=True, verbose_name='Assessed At')
    reviewed_at      = models.DateTimeField(null=True, blank=True, verbose_name='Reviewed At')
    next_review_date = models.DateField(null=True, blank=True, verbose_name='Next Review Date')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        db_table = 'vendor_assessments'
        verbose_name = 'Vendor Assessment'
        verbose_name_plural = 'Vendor Assessments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['vendor', '-created_at'], name='idx_vassess_vendor_date'),
            models.Index(fields=['status']),
        ]

    def __str__(self):
        return f'{self.vendor.name} — {self.get_assessment_type_display()} ({self.get_status_display()})'


class VendorAssessmentFinding(models.Model):
    """Single finding raised during a vendor assessment."""

    SEVERITY_LEVELS = [
        ('low',      'Low'),
        ('medium',   'Medium'),
        ('high',     'High'),
        ('critical', 'Critical'),
    ]

    STATUS_CHOICES = [
        ('open',        'Open'),
        ('in_progress', 'In Progress'),
        ('closed',      'Closed'),
        ('wont_fix',    "Won't Fix"),
    ]

    assessment = models.ForeignKey(
        VendorAssessment,
        on_delete=models.CASCADE,
        related_name='findings',
        verbose_name='Assessment',
    )
    title    = models.CharField(max_length=255, verbose_name='Title')
    severity = models.CharField(
        max_length=10, choices=SEVERITY_LEVELS, default='medium',
        verbose_name='Severity',
    )
    status = models.CharField(
        max_length=15, choices=STATUS_CHOICES, default='open',
        verbose_name='Status',
    )
    description    = models.TextField(blank=True, verbose_name='Description')
    recommendation = models.TextField(blank=True, verbose_name='Recommendation')
    due_date = models.DateField(null=True, blank=True, verbose_name='Due Date')
    closed_at = models.DateTimeField(null=True, blank=True, verbose_name='Closed At')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        db_table = 'vendor_assessment_findings'
        verbose_name = 'Vendor Assessment Finding'
        verbose_name_plural = 'Vendor Assessment Findings'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['assessment', 'status'], name='idx_vfinding_assess_status'),
            models.Index(fields=['severity']),
        ]

    def __str__(self):
        return f'{self.title} [{self.get_severity_display()}]'
