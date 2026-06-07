from django.db import models
from django.conf import settings


class PolicyDocument(models.Model):
    """
    Professional Policy Document Model for GRC System
    Manages organizational policies, procedures, and guidelines
    """

    # Policy Classification
    POLICY_TYPES = [
        ('policy', 'Policy'),
        ('procedure', 'Procedure'),
        ('guideline', 'Guideline'),
        ('standard', 'Standard'),
        ('regulation', 'Regulation'),
        ('framework', 'Framework'),
    ]

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('review', 'Under Review'),
        # Workflow statuses
        ('submitted', 'Submitted for Approval'),
        ('under_review', 'Under Approval Review'),
        ('rejected', 'Rejected'),
        ('approved', 'Approved'),
        ('published', 'Published'),
        ('archived', 'Archived'),
        ('deprecated', 'Deprecated'),
        ('expired', 'Expired'),
    ]

    PRIORITY_LEVELS = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]

    # Basic Information
    title = models.CharField(max_length=200, verbose_name="Policy Title")
    description = models.TextField(verbose_name="Policy Description")
    policy_type = models.CharField(
        max_length=20,
        choices=POLICY_TYPES,
        default='policy',
        verbose_name="Policy Type"
    )

    # Version Control
    version = models.CharField(max_length=20, default="1.0", verbose_name="Version")
    previous_version = models.CharField(max_length=20, blank=True, null=True, verbose_name="Previous Version")

    # Status and Approval
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft',
        verbose_name="Approval Status"
    )
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_LEVELS,
        default='medium',
        verbose_name="Priority Level"
    )

    # Ownership and Responsibility
    owner = models.ForeignKey(
        'CRMSUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='owned_policies',
        verbose_name="Policy Owner"
    )
    approver = models.ForeignKey(
        'CRMSUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_policies',
        verbose_name="Approved By"
    )
    department = models.ForeignKey(
        'Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Responsible Department"
    )

    # Compliance and Framework Mapping
    compliance_frameworks = models.ManyToManyField(
        'ComplianceFramework',
        blank=True,
        related_name='policies',
        verbose_name='أطر الامتثال المرتبطة',
    )
    control_objectives = models.JSONField(
        default=list,
        blank=True,
        verbose_name="Control Objectives",
        help_text="Control objectives addressed by this policy"
    )

    # Document Management
    document_url = models.URLField(
        blank=True,
        null=True,
        verbose_name="Document URL",
        help_text="Link to actual policy document"
    )
    file_attachment = models.FileField(
        upload_to='policies/%Y/%m/',
        blank=True,
        null=True,
        verbose_name="Policy Document"
    )

    # Review and Expiry
    review_frequency = models.CharField(
        max_length=50,
        default='annually',
        verbose_name="Review Frequency",
        help_text="How often this policy should be reviewed"
    )
    next_review_date = models.DateField(
        blank=True,
        null=True,
        verbose_name="Next Review Date"
    )
    expiry_date = models.DateField(
        blank=True,
        null=True,
        verbose_name="Expiry Date"
    )

    # Implementation Tracking
    implementation_status = models.CharField(
        max_length=50,
        default='not_started',
        verbose_name="Implementation Status"
    )
    implementation_notes = models.TextField(
        blank=True,
        null=True,
        verbose_name="Implementation Notes"
    )

    # Risk Mapping
    related_risks = models.ManyToManyField(
        'RiskRegister',
        blank=True,
        related_name='related_policies',
        verbose_name="Related Risks"
    )

    # Audit and Compliance
    last_audited_date = models.DateField(
        blank=True,
        null=True,
        verbose_name="Last Audited Date"
    )
    audit_score = models.IntegerField(
        blank=True,
        null=True,
        verbose_name="Audit Score (0-100)"
    )
    compliance_score = models.IntegerField(
        blank=True,
        null=True,
        verbose_name="Compliance Score (0-100)"
    )

    # Metadata
    tags = models.JSONField(
        default=list,
        blank=True,
        verbose_name="Tags",
        help_text="Tags for categorization and search"
    )

    # Workflow ownership
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_policies',
        verbose_name='Created By',
    )

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Created At")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Updated At")
    approved_at = models.DateTimeField(
        blank=True,
        null=True,
        verbose_name="Approved At"
    )
    published_at = models.DateTimeField(
        blank=True,
        null=True,
        verbose_name="Published At"
    )

    class Meta:
        db_table = 'policy_documents'
        verbose_name = "Policy Document"
        verbose_name_plural = "Policy Documents"
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['policy_type']),
            models.Index(fields=['department']),
            models.Index(fields=['next_review_date']),
        ]

    def __str__(self):
        return f"{self.title} v{self.version} ({self.get_status_display()})"

    def clean(self):
        """Custom validation"""
        if self.expiry_date and self.next_review_date:
            if self.expiry_date <= self.next_review_date:
                from django.core.exceptions import ValidationError
                raise ValidationError("Expiry date must be after next review date")

    @property
    def is_active(self):
        """Check if policy is currently active"""
        return self.status in ['approved', 'published']

    @property
    def needs_review(self):
        """Check if policy needs review"""
        if not self.next_review_date:
            return False
        from django.utils import timezone
        return self.next_review_date <= timezone.now().date()

    def get_absolute_url(self):
        """Get absolute URL for this policy"""
        return f"/policies/{self.id}/"


class ControlLibraryDocument(models.Model):
    """
    A reference framework document uploaded by the user
    (e.g., NCA ECC-2:2024 Excel, SAMA CSF PDF, ISO 27001 CSV).
    Stores the parsed controls as ControlLibraryEntry rows.
    """
    name           = models.CharField(max_length=200, verbose_name="Framework Name")
    file_name      = models.CharField(max_length=255, verbose_name="Original File Name")
    file_type      = models.CharField(max_length=10,  verbose_name="File Type")  # xlsx/csv/pdf
    total_controls = models.IntegerField(default=0,   verbose_name="Total Controls")
    uploaded_at    = models.DateTimeField(auto_now_add=True)
    uploaded_by    = models.ForeignKey(
        'CRMSUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='library_documents'
    )

    class Meta:
        ordering = ['-uploaded_at']
        verbose_name = "Control Library Document"

    def __str__(self):
        return f"{self.name} ({self.total_controls} controls)"


class PolicyApproval(models.Model):
    """سجل موافقة على سياسة — Multi-level approval chain"""

    STATUS_CHOICES = [
        ('pending',  'بانتظار الموافقة'),
        ('approved', 'تمت الموافقة'),
        ('rejected', 'مرفوض'),
        ('returned', 'مُعاد للمراجعة'),
    ]

    LEVEL_CHOICES = [
        (1, 'مدير القسم'),
        (2, 'CISO'),
        (3, 'CEO'),
    ]

    policy = models.ForeignKey(
        'PolicyDocument',
        on_delete=models.CASCADE,
        related_name='approvals',
        verbose_name='السياسة',
    )
    approver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='policy_approvals',
        verbose_name='الموافِق',
    )
    level = models.IntegerField(choices=LEVEL_CHOICES, verbose_name='مستوى الموافقة')
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        verbose_name='حالة الموافقة',
    )
    comments  = models.TextField(blank=True, verbose_name='التعليقات')
    decided_at = models.DateTimeField(null=True, blank=True, verbose_name='تاريخ القرار')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'risks'
        ordering = ['level', '-created_at']
        unique_together = ['policy', 'approver', 'level']
        verbose_name = 'موافقة سياسة'
        verbose_name_plural = 'موافقات السياسات'

    def __str__(self):
        return f"{self.policy.title} - L{self.level} - {self.get_status_display()}"


class PolicyApprovalNotification(models.Model):
    """إشعارات خطوات الموافقة"""

    approval = models.ForeignKey(
        'PolicyApproval',
        on_delete=models.CASCADE,
        related_name='notifications',
        verbose_name='الموافقة',
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='approval_notifications',
        verbose_name='المستلم',
    )
    message    = models.TextField(verbose_name='الرسالة')
    is_read    = models.BooleanField(default=False, verbose_name='تمت القراءة')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'إشعار موافقة'
        verbose_name_plural = 'إشعارات الموافقات'

    def __str__(self):
        return f"Notification → {self.recipient} [{self.approval}]"


class PolicyVersion(models.Model):
    """إصدار محفوظ من السياسة — يُنشأ تلقائياً عند النشر"""

    policy = models.ForeignKey(
        'PolicyDocument',
        on_delete=models.CASCADE,
        related_name='versions',
        verbose_name='السياسة'
    )
    version_number = models.CharField(max_length=20, verbose_name='رقم الإصدار')
    title = models.CharField(max_length=255, verbose_name='العنوان')
    content = models.TextField(blank=True, verbose_name='المحتوى')
    file = models.FileField(
        upload_to='policy_versions/%Y/%m/',
        blank=True, null=True,
        verbose_name='الملف'
    )
    change_summary = models.TextField(blank=True, verbose_name='ملخص التغييرات')
    published_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='published_policy_versions',
        verbose_name='نُشر بواسطة'
    )
    published_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ النشر')
    is_current = models.BooleanField(default=True, verbose_name='الإصدار الحالي')

    # Snapshot of policy fields at time of publish
    snapshot_data = models.JSONField(
        default=dict, blank=True,
        verbose_name='بيانات الإصدار',
        help_text='نسخة كاملة من بيانات السياسة عند النشر'
    )

    class Meta:
        app_label = 'risks'
        ordering = ['-published_at']
        verbose_name = 'إصدار سياسة'
        verbose_name_plural = 'إصدارات السياسات'
        indexes = [
            models.Index(fields=['policy', '-published_at'], name='idx_policy_version_date'),
        ]

    def __str__(self):
        return f"{self.policy.title} v{self.version_number}"

    def save(self, *args, **kwargs):
        if self.is_current and self.pk is None:
            # Mark all existing versions of this policy as not current before saving new one
            PolicyVersion.objects.filter(
                policy=self.policy, is_current=True
            ).update(is_current=False)
        super().save(*args, **kwargs)


class PolicyAcknowledgment(models.Model):
    """إقرار مستخدم بقراءة وفهم سياسة"""

    STATUS_CHOICES = [
        ('pending', 'بانتظار الإقرار'),
        ('acknowledged', 'تم الإقرار'),
        ('expired', 'منتهي'),
    ]

    policy = models.ForeignKey(
        'PolicyDocument',
        on_delete=models.CASCADE,
        related_name='acknowledgments',
        verbose_name='السياسة',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='policy_acknowledgments',
        verbose_name='المستخدم',
    )
    version = models.CharField(
        max_length=20, blank=True,
        verbose_name='رقم الإصدار عند الإقرار',
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='pending', verbose_name='الحالة',
    )
    requested_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الطلب')
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sent_acknowledgment_requests',
        verbose_name='طُلب بواسطة',
    )
    acknowledged_at = models.DateTimeField(
        null=True, blank=True,
        verbose_name='تاريخ الإقرار',
    )
    due_date = models.DateField(
        null=True, blank=True,
        verbose_name='الموعد النهائي',
    )
    reminder_sent = models.BooleanField(default=False, verbose_name='تم إرسال تذكير')
    notes = models.TextField(blank=True, verbose_name='ملاحظات')

    class Meta:
        app_label = 'risks'
        ordering = ['-requested_at']
        unique_together = ['policy', 'user', 'version']
        verbose_name = 'إقرار سياسة'
        verbose_name_plural = 'إقرارات السياسات'
        indexes = [
            models.Index(fields=['user', 'status'], name='idx_ack_user_status'),
            models.Index(fields=['policy', 'status'], name='idx_ack_policy_status'),
        ]

    def __str__(self):
        return f"{self.policy.title} - {self.user.username} ({self.get_status_display()})"

    @property
    def is_overdue(self):
        if self.status == 'pending' and self.due_date:
            from django.utils import timezone
            return timezone.now().date() > self.due_date
        return False


class ControlLibraryEntry(models.Model):
    """
    A single control row parsed from a ControlLibraryDocument.
    Columns are auto-mapped; any extra columns go in extra_fields JSON.
    """
    document    = models.ForeignKey(
        ControlLibraryDocument, on_delete=models.CASCADE,
        related_name='entries'
    )
    control_id  = models.CharField(max_length=100, blank=True, verbose_name="Control ID/Code")
    title       = models.CharField(max_length=500,             verbose_name="Control Title")
    description = models.TextField(blank=True,                 verbose_name="Description")
    domain      = models.CharField(max_length=200, blank=True, verbose_name="Domain/Category")
    extra_fields = models.JSONField(default=dict,              verbose_name="Extra Columns")
    row_number  = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['row_number']
        verbose_name = "Control Library Entry"

    def __str__(self):
        return f"{self.control_id} — {self.title[:60]}"


class StrategicObjective(models.Model):
    """هدف استراتيجي للأمن السيبراني"""

    STATUS_CHOICES = [
        ('on_track', 'على المسار'),
        ('at_risk', 'معرّض للخطر'),
        ('behind', 'متأخر'),
        ('completed', 'مكتمل'),
    ]

    PRIORITY_CHOICES = [
        ('high', 'عالية'),
        ('medium', 'متوسطة'),
        ('low', 'منخفضة'),
    ]

    title = models.CharField(max_length=255, verbose_name='العنوان')
    title_en = models.CharField(max_length=255, blank=True, verbose_name='العنوان بالإنجليزي')
    description = models.TextField(blank=True, verbose_name='الوصف')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='on_track', verbose_name='الحالة'
    )
    priority = models.CharField(
        max_length=20, choices=PRIORITY_CHOICES, default='medium', verbose_name='الأولوية'
    )
    progress = models.IntegerField(default=0, verbose_name='نسبة الإنجاز')
    target_date = models.DateField(null=True, blank=True, verbose_name='التاريخ المستهدف')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='owned_objectives',
        verbose_name='المسؤول',
    )
    related_risks = models.ManyToManyField(
        'RiskRegister', blank=True,
        related_name='strategic_objectives',
        verbose_name='المخاطر المرتبطة',
    )
    kpis = models.JSONField(default=list, blank=True, verbose_name='مؤشرات الأداء')
    order = models.IntegerField(default=0, verbose_name='الترتيب')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_objectives',
        verbose_name='أنشئ بواسطة',
    )

    class Meta:
        app_label = 'risks'
        ordering = ['order', '-created_at']
        verbose_name = 'هدف استراتيجي'
        verbose_name_plural = 'الأهداف الاستراتيجية'

    def __str__(self):
        return self.title


class Committee(models.Model):
    """لجنة حوكمة"""

    FREQUENCY_CHOICES = [
        ('weekly',    'أسبوعي'),
        ('biweekly',  'كل أسبوعين'),
        ('monthly',   'شهري'),
        ('quarterly', 'ربع سنوي'),
        ('biannual',  'نصف سنوي'),
        ('annual',    'سنوي'),
        ('as_needed', 'حسب الحاجة'),
    ]

    name = models.CharField(max_length=255, verbose_name='اسم اللجنة')
    name_en = models.CharField(max_length=255, blank=True, verbose_name='الاسم بالإنجليزي')
    description = models.TextField(blank=True, verbose_name='الوصف')
    chair = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='chaired_committees',
        verbose_name='رئيس اللجنة',
    )
    secretary = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='secretary_committees',
        verbose_name='أمين اللجنة',
    )
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name='committee_memberships',
        verbose_name='الأعضاء',
    )
    frequency = models.CharField(
        max_length=20, choices=FREQUENCY_CHOICES,
        default='quarterly', verbose_name='تكرار الاجتماعات',
    )
    responsibilities = models.JSONField(default=list, blank=True, verbose_name='المسؤوليات')
    is_active = models.BooleanField(default=True, verbose_name='نشطة')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['name']
        verbose_name = 'لجنة'
        verbose_name_plural = 'اللجان'

    def __str__(self):
        return self.name


class CommitteeMeeting(models.Model):
    """اجتماع لجنة"""

    STATUS_CHOICES = [
        ('scheduled',   'مجدول'),
        ('in_progress', 'جاري'),
        ('completed',   'مكتمل'),
        ('cancelled',   'ملغي'),
        ('postponed',   'مؤجل'),
    ]

    committee = models.ForeignKey(
        'Committee',
        on_delete=models.CASCADE,
        related_name='meetings',
        verbose_name='اللجنة',
    )
    title = models.CharField(max_length=255, verbose_name='عنوان الاجتماع')
    date = models.DateTimeField(verbose_name='التاريخ والوقت')
    duration_minutes = models.IntegerField(default=60, verbose_name='المدة (دقيقة)')
    location = models.CharField(max_length=255, blank=True, verbose_name='المكان')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='scheduled', verbose_name='الحالة',
    )
    agenda = models.TextField(blank=True, verbose_name='جدول الأعمال')
    minutes = models.TextField(blank=True, verbose_name='محضر الاجتماع')
    attendees = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name='attended_meetings',
        verbose_name='الحاضرون',
    )
    attachments = models.JSONField(default=list, blank=True, verbose_name='المرفقات')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_meetings',
        verbose_name='أنشئ بواسطة',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-date']
        verbose_name = 'اجتماع'
        verbose_name_plural = 'الاجتماعات'

    def __str__(self):
        return f"{self.committee.name} — {self.title}"


class MeetingDecision(models.Model):
    """قرار اجتماع"""

    STATUS_CHOICES = [
        ('pending',     'بانتظار التنفيذ'),
        ('in_progress', 'قيد التنفيذ'),
        ('completed',   'مكتمل'),
        ('overdue',     'متأخر'),
        ('cancelled',   'ملغي'),
    ]

    PRIORITY_CHOICES = [
        ('high',   'عالية'),
        ('medium', 'متوسطة'),
        ('low',    'منخفضة'),
    ]

    meeting = models.ForeignKey(
        'CommitteeMeeting',
        on_delete=models.CASCADE,
        related_name='decisions',
        verbose_name='الاجتماع',
    )
    decision_number = models.CharField(max_length=50, verbose_name='رقم القرار')
    title = models.CharField(max_length=255, verbose_name='عنوان القرار')
    description = models.TextField(blank=True, verbose_name='تفاصيل القرار')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assigned_decisions',
        verbose_name='المسؤول عن التنفيذ',
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='pending', verbose_name='الحالة',
    )
    priority = models.CharField(
        max_length=20, choices=PRIORITY_CHOICES,
        default='medium', verbose_name='الأولوية',
    )
    due_date = models.DateField(null=True, blank=True, verbose_name='الموعد النهائي')
    completion_date = models.DateField(null=True, blank=True, verbose_name='تاريخ الإنجاز')
    notes = models.TextField(blank=True, verbose_name='ملاحظات المتابعة')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'قرار اجتماع'
        verbose_name_plural = 'قرارات الاجتماعات'
        indexes = [
            models.Index(fields=['assigned_to', 'status'], name='idx_decision_assignee_status'),
            models.Index(fields=['due_date', 'status'],    name='idx_decision_due_status'),
        ]

    def __str__(self):
        return f"{self.decision_number}: {self.title}"

    @property
    def is_overdue(self):
        if self.status in ('pending', 'in_progress') and self.due_date:
            from django.utils import timezone
            return timezone.now().date() > self.due_date
        return False


class PolicyTemplate(models.Model):
    """قالب سياسة جاهز"""

    CATEGORY_CHOICES = [
        ('information_security', 'أمن المعلومات'),
        ('access_control', 'إدارة الوصول'),
        ('data_protection', 'حماية البيانات'),
        ('incident_response', 'الاستجابة للحوادث'),
        ('business_continuity', 'استمرارية الأعمال'),
        ('network_security', 'أمن الشبكات'),
        ('change_management', 'إدارة التغيير'),
        ('compliance', 'الامتثال'),
        ('general', 'عام'),
    ]

    name = models.CharField(max_length=255, verbose_name='اسم القالب')
    name_en = models.CharField(max_length=255, blank=True, verbose_name='الاسم بالإنجليزي')
    description = models.TextField(blank=True, verbose_name='وصف القالب')
    category = models.CharField(
        max_length=30, choices=CATEGORY_CHOICES,
        default='general', verbose_name='التصنيف'
    )

    content = models.JSONField(
        default=dict, verbose_name='محتوى القالب',
        help_text='أقسام القالب: purpose, scope, responsibilities, procedures, penalties, review'
    )

    related_controls = models.TextField(
        blank=True, verbose_name='الضوابط المرتبطة',
        help_text='مثل: NCA ECC 1-1-1, ISO 27001 A.5.1'
    )
    related_frameworks = models.JSONField(
        default=list, blank=True, verbose_name='الأطر المرتبطة'
    )

    version = models.CharField(max_length=20, default='1.0', verbose_name='إصدار القالب')
    is_active = models.BooleanField(default=True, verbose_name='نشط')
    usage_count = models.IntegerField(default=0, verbose_name='عدد الاستخدامات')
    order = models.IntegerField(default=0, verbose_name='الترتيب')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['order', 'name']
        verbose_name = 'قالب سياسة'
        verbose_name_plural = 'قوالب السياسات'

    def __str__(self):
        return self.name
