from django.db import models
from django.conf import settings


class AuditLog(models.Model):
    """Comprehensive audit log for tracking all system activities"""

    ACTION_TYPES = [
        ('login', 'User Login'),
        ('logout', 'User Logout'),
        ('create', 'Create Record'),
        ('update', 'Update Record'),
        ('delete', 'Delete Record'),
        ('approve', 'Approve Record'),
        ('reject', 'Reject Record'),
        ('export', 'Export Data'),
        ('import', 'Import Data'),
        ('view', 'View Record'),
        ('status_change', 'Status Change'),
    ]

    OBJECT_TYPES = [
        ('user', 'User'),
        ('risk', 'Risk'),
        ('asset', 'Asset'),
        ('policy', 'Policy'),
        ('compliance', 'Compliance'),
        ('evidence', 'Evidence'),
        ('exception', 'Exception'),
        ('audit', 'Audit'),
        ('system', 'System'),
    ]

    user = models.ForeignKey('CRMSUser', on_delete=models.SET_NULL, null=True, blank=True)
    action_type = models.CharField(max_length=20, choices=ACTION_TYPES)
    object_type = models.CharField(max_length=20, choices=OBJECT_TYPES)
    object_id = models.CharField(max_length=100, blank=True, null=True)
    object_name = models.CharField(max_length=255, blank=True, null=True)
    description = models.TextField()
    old_values = models.JSONField(blank=True, null=True, help_text="Previous values before change")
    new_values = models.JSONField(blank=True, null=True, help_text="New values after change")
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    user_agent = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tbl_audit_log'
        verbose_name = "Audit Log"
        verbose_name_plural = "Audit Logs"
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', 'timestamp']),
            models.Index(fields=['action_type', 'timestamp']),
            models.Index(fields=['object_type', 'object_id']),
        ]

    def __str__(self):
        return f"{self.user} - {self.action_type} - {self.object_type} - {self.timestamp}"


# === Audit Management Models ===

class AuditPlan(models.Model):
    """خطة التدقيق"""

    AUDIT_TYPE_CHOICES = [
        ('internal', 'تدقيق داخلي'),
        ('external', 'تدقيق خارجي'),
        ('compliance', 'تدقيق امتثال'),
        ('risk_based', 'تدقيق مبني على المخاطر'),
        ('follow_up', 'تدقيق متابعة'),
    ]

    STATUS_CHOICES = [
        ('draft', 'مسودة'),
        ('planned', 'مخطط'),
        ('in_progress', 'قيد التنفيذ'),
        ('completed', 'مكتمل'),
        ('cancelled', 'ملغي'),
    ]

    title = models.CharField(max_length=255, verbose_name='عنوان الخطة')
    audit_type = models.CharField(max_length=20, choices=AUDIT_TYPE_CHOICES, verbose_name='نوع التدقيق')
    framework = models.ForeignKey(
        'ComplianceFramework',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='audit_plans',
        verbose_name='إطار الامتثال',
    )
    scope = models.TextField(verbose_name='نطاق التدقيق')
    objectives = models.TextField(blank=True, verbose_name='أهداف التدقيق')
    start_date = models.DateField(verbose_name='تاريخ البدء')
    end_date = models.DateField(verbose_name='تاريخ الانتهاء')
    lead_auditor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='led_audits',
        verbose_name='المدقق الرئيسي',
    )
    team_members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name='audit_team_memberships',
        verbose_name='فريق التدقيق',
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', verbose_name='الحالة')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_audit_plans',
        verbose_name='أنشئ بواسطة',
    )

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'خطة تدقيق'
        verbose_name_plural = 'خطط التدقيق'

    def __str__(self):
        return f"{self.title} ({self.get_status_display()})"


class AuditExecution(models.Model):
    """تنفيذ التدقيق — يتتبع التقدم وقوائم المراجعة"""

    STATUS_CHOICES = [
        ('not_started', 'لم يبدأ'),
        ('in_progress', 'قيد التنفيذ'),
        ('completed', 'مكتمل'),
    ]

    audit_plan = models.ForeignKey(
        'AuditPlan',
        on_delete=models.CASCADE,
        related_name='executions',
        verbose_name='خطة التدقيق',
    )
    checklist_item = models.CharField(max_length=500, blank=True, default='', verbose_name='عنصر المراجعة')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_started', verbose_name='الحالة')
    result = models.CharField(
        max_length=20,
        choices=[
            ('conforming', 'مطابق'),
            ('non_conforming', 'غير مطابق'),
            ('partially_conforming', 'مطابق جزئياً'),
            ('not_applicable', 'غير قابل للتطبيق'),
        ],
        blank=True,
        verbose_name='النتيجة',
    )
    notes = models.TextField(blank=True, verbose_name='ملاحظات')
    auditor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='audit_executions',
        verbose_name='المدقق',
    )
    executed_at = models.DateTimeField(null=True, blank=True, verbose_name='تاريخ التنفيذ')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['audit_plan', 'created_at']
        verbose_name = 'تنفيذ تدقيق'
        verbose_name_plural = 'تنفيذ التدقيق'

    def __str__(self):
        return f"{self.audit_plan.title} - {self.checklist_item[:50]}"

    @property
    def progress_percentage(self):
        """نسبة إكمال عناصر المراجعة لنفس الخطة"""
        total = AuditExecution.objects.filter(audit_plan=self.audit_plan).count()
        completed = AuditExecution.objects.filter(
            audit_plan=self.audit_plan,
            status='completed',
        ).count()
        return round((completed / total * 100) if total > 0 else 0)


class AuditFinding(models.Model):
    """نتائج التدقيق — الملاحظات والمخالفات"""

    SEVERITY_CHOICES = [
        ('critical', 'حرج'),
        ('major', 'رئيسي'),
        ('minor', 'ثانوي'),
        ('observation', 'ملاحظة'),
        ('opportunity', 'فرصة تحسين'),
    ]

    STATUS_CHOICES = [
        ('open', 'مفتوح'),
        ('in_progress', 'قيد المعالجة'),
        ('resolved', 'تم الحل'),
        ('verified', 'تم التحقق'),
        ('closed', 'مغلق'),
    ]

    audit_plan = models.ForeignKey(
        'AuditPlan',
        on_delete=models.CASCADE,
        related_name='findings',
        verbose_name='خطة التدقيق',
    )
    title = models.CharField(max_length=255, verbose_name='عنوان الملاحظة')
    description = models.TextField(verbose_name='وصف الملاحظة')
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, verbose_name='الخطورة')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open', verbose_name='الحالة')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='owned_findings',
        verbose_name='المسؤول عن المعالجة',
    )
    due_date = models.DateField(null=True, blank=True, verbose_name='تاريخ الاستحقاق')
    control_ref_cc = models.ForeignKey(
        'risks.ComplianceControl',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='audit_findings_cc',
        verbose_name='مرجع الضابط (ComplianceControl)',
        help_text=(
            'Phase-3.5: FK for ComplianceControl-backed frameworks (ISO+). '
            'TODO(Phase-4): Consolidate with control_ref after legacy SC removal.'
        ),
    )
    recommendation = models.TextField(blank=True, verbose_name='التوصية')
    converted_risk_id = models.IntegerField(null=True, blank=True, verbose_name='رقم الخطر المحوّل')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_findings',
        verbose_name='أنشئ بواسطة',
    )

    class Meta:
        app_label = 'risks'
        ordering = ['severity', '-created_at']
        verbose_name = 'ملاحظة تدقيق'
        verbose_name_plural = 'ملاحظات التدقيق'
        indexes = [
            models.Index(fields=['severity', 'status'], name='idx_finding_severity_status'),
            models.Index(fields=['owner', 'due_date'], name='idx_finding_owner_due'),
        ]

    def __str__(self):
        return f"{self.title} ({self.get_severity_display()})"


class AuditEvidence(models.Model):
    """أدلة التدقيق — الملفات المرفقة"""

    finding = models.ForeignKey(
        'AuditFinding',
        on_delete=models.CASCADE,
        related_name='evidences',
        verbose_name='ملاحظة التدقيق',
    )
    file = models.FileField(
        upload_to='audit_evidence/%Y/%m/',
        verbose_name='الملف',
    )
    file_name = models.CharField(max_length=255, verbose_name='اسم الملف')
    description = models.TextField(blank=True, verbose_name='وصف الدليل')
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='uploaded_audit_evidence',
        verbose_name='رُفع بواسطة',
    )
    upload_date = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الرفع')

    class Meta:
        app_label = 'risks'
        ordering = ['-upload_date']
        verbose_name = 'دليل تدقيق'
        verbose_name_plural = 'أدلة التدقيق'

    def __str__(self):
        return f"{self.file_name} - {self.finding.title}"


class NonConformity(models.Model):
    """عدم المطابقة — الإجراءات التصحيحية"""

    STATUS_CHOICES = [
        ('identified', 'تم التحديد'),
        ('root_cause_analysis', 'تحليل السبب الجذري'),
        ('corrective_action_planned', 'تم تخطيط الإجراء التصحيحي'),
        ('corrective_action_implemented', 'تم تنفيذ الإجراء التصحيحي'),
        ('verification_pending', 'بانتظار التحقق'),
        ('verified', 'تم التحقق'),
        ('closed', 'مغلق'),
    ]

    finding = models.OneToOneField(
        'AuditFinding',
        on_delete=models.CASCADE,
        related_name='non_conformity',
        verbose_name='ملاحظة التدقيق',
    )
    root_cause = models.TextField(verbose_name='السبب الجذري')
    root_cause_method = models.CharField(
        max_length=50,
        choices=[
            ('five_whys', '5 لماذا'),
            ('fishbone', 'مخطط السمكة'),
            ('pareto', 'تحليل باريتو'),
            ('fault_tree', 'شجرة الأخطاء'),
            ('other', 'أخرى'),
        ],
        blank=True,
        verbose_name='طريقة تحليل السبب الجذري',
    )
    corrective_action = models.TextField(verbose_name='الإجراء التصحيحي')
    preventive_action = models.TextField(blank=True, verbose_name='الإجراء الوقائي')
    status = models.CharField(max_length=40, choices=STATUS_CHOICES, default='identified', verbose_name='الحالة')
    responsible = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='assigned_non_conformities',
        verbose_name='المسؤول',
    )
    target_date = models.DateField(null=True, blank=True, verbose_name='التاريخ المستهدف')
    verification_date = models.DateField(null=True, blank=True, verbose_name='تاريخ التحقق')
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='verified_non_conformities',
        verbose_name='تم التحقق بواسطة',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'عدم مطابقة'
        verbose_name_plural = 'حالات عدم المطابقة'

    def __str__(self):
        return f"NC: {self.finding.title} ({self.get_status_display()})"


class AuditChecklistItem(models.Model):
    """بند في checklist التدقيق — مرتبط بضابط من الإطار المرجعي"""

    STATUS_CHOICES = [
        ('not_assessed', 'لم يُقيَّم'),
        ('compliant', 'مطابق'),
        ('non_compliant', 'غير مطابق'),
        ('partially_compliant', 'مطابق جزئياً'),
        ('observation', 'ملاحظة'),
        ('not_applicable', 'لا ينطبق'),
    ]

    execution = models.ForeignKey(
        'AuditExecution',
        on_delete=models.CASCADE,
        related_name='checklist_items',
        verbose_name='التنفيذ',
    )
    control_cc = models.ForeignKey(
        'risks.ComplianceControl',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='audit_checklist_items_cc',
        verbose_name='الضابط (ComplianceControl)',
    )
    control_ref = models.CharField(max_length=100, blank=True, verbose_name='مرجع الضابط')
    control_name = models.CharField(max_length=500, blank=True, verbose_name='اسم الضابط')
    domain = models.CharField(max_length=255, blank=True, verbose_name='المجال')
    status = models.CharField(
        max_length=25, choices=STATUS_CHOICES,
        default='not_assessed', verbose_name='الحالة',
    )
    notes = models.TextField(blank=True, verbose_name='ملاحظات المدقق')
    assessed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assessed_checklist_items',
        verbose_name='قيّم بواسطة',
    )
    assessed_at = models.DateTimeField(null=True, blank=True, verbose_name='تاريخ التقييم')
    order = models.IntegerField(default=0, verbose_name='الترتيب')

    class Meta:
        app_label = 'risks'
        ordering = ['order', 'control_ref']
        verbose_name = 'بند تدقيق'
        verbose_name_plural = 'بنود التدقيق'

    def __str__(self):
        return f"{self.control_ref} — {self.status}"


class EvidenceRequest(models.Model):
    """طلب دليل من قسم معين أثناء التدقيق"""

    STATUS_CHOICES = [
        ('pending', 'بانتظار الرد'),
        ('submitted', 'تم التقديم'),
        ('accepted', 'مقبول'),
        ('rejected', 'مرفوض'),
    ]

    PRIORITY_CHOICES = [
        ('high', 'عالية'),
        ('medium', 'متوسطة'),
        ('low', 'منخفضة'),
    ]

    execution = models.ForeignKey(
        'AuditExecution',
        on_delete=models.CASCADE,
        related_name='evidence_requests',
        verbose_name='التنفيذ',
    )
    checklist_item = models.ForeignKey(
        'AuditChecklistItem',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='evidence_requests',
        verbose_name='بند الـ Checklist',
    )
    title = models.CharField(max_length=255, verbose_name='عنوان الطلب')
    description = models.TextField(blank=True, verbose_name='وصف الدليل المطلوب')
    requested_from = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='received_evidence_requests',
        verbose_name='مطلوب من',
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sent_evidence_requests',
        verbose_name='طُلب بواسطة',
    )
    department = models.ForeignKey(
        'Department',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='evidence_requests',
        verbose_name='القسم',
    )
    priority = models.CharField(
        max_length=10, choices=PRIORITY_CHOICES,
        default='medium', verbose_name='الأولوية',
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='pending', verbose_name='الحالة',
    )
    due_date = models.DateField(null=True, blank=True, verbose_name='الموعد النهائي')
    response_notes = models.TextField(blank=True, verbose_name='ملاحظات الرد')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'risks'
        ordering = ['-created_at']
        verbose_name = 'طلب دليل'
        verbose_name_plural = 'طلبات الأدلة'

    def __str__(self):
        return f"{self.title} — {self.status}"

    @property
    def is_overdue(self):
        if self.status == 'pending' and self.due_date:
            from django.utils import timezone
            return timezone.now().date() > self.due_date
        return False
