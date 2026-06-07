from django.conf import settings
from django.db import models
from django.utils import timezone

from ..risk_engine import calculate_risk, calculate_residual_score, band_for_score


class Asset(models.Model):
    """Assets inventory management"""
    ENVIRONMENT_CHOICES = [
        ('On-Premises', 'On-Premises'),
        ('Cloud', 'Cloud'),
        ('Hybrid', 'Hybrid'),
    ]

    CLASSIFICATION_CHOICES = [
        ('Public', 'Public'),
        ('Restricted', 'Restricted'),
        ('Confidential', 'Confidential'),
        ('Top Secret', 'Top Secret'),
    ]

    name = models.CharField(max_length=200, verbose_name="Asset Name")
    description = models.TextField(blank=True, null=True)
    environment = models.CharField(max_length=20, choices=ENVIRONMENT_CHOICES, default='On-Premises')
    classification = models.CharField(max_length=20, choices=CLASSIFICATION_CHOICES, default='Restricted')
    confidentiality = models.IntegerField(default=3, help_text="Confidentiality rating (1-5)")
    integrity = models.IntegerField(default=3, help_text="Integrity rating (1-5)")
    availability = models.IntegerField(default=3, help_text="Availability rating (1-5)")
    owner = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='owned_assets')
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def asset_value_property(self):
        """Calculate asset value based on CIA triad"""
        return max(self.confidentiality, self.integrity, self.availability)

    class Meta:
        db_table = 'assets'
        verbose_name = "Asset"
        verbose_name_plural = "Assets"
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.classification})"


class RiskLibrary(models.Model):
    """
    Risk library — aligned with the CRMS Risk Library Excel file.
    Columns: Risk Taxonomy | Tactical Risks | Vulnerability | Risk Scenario
    """
    risk_taxonomy = models.CharField(max_length=255, blank=True, null=True, verbose_name="Risk Taxonomy")
    tactical_risk = models.CharField(max_length=255, blank=True, null=True, verbose_name="Tactical Risk")
    vulnerability = models.TextField(blank=True, null=True, verbose_name="Vulnerability")
    risk_scenario = models.TextField(blank=True, null=True, verbose_name="Risk Scenario")

    class Meta:
        db_table = 'risk_library'
        verbose_name = "Risk Library"
        verbose_name_plural = "Risk Library"
        ordering = ['risk_taxonomy', 'tactical_risk']

    def __str__(self):
        return f"{self.risk_taxonomy} — {self.tactical_risk}"


class Risk(models.Model):
    """Basic Risk Model for Admin compatibility"""
    title = models.CharField(max_length=255, verbose_name="Risk Title")
    description = models.TextField(verbose_name="Risk Description")
    risk_area = models.CharField(max_length=50, blank=True, null=True, verbose_name="Risk Area")

    # Risk Analysis
    inherent_impact = models.ForeignKey('ImpactCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='inherent_impact_basic_risks')
    inherent_likelihood = models.ForeignKey('LikelihoodCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                            related_name='inherent_likelihood_basic_risks')
    inherent_score = models.IntegerField(blank=True, null=True, editable=False, verbose_name="Inherent Score (Computed)")

    residual_impact = models.ForeignKey('ImpactCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='residual_impact_basic_risks')
    residual_likelihood = models.ForeignKey('LikelihoodCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                            related_name='residual_likelihood_basic_risks')
    residual_score = models.IntegerField(blank=True, null=True, editable=False, verbose_name="Residual Score (Computed)")

    # Ownership
    owner = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                              related_name='owned_basic_risks')
    assessor = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                                 related_name='assessed_basic_risks')

    # Assets
    assets = models.ManyToManyField(Asset, related_name='basic_risks', blank=True, verbose_name="Assets")

    # Metadata
    risk_id = models.CharField(max_length=50, unique=True, blank=True, null=True, verbose_name="Risk ID")
    implementation_status = models.CharField(max_length=50, blank=True, null=True, verbose_name="Implementation Status")

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Created At")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Updated At")

    class Meta:
        db_table = 'basic_risks'
        verbose_name = "Risk"
        verbose_name_plural = "Risks"
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        """Calculate scores using NFCRM methodology with safe checks."""
        try:
            if self.inherent_likelihood is not None and self.inherent_impact is not None:
                inh = calculate_risk(self.inherent_likelihood.value, self.inherent_impact.value)
                self.inherent_score = inh.get('score')
        except Exception:
            pass

        try:
            if self.residual_likelihood is not None and self.residual_impact is not None:
                res = calculate_risk(self.residual_likelihood.value, self.residual_impact.value)
                self.residual_score = res.get('score')
        except Exception:
            pass

        if not self.risk_id:
            try:
                from django.db.models import Max
                max_id = Risk.objects.aggregate(Max('id'))['id__max'] or 0
                self.risk_id = f"RSK-{1000 + max_id + 1}"
            except Exception:
                self.risk_id = "RSK-UNASSIGNED"

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.risk_id} - {self.title}"

    @property
    def inherent_level(self):
        """Convenience property returning band level label for inherent score."""
        if self.inherent_score is None:
            return None
        return band_for_score(self.inherent_score).get('level')

    @property
    def residual_level(self):
        """Convenience property returning band level label for residual score."""
        if self.residual_score is None:
            return None
        return band_for_score(self.residual_score).get('level')


class RiskRegister(models.Model):
    """Main risk register with exact Excel field order"""
    TREATMENT_STRATEGY_CHOICES = [
        ('Mitigate', 'Mitigate'),
        ('Accept', 'Accept'),
        ('Avoid', 'Avoid'),
        ('Transfer', 'Transfer'),
    ]

    STATUS_CHOICES = [
        ('Open', 'Open'),
        ('In Progress', 'In Progress'),
        ('Closed', 'Closed'),
        ('Accepted', 'Accepted'),
        ('Draft', 'Draft'),
        ('Assessed', 'Assessed'),
        ('Treated', 'Treated'),
    ]

    # ==========================================
    # 1. Risk Identification
    # ==========================================
    assets = models.ManyToManyField(Asset, related_name='risks', blank=True, verbose_name="Assets")
    associated_threats = models.TextField(blank=True, null=True, verbose_name="Associated Threats")
    associated_vulnerability = models.TextField(blank=True, null=True, verbose_name="Associated Vulnerability")
    risk_title = models.CharField(max_length=255, verbose_name="Risk Title")
    risk_area = models.CharField(max_length=50, blank=True, null=True, verbose_name="Risk Area")
    tactical_risk = models.CharField(max_length=255, blank=True, null=True, verbose_name="Tactical Risk")
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    threat_source = models.CharField(max_length=255, blank=True, null=True, verbose_name="Threat Source")

    # ==========================================
    # 2. Inherent Risk Analysis
    # ==========================================
    inherent_impact = models.ForeignKey('ImpactCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='inherent_impact_risks')
    inherent_likelihood = models.ForeignKey('LikelihoodCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                            related_name='inherent_likelihood_risks')
    inherent_score = models.IntegerField(blank=True, null=True, editable=False, verbose_name="Inherent Score (Computed)")
    inherent_evaluation_status = models.CharField(max_length=50, blank=True, null=True, verbose_name="Inherent Evaluation Status")

    # ==========================================
    # 3. Current Control
    # ==========================================
    current_control_description = models.TextField(blank=True, null=True, verbose_name="Current Control Description")
    current_control_type = models.CharField(max_length=100, blank=True, null=True, verbose_name="Current Control Type")
    control_effectiveness = models.FloatField(blank=True, null=True, help_text="Control effectiveness (0-100 percent or 0-5 scale)", verbose_name="Control Effectiveness")

    # ==========================================
    # 4. Residual Risk Analysis
    # ==========================================
    residual_impact = models.ForeignKey('ImpactCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='residual_impact_risks')
    residual_likelihood = models.ForeignKey('LikelihoodCriteria', on_delete=models.SET_NULL, null=True, blank=True,
                                            related_name='residual_likelihood_risks')
    residual_score = models.IntegerField(blank=True, null=True, editable=False, verbose_name="Residual Score (Computed)")
    residual_evaluation_status = models.CharField(max_length=50, blank=True, null=True, verbose_name="Residual Evaluation Status")

    # ==========================================
    # 5. Risk Assessor
    # ==========================================
    assessed_by_primary = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                                            related_name='assessed_primary_risks')
    assessed_by_secondary = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                                              related_name='assessed_secondary_risks')

    # ==========================================
    # 6. Risk Owner
    # ==========================================
    owner_primary = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                                      related_name='owner_primary_risks')
    owner_secondary = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='owner_secondary_risks')

    # ==========================================
    # 7. Treatment Plan
    # ==========================================
    action_plan = models.TextField(blank=True, null=True, verbose_name="Action Plan")
    treatment_strategy = models.CharField(max_length=20, choices=TREATMENT_STRATEGY_CHOICES,
                                          blank=True, null=True, default='Mitigate')
    treatment_control_type = models.CharField(max_length=50, blank=True, null=True, verbose_name="Treatment Control Type")
    start_date = models.DateField(blank=True, null=True, verbose_name="Start Date")
    due_date = models.DateField(blank=True, null=True, verbose_name="Due Date")

    # Ownership (Excel Blueprint Section 6)
    assessor = models.CharField(max_length=255, blank=True, null=True, verbose_name="Risk Assessor")

    # 8. Metadata
    # ==========================================
    risk_id = models.CharField(max_length=50, unique=True, blank=True, null=True, verbose_name="Risk ID")
    date = models.DateField(auto_now_add=True, verbose_name="Date Created")
    implementation_status = models.CharField(max_length=50, blank=True, null=True, verbose_name="Implementation Status")

    # Legacy fields for backward compatibility
    risk_unique_id = models.CharField(max_length=20, unique=True, blank=True, null=True)
    library_reference = models.ForeignKey(RiskLibrary, on_delete=models.SET_NULL, null=True, blank=True,
                                          related_name='registered_risks')

    # ==========================================
    # Library Source Tracking
    # ==========================================
    library_source = models.ForeignKey(
        RiskLibrary, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='sourced_risks',
        verbose_name="Library Source"
    )

    risk_taxonomy = models.CharField(max_length=255, blank=True, null=True, verbose_name="Risk Taxonomy")
    vulnerability = models.TextField(blank=True, null=True, verbose_name="Vulnerability (from Library)")
    risk_scenario = models.TextField(blank=True, null=True, verbose_name="Risk Scenario (from Library)")

    # ==========================================
    # TPRM linkage — optional third-party owner of this risk
    # ==========================================
    vendor = models.ForeignKey(
        'Vendor',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='risks',
        verbose_name='Related Vendor',
    )

    source = models.CharField(
        max_length=20, default='register', db_index=True,
        verbose_name="Record Source"
    )
    assessment_batch = models.CharField(max_length=60, null=True, blank=True, db_index=True,
                                        verbose_name="Assessment Batch ID")

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'risk_register'
        verbose_name = "Risk Register"
        verbose_name_plural = "Risk Register"
        ordering = ['-created_at']
        indexes = [
            models.Index(
                fields=['implementation_status', 'inherent_score'],
                name='idx_risk_status_score',
            ),
            models.Index(
                fields=['owner_primary', 'created_at'],
                name='idx_risk_owner_created',
            ),
        ]

    def save(self, *args, **kwargs):
        """Calculate scores using NFCRM methodology with safe checks."""
        try:
            if self.inherent_likelihood is not None and self.inherent_impact is not None:
                inh = calculate_risk(self.inherent_likelihood.value, self.inherent_impact.value)
                self.inherent_score = inh.get('score')
        except Exception:
            pass

        try:
            if self.residual_likelihood is not None and self.residual_impact is not None:
                res = calculate_risk(self.residual_likelihood.value, self.residual_impact.value)
                self.residual_score = res.get('score')
            elif self.control_effectiveness is not None and self.inherent_score is not None:
                res = calculate_residual_score(self.inherent_score, self.control_effectiveness)
                self.residual_score = res.get('score')
        except Exception:
            pass

        if not self.risk_unique_id:
            try:
                from django.db.models import Max
                max_id = RiskRegister.objects.aggregate(Max('id'))['id__max'] or 0
                self.risk_unique_id = f"CSR-{1000 + max_id + 1}"
            except Exception:
                self.risk_unique_id = "CSR-UNASSIGNED"

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.risk_unique_id} - {self.risk_title}"

    @property
    def inherent_level(self):
        """Convenience property returning band level label for inherent score."""
        if self.inherent_score is None:
            return None
        return band_for_score(self.inherent_score).get('level')

    @property
    def residual_level(self):
        """Convenience property returning band level label for residual score."""
        if self.residual_score is None:
            return None
        return band_for_score(self.residual_score).get('level')


class TreatmentPlan(models.Model):
    """Treatment plans for risk mitigation"""
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
        ('Rejected', 'Rejected'),
    ]

    STRATEGY_CHOICES = [
        ('Mitigate', 'Mitigate'),
        ('Accept', 'Accept'),
        ('Transfer', 'Transfer'),
        ('Avoid', 'Avoid'),
    ]

    PRIORITY_CHOICES = [
        ('critical', 'Critical'),
        ('high', 'High'),
        ('medium', 'Medium'),
        ('low', 'Low'),
    ]

    risk = models.ForeignKey(RiskRegister, on_delete=models.SET_NULL, null=True, blank=True, related_name='treatment_plans')
    action_item = models.CharField(max_length=255, verbose_name="Action Item")
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    strategy = models.CharField(max_length=20, choices=STRATEGY_CHOICES, default='Mitigate', verbose_name="Strategy")
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium', verbose_name="Priority")
    assigned_to = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_treatments', db_column='assigned_to')
    start_date = models.DateField(blank=True, null=True, verbose_name="Start Date")
    deadline = models.DateField(verbose_name="Deadline")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    completion_percentage = models.IntegerField(default=0, verbose_name="Completion %")
    estimated_cost = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True, verbose_name="Estimated Cost")
    notes = models.TextField(blank=True, null=True, verbose_name="Notes")
    security_control_cc = models.ForeignKey(
        'ComplianceControl',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='treatment_plans',
        verbose_name='الضابط المرتبط',
    )
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'treatment_plan'
        verbose_name = "Treatment Plan"
        verbose_name_plural = "Treatment Plans"
        ordering = ['deadline']

    def __str__(self):
        risk_title = self.risk.risk_title if self.risk_id else 'No Risk'
        return f"{self.action_item} - {risk_title}"


class TreatmentDecisionLog(models.Model):
    """Decision log for treatment plan approvals/rejections"""
    DECISION_CHOICES = [
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('revision_requested', 'Revision Requested'),
        ('escalated', 'Escalated'),
    ]

    treatment_plan = models.ForeignKey(
        TreatmentPlan, on_delete=models.CASCADE,
        related_name='decisions', verbose_name="Treatment Plan"
    )
    decision = models.CharField(max_length=20, choices=DECISION_CHOICES, verbose_name="Decision")
    reason = models.TextField(verbose_name="Reason / Notes")
    decided_by = models.ForeignKey(
        'CRMSUser', on_delete=models.SET_NULL, null=True,
        related_name='treatment_decisions', verbose_name="Decided By"
    )
    previous_status = models.CharField(max_length=20, blank=True, verbose_name="Previous Status")
    new_status = models.CharField(max_length=20, blank=True, verbose_name="New Status")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Decision Date")

    class Meta:
        db_table = 'treatment_decision_log'
        ordering = ['-created_at']
        verbose_name = "Treatment Decision"
        verbose_name_plural = "Treatment Decisions"

    def __str__(self):
        return f"{self.get_decision_display()} — {self.treatment_plan.action_item}"


class EvidenceFile(models.Model):
    """Evidence files for risk documentation"""
    risk = models.ForeignKey(RiskRegister, on_delete=models.CASCADE, related_name='evidence_files')
    file_path = models.CharField(max_length=500, verbose_name="File Path")
    description = models.CharField(max_length=255, blank=True, null=True)
    uploaded_by = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'evidence_files'
        verbose_name = "Evidence File"
        verbose_name_plural = "Evidence Files"
        ordering = ['-uploaded_at']

    def __str__(self):
        return f"Evidence for {self.risk.risk_title}"


class Notification(models.Model):
    """System notifications"""

    NOTIFICATION_TYPE_CHOICES = [
        ('risk', 'Risk'),
        ('treatment', 'Treatment Plan'),
        ('policy', 'Policy'),
        ('audit', 'Audit'),
        ('compliance', 'Compliance'),
        ('kri', 'KRI'),
        ('system', 'System'),
    ]

    PRIORITY_CHOICES = [
        ('high', 'High'),
        ('medium', 'Medium'),
        ('low', 'Low'),
    ]

    recipient = models.ForeignKey('CRMSUser', on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=255, verbose_name="Title")
    message = models.TextField(verbose_name="Message")
    is_read = models.BooleanField(default=False, verbose_name="Is Read")
    risk = models.ForeignKey(RiskRegister, on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    notification_type = models.CharField(
        max_length=20, choices=NOTIFICATION_TYPE_CHOICES, default='system', verbose_name="Type"
    )
    priority = models.CharField(
        max_length=10, choices=PRIORITY_CHOICES, default='medium', verbose_name="Priority"
    )
    link = models.CharField(max_length=500, blank=True, verbose_name="Link")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification for {self.recipient.full_name}: {self.title}"


class RiskSnapshot(models.Model):
    """Historical risk snapshots for GRC reporting and maturity tracking"""

    PURPOSE_CHOICES = [
        ('quarterly_review', 'Quarterly Review'),
        ('annual_review',    'Annual Review'),
        ('external_audit',   'External Audit'),
        ('internal_audit',   'Internal Audit'),
        ('ad_hoc',           'Ad-hoc'),
    ]

    snapshot_date  = models.DateField(verbose_name="Snapshot Date")
    period_name    = models.CharField(max_length=50, verbose_name="Period Name")
    version_label  = models.CharField(
        max_length=100, blank=True, default='',
        verbose_name="Version Label",
        help_text="Human-readable label, e.g. 'الربع الأول 2026'",
    )
    purpose        = models.CharField(
        max_length=50, blank=True, default='ad_hoc',
        choices=PURPOSE_CHOICES,
        verbose_name="Purpose",
    )
    created_by     = models.ForeignKey(
        'CRMSUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='snapshots_taken',
        verbose_name="Created By",
    )
    total_risks    = models.IntegerField(verbose_name="Total Risks")
    critical_risks = models.IntegerField(verbose_name="Critical Risks")
    snapshot_data  = models.JSONField(default=dict, verbose_name="Snapshot Data")
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'risk_snapshots'
        verbose_name = "Risk Snapshot"
        verbose_name_plural = "Risk Snapshots"
        ordering = ['-snapshot_date']

    def __str__(self):
        label = self.version_label or self.period_name
        return f"Snapshot: {label} ({self.snapshot_date})"


class RiskException(models.Model):
    """
    Tracks exception requests for risks that cannot be resolved.
    Workflow:
      Risk Owner submits → Risk Analyst reviews → GRC Manager approves/rejects
    """
    STATUS_CHOICES = [
        ('pending_analyst', 'Pending Analyst Review'),
        ('pending_manager', 'Pending GRC Manager Decision'),
        ('approved',        'Approved by GRC Manager'),
        ('rejected',        'Rejected by GRC Manager'),
        ('resolved',        'Resolved by Analyst'),
        ('expired',         'Expired — Exception Period Lapsed'),
    ]

    exception_id          = models.CharField(max_length=20, unique=True, editable=False, verbose_name="Exception ID")
    risk                  = models.ForeignKey('RiskRegister', on_delete=models.CASCADE, related_name='exceptions', verbose_name="Risk")
    title                 = models.CharField(max_length=255, verbose_name="Exception Title")
    justification         = models.TextField(verbose_name="Justification")
    status                = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending_analyst', verbose_name="Status")

    # Submission
    submitted_by          = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, related_name='submitted_exceptions', verbose_name="Submitted By")
    submitted_at          = models.DateTimeField(auto_now_add=True, verbose_name="Submitted At")

    # Analyst step
    analyst_notes         = models.TextField(blank=True, null=True, verbose_name="Analyst Notes")
    analyst_reviewed_by   = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='analyst_exceptions', verbose_name="Analyst Reviewer")
    analyst_reviewed_at   = models.DateTimeField(null=True, blank=True, verbose_name="Analyst Reviewed At")

    # Manager decision
    manager_notes         = models.TextField(blank=True, null=True, verbose_name="Manager Notes")
    manager_decision_by   = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='manager_exceptions', verbose_name="Manager Decision By")
    manager_decision_at   = models.DateTimeField(null=True, blank=True, verbose_name="Manager Decision At")

    expiry_date           = models.DateField(null=True, blank=True, verbose_name="Expiry Date")
    created_at            = models.DateTimeField(auto_now_add=True)
    updated_at            = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'risk_exceptions'
        verbose_name = "Risk Exception"
        verbose_name_plural = "Risk Exceptions"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.exception_id}: {self.title}"

    @property
    def is_expired(self):
        """True when an approved exception has passed its expiry date."""
        from django.utils import timezone
        if self.status == 'approved' and self.expiry_date:
            return self.expiry_date < timezone.now().date()
        return self.status == 'expired'

    @property
    def days_until_expiry(self):
        """Days remaining until expiry_date; negative = already expired; None = no expiry set."""
        if not self.expiry_date:
            return None
        from django.utils import timezone
        delta = self.expiry_date - timezone.now().date()
        return delta.days

    @property
    def is_expiring_soon(self):
        """True when approved exception expires within 7 days (but has not expired yet)."""
        days = self.days_until_expiry
        return days is not None and 0 <= days <= 7 and self.status == 'approved'

    def save(self, *args, **kwargs):
        if not self.exception_id:
            last = RiskException.objects.order_by('-id').first()
            next_num = (last.id + 1) if last else 1
            self.exception_id = f"EXC-{next_num:03d}"
        super().save(*args, **kwargs)


class KeyRiskIndicator(models.Model):
    """Key Risk Indicator (KRI)"""

    FREQUENCY_CHOICES = [
        ('daily', 'يومي'),
        ('weekly', 'أسبوعي'),
        ('monthly', 'شهري'),
        ('quarterly', 'ربع سنوي'),
    ]

    UNIT_CHOICES = [
        ('count', 'عدد'),
        ('percentage', 'نسبة مئوية'),
        ('days', 'أيام'),
        ('hours', 'ساعات'),
        ('currency', 'مبلغ مالي'),
        ('score', 'درجة'),
    ]

    STATUS_CHOICES = [
        ('green', 'طبيعي'),
        ('yellow', 'تنبيه'),
        ('red', 'حرج'),
        ('none', 'لم يُقس'),
    ]

    DIRECTION_CHOICES = [
        ('above', 'أعلى = أسوأ'),
        ('below', 'أقل = أسوأ'),
    ]

    name = models.CharField(max_length=255, verbose_name='اسم المؤشر')
    name_en = models.CharField(max_length=255, blank=True, default='', verbose_name='الاسم بالإنجليزي')
    description = models.TextField(blank=True, default='', verbose_name='الوصف')

    risk = models.ForeignKey(
        'RiskRegister',
        on_delete=models.CASCADE,
        related_name='kris',
        verbose_name='المخاطرة المرتبطة',
    )
    owner = models.ForeignKey(
        'CRMSUser',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='owned_kris',
        verbose_name='المسؤول',
    )

    unit = models.CharField(max_length=20, choices=UNIT_CHOICES, default='count', verbose_name='وحدة القياس')
    frequency = models.CharField(max_length=20, choices=FREQUENCY_CHOICES, default='monthly', verbose_name='تكرار القياس')

    threshold_green = models.FloatField(verbose_name='الحد الأخضر (طبيعي)')
    threshold_yellow = models.FloatField(verbose_name='الحد الأصفر (تنبيه)')
    threshold_red = models.FloatField(verbose_name='الحد الأحمر (حرج)')
    threshold_direction = models.CharField(
        max_length=10, choices=DIRECTION_CHOICES, default='above',
        verbose_name='اتجاه الخطر',
        help_text='above: تجاوز الحد الأحمر = خطر. below: أقل من الحد الأحمر = خطر',
    )

    current_value = models.FloatField(null=True, blank=True, verbose_name='القيمة الحالية')
    current_status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='none', verbose_name='الحالة الحالية')
    last_measured_at = models.DateTimeField(null=True, blank=True, verbose_name='آخر قياس')

    is_active = models.BooleanField(default=True, verbose_name='نشط')
    created_by = models.ForeignKey(
        'CRMSUser',
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_kris',
        verbose_name='أنشئ بواسطة',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-current_status', '-updated_at']
        verbose_name = 'مؤشر مخاطر رئيسي'
        verbose_name_plural = 'مؤشرات المخاطر الرئيسية'

    def __str__(self):
        return f"{self.name} ({self.get_current_status_display()})"

    def calculate_status(self, value):
        if self.threshold_direction == 'above':
            if value >= self.threshold_red:
                return 'red'
            elif value >= self.threshold_yellow:
                return 'yellow'
            return 'green'
        else:
            if value <= self.threshold_red:
                return 'red'
            elif value <= self.threshold_yellow:
                return 'yellow'
            return 'green'


class KRIMeasurement(models.Model):
    """Single KRI measurement record"""

    kri = models.ForeignKey(
        'KeyRiskIndicator',
        on_delete=models.CASCADE,
        related_name='measurements',
        verbose_name='المؤشر',
    )
    value = models.FloatField(verbose_name='القيمة')
    status = models.CharField(
        max_length=10,
        choices=[('green', 'طبيعي'), ('yellow', 'تنبيه'), ('red', 'حرج')],
        verbose_name='الحالة',
    )
    period = models.CharField(max_length=50, blank=True, default='', verbose_name='الفترة')
    notes = models.TextField(blank=True, default='', verbose_name='ملاحظات')
    measured_by = models.ForeignKey(
        'CRMSUser',
        on_delete=models.SET_NULL,
        null=True,
        related_name='kri_measurements',
        verbose_name='قِيس بواسطة',
    )
    measured_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ القياس')

    class Meta:
        app_label = 'risks'
        ordering = ['-measured_at']
        verbose_name = 'قياس KRI'
        verbose_name_plural = 'قياسات KRI'

    def __str__(self):
        return f"{self.kri.name}: {self.value} ({self.status})"


class RiskAppetite(models.Model):
    """إعدادات شهية المخاطر — يحددها الـ CISO"""

    ENFORCEMENT_CHOICES = [
        ('block',  'منع — لا يسمح بقبول مخاطر تتجاوز الحد'),
        ('warn',   'تنبيه — ينبّه لكن يسمح بالتجاوز مع تبرير'),
        ('notify', 'إشعار — يرسل إشعار للمسؤولين فقط'),
    ]

    # الحدود الأساسية
    max_acceptable_score = models.IntegerField(default=9,  verbose_name='أقصى درجة مخاطرة مقبولة')
    max_residual_score   = models.IntegerField(default=6,  verbose_name='أقصى درجة متبقية مقبولة')

    # حدود المستويات
    critical_threshold = models.IntegerField(default=20, verbose_name='حد المخاطر الحرجة (≥)')
    high_threshold     = models.IntegerField(default=15, verbose_name='حد المخاطر العالية (≥)')
    medium_threshold   = models.IntegerField(default=8,  verbose_name='حد المخاطر المتوسطة (≥)')

    # حدود كمية
    max_open_critical = models.IntegerField(default=3,  verbose_name='الحد الأقصى للمخاطر الحرجة المفتوحة')
    max_open_high     = models.IntegerField(default=10, verbose_name='الحد الأقصى للمخاطر العالية المفتوحة')
    max_total_open    = models.IntegerField(default=50, verbose_name='الحد الأقصى لإجمالي المخاطر المفتوحة')

    # سياسة التطبيق
    enforcement = models.CharField(max_length=10, choices=ENFORCEMENT_CHOICES, default='warn', verbose_name='سياسة التطبيق')

    # بيان شهية المخاطر
    appetite_statement    = models.TextField(blank=True, verbose_name='بيان شهية المخاطر')
    appetite_statement_en = models.TextField(blank=True, verbose_name='Risk Appetite Statement (EN)')

    # من اعتمد ومتى
    approved_by  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_appetites', verbose_name='اعتُمد بواسطة')
    approved_date = models.DateField(null=True, blank=True, verbose_name='تاريخ الاعتماد')
    review_date   = models.DateField(null=True, blank=True, verbose_name='تاريخ المراجعة القادمة')

    is_active  = models.BooleanField(default=True, verbose_name='نشط')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='created_appetites')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'شهية المخاطر'
        verbose_name_plural = 'إعدادات شهية المخاطر'

    def __str__(self):
        return f'شهية المخاطر — الحد: {self.max_acceptable_score}'

    @classmethod
    def get_active(cls):
        return cls.objects.filter(is_active=True).first()

    def check_violations(self):
        """تحقق من انتهاكات شهية المخاطر الحالية"""
        open_risks = RiskRegister.objects.exclude(implementation_status__in=['Closed', 'completed'])
        violations = []

        exceeding = open_risks.filter(inherent_score__gt=self.max_acceptable_score, implementation_status='Open')
        if exceeding.exists():
            violations.append({
                'type': 'exceeding_acceptable', 'severity': 'high',
                'message': f'{exceeding.count()} مخاطر مفتوحة تتجاوز الحد المقبول ({self.max_acceptable_score})',
                'count': exceeding.count(),
                'risk_ids': list(exceeding.values_list('id', flat=True)[:10]),
            })

        residual_ex = open_risks.filter(residual_score__gt=self.max_residual_score)
        if residual_ex.exists():
            violations.append({
                'type': 'residual_exceeding', 'severity': 'high',
                'message': f'{residual_ex.count()} مخاطر بدرجة متبقية فوق الحد ({self.max_residual_score})',
                'count': residual_ex.count(),
            })

        critical_count = open_risks.filter(inherent_score__gte=self.critical_threshold).count()
        if critical_count > self.max_open_critical:
            violations.append({
                'type': 'too_many_critical', 'severity': 'critical',
                'message': f'{critical_count} مخاطر حرجة مفتوحة (الحد: {self.max_open_critical})',
                'count': critical_count, 'limit': self.max_open_critical,
            })

        high_count = open_risks.filter(inherent_score__gte=self.high_threshold, inherent_score__lt=self.critical_threshold).count()
        if high_count > self.max_open_high:
            violations.append({
                'type': 'too_many_high', 'severity': 'high',
                'message': f'{high_count} مخاطر عالية مفتوحة (الحد: {self.max_open_high})',
                'count': high_count, 'limit': self.max_open_high,
            })

        total_open = open_risks.count()
        if total_open > self.max_total_open:
            violations.append({
                'type': 'too_many_total', 'severity': 'medium',
                'message': f'{total_open} مخاطر مفتوحة (الحد: {self.max_total_open})',
                'count': total_open, 'limit': self.max_total_open,
            })

        return violations
