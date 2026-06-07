from datetime import timedelta

from django.conf import settings
from django.db import models, transaction
from django.utils import timezone


class Legislator(models.Model):
    """
    Regulatory body / legislator that issues compliance frameworks.
    Examples: NCA, SAMA, ISO, NIST, CIS, ISACA
    """
    name        = models.CharField(max_length=100, unique=True, verbose_name="Short Name")
    full_name   = models.CharField(max_length=300, verbose_name="Full Name")
    country     = models.CharField(max_length=100, blank=True, verbose_name="Country / Region")
    website     = models.URLField(blank=True, null=True, verbose_name="Official Website")
    description = models.TextField(blank=True, verbose_name="Description")
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'legislators'
        verbose_name = 'Legislator'
        verbose_name_plural = 'Legislators'
        ordering = ['name']

    def __str__(self):
        return self.name


class ComplianceFramework(models.Model):
    """
    Regulatory compliance frameworks (NCA ECC, NIST, ISO 27001, etc.)
    """
    FRAMEWORK_TYPES = [
        ('NCA_ECC', 'NCA Essential Cyber Controls'),
        ('NCA_DCC', 'NCA Data Cybersecurity Controls'),
        ('NCA_OTCC', 'NCA Operational Technology Cybersecurity Controls'),
        ('NCA_CCC', 'NCA Cloud Cybersecurity Controls'),
        ('NCA_CSCC', 'NCA Critical Systems Cybersecurity Controls'),
        ('NCA_TCC', 'NCA Telework Cybersecurity Controls'),
        ('NCA_NCMICC', 'NCA Cybersecurity Controls for Private Sector Entities Excluding Critical Infrastructure'),
        ('NCA_OSMACC', "NCA Organization's Social Media Accounts Cybersecurity Controls"),
        ('SAMA_CSF', 'SAMA Cybersecurity Framework'),
        ('NIST_800_53', 'NIST SP 800-53'),
        ('NIST_800_171', 'NIST SP 800-171'),
        ('ISO_27001', 'ISO/IEC 27001:2022'),
        ('CIS_CONTROLS', 'CIS Controls'),
        ('COBIT_2019', 'COBIT 2019'),
    ]

    name = models.CharField(max_length=200, verbose_name="Framework Name")
    framework_type = models.CharField(
        max_length=20,
        choices=FRAMEWORK_TYPES,
        verbose_name="Framework Type"
    )
    version = models.CharField(
        max_length=50,
        help_text="Framework version, e.g., 'v2.0', '2022'",
        verbose_name="Version"
    )
    description = models.TextField(verbose_name="Description")
    issuer = models.CharField(
        max_length=200,
        help_text="Issuing organization",
        verbose_name="Issuer"
    )
    legislator = models.ForeignKey(
        Legislator,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='frameworks',
        verbose_name="Legislator",
    )
    official_url = models.URLField(
        blank=True,
        null=True,
        help_text="Official documentation URL",
        verbose_name="Official URL"
    )
    is_active = models.BooleanField(default=True, verbose_name="Is Active")
    metadata = models.JSONField(
        null=True, blank=True, default=None,
        verbose_name="Framework Metadata",
        help_text="Optional framework-level metadata. Used for NIST CSF 2.0 Implementation Tiers; null for frameworks without such metadata.",
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Created At")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Updated At")

    class Meta:
        db_table = 'compliance_frameworks'
        verbose_name = 'Compliance Framework'
        verbose_name_plural = 'Compliance Frameworks'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.get_framework_type_display()})"


class ComplianceDomain(models.Model):
    """
    Top-level domain grouping for a compliance framework (e.g. '1 - Cybersecurity Governance').
    """
    framework = models.ForeignKey(
        ComplianceFramework,
        on_delete=models.CASCADE,
        related_name='domains',
        verbose_name="Framework",
    )
    code     = models.CharField(max_length=20, verbose_name="Code")
    name_en  = models.CharField(max_length=300, verbose_name="Name (EN)")
    name_ar  = models.CharField(max_length=300, verbose_name="Name (AR)", blank=True, default='')
    order    = models.PositiveIntegerField(default=0, verbose_name="Display Order")

    class Meta:
        db_table        = 'compliance_domains'
        verbose_name    = 'Compliance Domain'
        verbose_name_plural = 'Compliance Domains'
        ordering        = ['order', 'code']
        unique_together = [['framework', 'code']]

    def __str__(self):
        return f"{self.code} – {self.name_en}"


class ComplianceSubdomain(models.Model):
    """
    Sub-grouping within a domain (e.g. '1-1 - Cybersecurity Strategy').
    """
    domain   = models.ForeignKey(
        ComplianceDomain,
        on_delete=models.CASCADE,
        related_name='subdomains',
        verbose_name="Domain",
    )
    code     = models.CharField(max_length=20, verbose_name="Code")
    name_en  = models.CharField(max_length=300, verbose_name="Name (EN)")
    name_ar  = models.CharField(max_length=300, verbose_name="Name (AR)", blank=True, default='')
    order    = models.PositiveIntegerField(default=0, verbose_name="Display Order")

    class Meta:
        db_table        = 'compliance_subdomains'
        verbose_name    = 'Compliance Subdomain'
        verbose_name_plural = 'Compliance Subdomains'
        ordering        = ['order', 'code']
        unique_together = [['domain', 'code']]

    def __str__(self):
        return f"{self.code} – {self.name_en}"


class ComplianceControl(models.Model):
    """
    ECC-2024 compliance control with bilingual names, priority, and live compliance status.
    """
    PRIORITY_CHOICES = [
        ('high',   'عالية'),
        ('medium', 'متوسطة'),
        ('low',    'منخفضة'),
    ]
    STATUS_CHOICES = [
        ('compliant',     'ممتثل'),
        ('partial',       'جزئي'),
        ('not_compliant', 'غير ممتثل'),
    ]

    subdomain = models.ForeignKey(
        ComplianceSubdomain,
        on_delete=models.CASCADE,
        related_name='ecc_controls',
        verbose_name="Subdomain",
    )
    framework = models.ForeignKey(
        ComplianceFramework,
        on_delete=models.CASCADE,
        related_name='ecc_controls',
        verbose_name="Framework",
    )
    code = models.CharField(max_length=20, verbose_name="Control Code")
    name_en = models.CharField(max_length=500, verbose_name="Name (EN)")
    name_ar = models.CharField(max_length=500, blank=True, default='', verbose_name="Name (AR)")
    description_en = models.TextField(blank=True, default='', verbose_name="Description (EN)")
    description_ar = models.TextField(blank=True, default='', verbose_name="Description (AR)")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='high', verbose_name="Priority")
    compliance_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_compliant', verbose_name="Compliance Status")
    classification_applicability = models.JSONField(
        null=True, blank=True, default=None,
        verbose_name="Classification-Level Applicability",
        help_text="Per-classification-level applicability (used by DCC). Shape: {'public': {'en','ar'}|null, 'restricted': ..., 'confidential': ..., 'top_secret': ...}",
    )
    notes    = models.TextField(blank=True, null=True, verbose_name="Notes")
    evidence = models.TextField(blank=True, null=True, verbose_name="Evidence")
    updated_by = models.CharField(max_length=100, blank=True, null=True, verbose_name="Updated By")
    evidences = models.ManyToManyField(
        'Evidence',
        through='ControlEvidence',
        related_name='controls',
        blank=True,
        verbose_name="Linked Evidence",
    )
    # Bilingual guidance text (Phase 4 ECC migration). Holds the verbatim
    # regulatory guidance/explanatory text that accompanies a control —
    # distinct from `description_*` which is the short control statement.
    # For ECC this is the source for `ECC_VERBATIM` content during migration.
    guidance_en = models.TextField(
        blank=True, default='',
        verbose_name="Guidance (EN)",
        help_text="Verbatim regulatory guidance / explanatory text in English.",
    )
    guidance_ar = models.TextField(
        blank=True, default='',
        verbose_name="Guidance (AR)",
        help_text="Verbatim regulatory guidance / explanatory text in Arabic.",
    )
    # Org-specific custom flag. True for controls that are NOT part of the
    # official framework spec (e.g. the 7 NCA-ECC drift rows surfaced in the
    # Phase 4 audit). False for spec-compliant rows.
    is_custom = models.BooleanField(
        default=False,
        verbose_name="Custom control",
        help_text=(
            "True for organization-specific controls not in the official "
            "framework spec. Used to distinguish authoritative-spec rows "
            "from local additions during framework migrations."
        ),
    )
    # SoA fields — applicability + justification for the Statement of
    # Applicability views and exports.
    is_applicable = models.BooleanField(
        default=True,
        verbose_name="قابل للتطبيق",
        help_text="هل هذا الضابط ينطبق على المنظمة؟",
    )
    justification = models.TextField(
        blank=True,
        default='',
        verbose_name="المبرر",
        help_text="سبب التطبيق أو سبب الاستبعاد",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'compliance_controls'
        verbose_name = 'Compliance Control'
        verbose_name_plural = 'Compliance Controls'
        ordering = ['code']
        unique_together = [['framework', 'code']]

    def __str__(self):
        return f"{self.code} – {self.name_en}"


# ── Compliance evidence repository ────────────────────────────────────────────


class ActiveEvidenceManager(models.Manager):
    """Default manager — hides soft-deleted rows."""
    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)


class Evidence(models.Model):
    """
    Evidence repository entry. A single Evidence can be linked to many
    ComplianceControl rows via the ControlEvidence through-model.
    """
    ALLOWED_EXTENSIONS = [
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
        'png', 'jpg', 'jpeg', 'gif', 'svg',
        'txt', 'csv', 'log', 'zip',
    ]
    MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB

    FRESHNESS_FRESH = 'fresh'
    FRESHNESS_EXPIRING = 'expiring_soon'
    FRESHNESS_EXPIRED = 'expired'
    FRESHNESS_NEEDS_REVIEW = 'needs_review'

    file = models.FileField(upload_to='evidence/%Y/%m/', verbose_name="Evidence File")
    file_name = models.CharField(max_length=255, blank=True, verbose_name="File Name")
    description = models.TextField(blank=True, default='', verbose_name="Description")

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='uploaded_evidence',
        verbose_name="Uploaded By",
    )
    uploaded_at = models.DateTimeField(auto_now_add=True, verbose_name="Uploaded At")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Updated At")

    # Freshness tracking
    valid_until = models.DateField(
        null=True, blank=True, verbose_name="Valid Until",
        help_text="Optional expiry date. Used by freshness_status.",
    )
    last_reviewed_at = models.DateTimeField(
        null=True, blank=True, verbose_name="Last Reviewed At",
    )
    last_reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='reviewed_evidence',
        verbose_name="Last Reviewed By",
    )

    # Soft delete — unlinking from a control never wipes the repo entry,
    # but admins can hide stale evidence without losing audit trail.
    is_deleted = models.BooleanField(default=False, verbose_name="Soft-Deleted")
    deleted_at = models.DateTimeField(null=True, blank=True)

    objects = ActiveEvidenceManager()
    all_objects = models.Manager()

    class Meta:
        db_table = 'evidence_repository'
        verbose_name = 'Evidence'
        verbose_name_plural = 'Evidence'
        ordering = ['-uploaded_at']

    def __str__(self):
        return self.file_name or f"Evidence #{self.pk}"

    def save(self, *args, **kwargs):
        if self.file and not self.file_name:
            import os
            self.file_name = os.path.basename(self.file.name)
        super().save(*args, **kwargs)

    @property
    def freshness_status(self):
        """
        Returns one of: fresh / expiring_soon / expired / needs_review.

        Priority: expiry checks first (most actionable), then review staleness.
        If neither valid_until nor last_reviewed_at is set, the evidence has
        no provable freshness at all — treated as needs_review (worst-case
        default; a compliance dashboard should never silently pass undated
        evidence as fresh).
        """
        today = timezone.now().date()
        if self.valid_until:
            days_left = (self.valid_until - today).days
            if days_left < 0:
                return self.FRESHNESS_EXPIRED
            if days_left <= 30:
                return self.FRESHNESS_EXPIRING
        if self.last_reviewed_at:
            age = timezone.now() - self.last_reviewed_at
            if age > timedelta(days=90):
                return self.FRESHNESS_NEEDS_REVIEW
            return self.FRESHNESS_FRESH
        # No review timestamp + no valid_until still in fresh window → unknown
        if self.valid_until is None:
            return self.FRESHNESS_NEEDS_REVIEW
        return self.FRESHNESS_FRESH


class ControlEvidence(models.Model):
    """
    Through-model linking one ComplianceControl to one Evidence.
    Captures *who* linked, *when*, optional notes, and a primary-evidence flag.
    """
    control = models.ForeignKey(
        ComplianceControl,
        on_delete=models.PROTECT,
        related_name='evidence_links',
        verbose_name="Compliance Control",
    )
    evidence = models.ForeignKey(
        Evidence,
        on_delete=models.CASCADE,
        related_name='control_links',
        verbose_name="Evidence",
    )
    linked_at = models.DateTimeField(auto_now_add=True, verbose_name="Linked At")
    linked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='linked_control_evidence',
        verbose_name="Linked By",
    )
    is_primary = models.BooleanField(
        default=False,
        verbose_name="Primary Evidence",
        help_text="Marks this evidence as the primary proof for the control.",
    )
    notes = models.TextField(blank=True, default='', verbose_name="Link Notes")

    class Meta:
        db_table = 'control_evidence_links'
        verbose_name = 'Control Evidence Link'
        verbose_name_plural = 'Control Evidence Links'
        unique_together = [['control', 'evidence']]
        ordering = ['-linked_at']
        indexes = [
            models.Index(fields=['control', 'is_primary']),
        ]
        constraints = [
            # At most ONE primary evidence per control. Partial unique
            # constraint — only enforced when is_primary=True, so any number
            # of non-primary links remain allowed.
            models.UniqueConstraint(
                fields=['control'],
                condition=models.Q(is_primary=True),
                name='uniq_primary_evidence_per_control',
            ),
        ]

    def __str__(self):
        return f"{self.evidence_id} -> {self.control_id}"

    def save(self, *args, **kwargs):
        """
        Enforce at-most-one primary evidence per control at the application
        level.

        The Postgres/SQLite partial UniqueConstraint covers those DBs;
        MariaDB does not honour partial constraints (Django emits W036),
        so we mirror the behaviour here.

        Concurrency: two threads both calling save(is_primary=True) on the
        same control would otherwise race and end up with two primaries.
        We serialise the critical section by acquiring a row lock on the
        *parent* ComplianceControl (FOR UPDATE on a single existing row),
        which avoids the InnoDB gap-lock deadlock that happens when both
        threads SELECT ... FOR UPDATE on a possibly-empty child range.
        """
        if self.is_primary and self.control_id:
            with transaction.atomic():
                # Acts as a per-control mutex — all concurrent
                # save(is_primary=True) on the same control queue up here.
                ComplianceControl.objects.select_for_update().filter(
                    pk=self.control_id,
                ).values_list('pk', flat=True).first()
                ControlEvidence.objects.filter(
                    control_id=self.control_id, is_primary=True,
                ).exclude(pk=self.pk).update(is_primary=False)
                super().save(*args, **kwargs)
        else:
            super().save(*args, **kwargs)
