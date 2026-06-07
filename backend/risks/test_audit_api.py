import pytest
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from risks.factories import AdminUserFactory, AuditorFactory, UserFactory
from risks.models import AuditPlan, AuditExecution, AuditFinding, NonConformity


def _login(client, user):
    client.post('/api/auth/token/', {
        'username': user.username,
        'password': 'TestPass123!'
    }, content_type='application/json')


def _make_plan(user, **kwargs):
    defaults = dict(
        title='Test Plan',
        audit_type='internal',
        scope='test scope',
        start_date=timezone.now().date(),
        end_date=(timezone.now() + timedelta(days=30)).date(),
        lead_auditor=user,
        created_by=user,
    )
    defaults.update(kwargs)
    return AuditPlan.objects.create(**defaults)


@pytest.mark.django_db
class TestAuditPlanAPI:

    def setup_method(self):
        cache.clear()

    def test_create_audit_plan(self, client):
        """Admin ينشئ خطة تدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        response = client.post('/api/audits/plans/', {
            'title': 'تدقيق أمني Q1',
            'audit_type': 'internal',
            'scope': 'جميع الأنظمة',
            'start_date': str(timezone.now().date()),
            'end_date': str((timezone.now() + timedelta(days=30)).date()),
            'lead_auditor': admin.id,
            'status': 'draft',
        }, content_type='application/json')
        assert response.status_code == 201
        assert response.json()['title'] == 'تدقيق أمني Q1'

    def test_list_audit_plans(self, client):
        """عرض قائمة خطط التدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        _make_plan(admin, title='Plan 1')
        response = client.get('/api/audits/plans/')
        assert response.status_code == 200
        assert len(response.json()) >= 1

    def test_retrieve_audit_plan(self, client):
        """جلب تفاصيل خطة واحدة"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        response = client.get(f'/api/audits/plans/{plan.id}/')
        assert response.status_code == 200
        assert response.json()['id'] == plan.id

    def test_update_status(self, client):
        """تحديث حالة خطة التدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin, status='draft')
        response = client.patch(
            f'/api/audits/plans/{plan.id}/update-status/',
            {'status': 'in_progress'},
            content_type='application/json',
        )
        assert response.status_code == 200
        assert response.json()['status'] == 'in_progress'

    def test_update_status_invalid(self, client):
        """حالة غير صالحة ترجع 400"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        response = client.patch(
            f'/api/audits/plans/{plan.id}/update-status/',
            {'status': 'invalid_status'},
            content_type='application/json',
        )
        assert response.status_code == 400

    def test_delete_audit_plan(self, client):
        """حذف خطة تدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        response = client.delete(f'/api/audits/plans/{plan.id}/')
        assert response.status_code == 204


@pytest.mark.django_db
class TestAuditFindingAPI:

    def setup_method(self):
        cache.clear()

    def test_create_finding(self, client):
        """إنشاء ملاحظة تدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        response = client.post('/api/audits/findings/', {
            'audit_plan': plan.id,
            'title': 'ملاحظة أمنية',
            'description': 'وصف الملاحظة',
            'severity': 'major',
            'owner': admin.id,
        }, content_type='application/json')
        assert response.status_code == 201
        assert response.json()['severity'] == 'major'

    def test_filter_findings_by_severity(self, client):
        """فلترة الملاحظات حسب الخطورة"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        AuditFinding.objects.create(audit_plan=plan, title='Critical', description='d', severity='critical', owner=admin, created_by=admin)
        AuditFinding.objects.create(audit_plan=plan, title='Minor', description='d', severity='minor', owner=admin, created_by=admin)

        response = client.get('/api/audits/findings/?severity=critical')
        results = response.json()
        assert response.status_code == 200
        assert all(f['severity'] == 'critical' for f in results)

    def test_filter_findings_by_plan(self, client):
        """فلترة الملاحظات حسب خطة التدقيق"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan1 = _make_plan(admin)
        plan2 = _make_plan(admin)
        AuditFinding.objects.create(audit_plan=plan1, title='F1', description='d', severity='minor', owner=admin, created_by=admin)
        AuditFinding.objects.create(audit_plan=plan2, title='F2', description='d', severity='minor', owner=admin, created_by=admin)

        response = client.get(f'/api/audits/findings/?audit_plan={plan1.id}')
        results = response.json()
        assert response.status_code == 200
        assert len(results) == 1

    def test_list_uses_lightweight_serializer(self, client):
        """list view يستخدم الـ list serializer (بدون evidences)"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        AuditFinding.objects.create(audit_plan=plan, title='F', description='d', severity='minor', owner=admin, created_by=admin)
        response = client.get('/api/audits/findings/')
        assert response.status_code == 200
        # List serializer لا يحتوي على evidences
        assert 'evidences' not in response.json()[0]


@pytest.mark.django_db
class TestNonConformityAPI:

    def setup_method(self):
        cache.clear()

    def test_create_non_conformity(self, client):
        """إنشاء عدم مطابقة"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        finding = AuditFinding.objects.create(
            audit_plan=plan, title='Finding', description='d',
            severity='major', owner=admin, created_by=admin,
        )
        response = client.post('/api/audits/non-conformities/', {
            'finding': finding.id,
            'root_cause': 'السبب الجذري',
            'corrective_action': 'الإجراء التصحيحي',
            'responsible': admin.id,
        }, content_type='application/json')
        assert response.status_code == 201

    def test_filter_nc_by_finding(self, client):
        """فلترة عدم المطابقة حسب الملاحظة"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin)
        f1 = AuditFinding.objects.create(audit_plan=plan, title='F1', description='d', severity='major', owner=admin, created_by=admin)
        f2 = AuditFinding.objects.create(audit_plan=plan, title='F2', description='d', severity='minor', owner=admin, created_by=admin)
        NonConformity.objects.create(finding=f1, root_cause='RC1', corrective_action='CA1', responsible=admin)
        NonConformity.objects.create(finding=f2, root_cause='RC2', corrective_action='CA2', responsible=admin)

        response = client.get(f'/api/audits/non-conformities/?finding={f1.id}')
        assert response.status_code == 200
        assert len(response.json()) == 1


@pytest.mark.django_db
class TestAuditDashboard:

    def setup_method(self):
        cache.clear()

    def test_dashboard_returns_stats(self, client):
        """Dashboard يرجع إحصائيات"""
        admin = AdminUserFactory()
        _login(client, admin)
        response = client.get('/api/audits/dashboard/')
        assert response.status_code == 200
        data = response.json()
        assert 'total_plans' in data
        assert 'total_findings' in data
        assert 'findings_by_severity' in data
        assert 'overdue_findings' in data
        assert 'open_non_conformities' in data

    def test_dashboard_counts_correctly(self, client):
        """Dashboard يحسب الأعداد صح"""
        admin = AdminUserFactory()
        _login(client, admin)
        plan = _make_plan(admin, status='in_progress')
        AuditFinding.objects.create(
            audit_plan=plan, title='F1', description='d',
            severity='critical', owner=admin, created_by=admin,
        )
        response = client.get('/api/audits/dashboard/')
        data = response.json()
        assert data['total_plans'] == 1
        assert data['total_findings'] == 1
        assert data['findings_by_severity']['critical'] == 1
        assert data['active_plans_count'] == 1


@pytest.mark.django_db
class TestAuditPermissions:

    def setup_method(self):
        cache.clear()

    def test_unauthenticated_returns_401(self, client):
        """بدون authentication يرجع 401"""
        response = client.get('/api/audits/plans/')
        assert response.status_code == 401

    def test_auditor_can_create_plan(self, client):
        """Auditor يقدر ينشئ خطة"""
        auditor = AuditorFactory()
        _login(client, auditor)
        response = client.post('/api/audits/plans/', {
            'title': 'Auditor Plan',
            'audit_type': 'internal',
            'scope': 'test',
            'start_date': str(timezone.now().date()),
            'end_date': str((timezone.now() + timedelta(days=30)).date()),
            'lead_auditor': auditor.id,
        }, content_type='application/json')
        assert response.status_code in [200, 201]

    def test_regular_user_read_only(self, client):
        """مستخدم عادي (risk_owner) لا يستطيع الإنشاء"""
        user = UserFactory()  # role='risk_owner'
        _login(client, user)
        response = client.post('/api/audits/plans/', {
            'title': 'Should Fail',
            'audit_type': 'internal',
            'scope': 'test',
            'start_date': str(timezone.now().date()),
            'end_date': str((timezone.now() + timedelta(days=30)).date()),
            'lead_auditor': user.id,
        }, content_type='application/json')
        assert response.status_code == 403

    def test_regular_user_can_read(self, client):
        """مستخدم عادي يستطيع القراءة"""
        user = UserFactory()
        _login(client, user)
        response = client.get('/api/audits/plans/')
        assert response.status_code == 200
