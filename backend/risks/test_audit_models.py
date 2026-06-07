import pytest
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from risks.factories import AdminUserFactory
from risks.models import (
    AuditPlan, AuditExecution, AuditFinding,
    AuditEvidence, NonConformity, ComplianceFramework,
)


@pytest.mark.django_db
class TestAuditModels:

    def setup_method(self):
        cache.clear()

    def _create_audit_plan(self, user):
        return AuditPlan.objects.create(
            title='تدقيق أمني Q1 2026',
            audit_type='internal',
            scope='جميع أنظمة المعلومات',
            start_date=timezone.now().date(),
            end_date=(timezone.now() + timedelta(days=30)).date(),
            lead_auditor=user,
            status='planned',
            created_by=user,
        )

    def test_create_audit_plan(self):
        """إنشاء خطة تدقيق"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        assert plan.id is not None
        assert plan.title == 'تدقيق أمني Q1 2026'
        assert plan.status == 'planned'

    def test_create_audit_execution(self):
        """إنشاء تنفيذ تدقيق مع checklist item"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        execution = AuditExecution.objects.create(
            audit_plan=plan,
            checklist_item='التحقق من سياسة كلمات المرور',
            status='not_started',
            auditor=user,
        )
        assert execution.id is not None
        assert execution.audit_plan == plan

    def test_create_audit_finding(self):
        """إنشاء ملاحظة تدقيق"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        finding = AuditFinding.objects.create(
            audit_plan=plan,
            title='عدم وجود سياسة نسخ احتياطي',
            description='لم يتم العثور على سياسة موثقة للنسخ الاحتياطي',
            severity='major',
            status='open',
            owner=user,
            due_date=(timezone.now() + timedelta(days=14)).date(),
            created_by=user,
        )
        assert finding.id is not None
        assert finding.severity == 'major'

    def test_create_non_conformity(self):
        """إنشاء عدم مطابقة مرتبطة بملاحظة"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        finding = AuditFinding.objects.create(
            audit_plan=plan,
            title='مخالفة أمنية',
            description='وصف المخالفة',
            severity='critical',
            owner=user,
            created_by=user,
        )
        nc = NonConformity.objects.create(
            finding=finding,
            root_cause='عدم وجود إجراءات موثقة',
            corrective_action='توثيق وتطبيق إجراءات جديدة',
            status='identified',
            responsible=user,
        )
        assert nc.id is not None
        assert nc.finding == finding

    def test_audit_plan_str(self):
        """__str__ يرجع العنوان والحالة"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        assert 'تدقيق أمني' in str(plan)

    def test_finding_severity_ordering(self):
        """الملاحظات مرتبة حسب الخطورة"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        AuditFinding.objects.create(audit_plan=plan, title='Minor', description='d', severity='minor', owner=user, created_by=user)
        AuditFinding.objects.create(audit_plan=plan, title='Critical', description='d', severity='critical', owner=user, created_by=user)
        findings = list(AuditFinding.objects.all())
        assert findings[0].severity == 'critical'

    def test_execution_progress(self):
        """نسبة التقدم تُحسب صحيح"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        e1 = AuditExecution.objects.create(audit_plan=plan, checklist_item='Item 1', status='completed', auditor=user)
        AuditExecution.objects.create(audit_plan=plan, checklist_item='Item 2', status='not_started', auditor=user)
        assert e1.progress_percentage == 50

    def test_cascade_delete_plan_deletes_findings(self):
        """حذف خطة التدقيق يحذف الملاحظات"""
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        AuditFinding.objects.create(audit_plan=plan, title='Test', description='d', severity='minor', owner=user, created_by=user)
        plan_id = plan.id
        plan.delete()
        assert AuditFinding.objects.filter(audit_plan_id=plan_id).count() == 0

    def test_non_conformity_one_to_one(self):
        """كل finding عنده non_conformity واحد فقط"""
        from django.db import IntegrityError
        user = AdminUserFactory()
        plan = self._create_audit_plan(user)
        finding = AuditFinding.objects.create(audit_plan=plan, title='NC Test', description='d', severity='major', owner=user, created_by=user)
        NonConformity.objects.create(finding=finding, root_cause='Root', corrective_action='Fix', responsible=user)

        with pytest.raises(Exception):
            NonConformity.objects.create(finding=finding, root_cause='Root2', corrective_action='Fix2', responsible=user)
