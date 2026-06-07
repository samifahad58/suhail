"""
T-305: Evidence Upload Tests
Tests for file upload validation, permissions, download, and delete.
"""
import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from datetime import timedelta

from risks.factories import AdminUserFactory, AuditorFactory, UserFactory
from risks.models import AuditPlan, AuditFinding, AuditEvidence


# ── Helpers ───────────────────────────────────────────────────────────────────

def _login(client, user):
    client.post('/api/auth/token/', {
        'username': user.username,
        'password': 'TestPass123!'
    }, content_type='application/json')


def _make_finding(user):
    plan = AuditPlan.objects.create(
        title='Evidence Test Plan',
        audit_type='internal',
        scope='test scope',
        start_date=timezone.now().date(),
        end_date=(timezone.now() + timedelta(days=30)).date(),
        lead_auditor=user,
        created_by=user,
    )
    return AuditFinding.objects.create(
        audit_plan=plan,
        title='Evidence Test Finding',
        description='Finding for evidence upload tests',
        severity='major',
        owner=user,
        created_by=user,
    )


def _pdf_file(name='test.pdf'):
    return SimpleUploadedFile(name, b'%PDF-1.4 fake pdf content', content_type='application/pdf')


def _png_file(name='screenshot.png'):
    return SimpleUploadedFile(name, b'\x89PNG\r\n\x1a\nfake', content_type='image/png')


# ── Tests ─────────────────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestEvidenceUpload:

    def setup_method(self):
        cache.clear()

    def test_upload_pdf(self, client):
        """رفع ملف PDF — admin"""
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file(),
            'description': 'دليل اختباري',
        })
        assert response.status_code == 201
        data = response.json()
        assert data['file_name'] == 'test.pdf'
        assert data['file_type'] == 'pdf'
        assert 'download_url' in data

    def test_upload_image(self, client):
        """رفع صورة PNG — auditor"""
        auditor = AuditorFactory()
        _login(client, auditor)
        finding = _make_finding(auditor)

        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _png_file(),
        })
        assert response.status_code == 201
        assert response.json()['file_type'] == 'png'

    def test_reject_exe_file(self, client):
        """رفض ملف exe — نوع ممنوع"""
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        exe_file = SimpleUploadedFile(
            'malware.exe', b'MZ fake executable', content_type='application/x-msdownload'
        )
        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': exe_file,
        })
        assert response.status_code == 400
        err = str(response.json())
        assert 'مسموح' in err or 'غير مسموح' in err

    def test_reject_oversized_file(self, client, settings):
        """رفض ملف أكبر من الحد المسموح"""
        settings.MAX_EVIDENCE_FILE_SIZE = 5  # 5 bytes for test
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        big_file = SimpleUploadedFile(
            'big.pdf', b'%PDF-1.4 this is too big now', content_type='application/pdf'
        )
        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': big_file,
        })
        assert response.status_code == 400
        err = str(response.json())
        assert 'حجم' in err or 'MB' in err

    def test_list_evidence_by_finding(self, client):
        """فلترة الأدلة بـ finding_id"""
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        # Upload one evidence
        client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('list_test.pdf'),
        })

        response = client.get(f'/api/audits/evidence/?finding={finding.id}')
        assert response.status_code == 200
        data = response.json()
        items = data if isinstance(data, list) else data.get('results', [])
        assert len(items) >= 1
        assert all(i['finding'] == finding.id for i in items)

    def test_download_evidence(self, client):
        """تحميل دليل عبر endpoint download"""
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        upload_resp = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('download_test.pdf'),
        })
        assert upload_resp.status_code == 201
        evidence_id = upload_resp.json()['id']

        download_resp = client.get(f'/api/audits/evidence/{evidence_id}/download/')
        assert download_resp.status_code == 200
        assert download_resp.get('Content-Disposition', '').startswith('attachment')

    def test_delete_evidence(self, client):
        """حذف دليل — admin"""
        admin = AdminUserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        upload_resp = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('delete_me.pdf'),
        })
        assert upload_resp.status_code == 201
        evidence_id = upload_resp.json()['id']

        delete_resp = client.delete(f'/api/audits/evidence/{evidence_id}/')
        assert delete_resp.status_code == 204
        assert not AuditEvidence.objects.filter(id=evidence_id).exists()

    def test_unauthenticated_upload_rejected(self, client):
        """رفع بدون authentication — 401"""
        response = client.post('/api/audits/evidence/', {})
        assert response.status_code == 401

    def test_regular_user_cannot_upload(self, client):
        """مستخدم عادي (risk_owner) لا يملك صلاحية رفع عبر regular endpoint"""
        # risk_owner has POST permission via EvidencePermission
        # but cannot upload — actually per spec risk_owner CAN upload
        # so we test a non-risk-owner role (governance_specialist = read-only)
        from risks.factories import GovernanceSpecialistFactory
        specialist = GovernanceSpecialistFactory()
        _login(client, specialist)
        admin = AdminUserFactory()
        finding = _make_finding(admin)

        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('no_perms.pdf'),
        })
        assert response.status_code == 403

    def test_risk_owner_can_upload(self, client):
        """risk_owner يستطيع رفع الأدلة"""
        risk_owner = UserFactory()   # default role = risk_owner
        _login(client, risk_owner)
        admin = AdminUserFactory()
        finding = _make_finding(admin)

        response = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('owner_upload.pdf'),
        })
        assert response.status_code == 201

    def test_risk_owner_cannot_delete_others_evidence(self, client):
        """risk_owner لا يستطيع حذف دليل رفعه شخص آخر"""
        admin = AdminUserFactory()
        risk_owner = UserFactory()
        _login(client, admin)
        finding = _make_finding(admin)

        upload_resp = client.post('/api/audits/evidence/', {
            'finding': finding.id,
            'file': _pdf_file('admin_evidence.pdf'),
        })
        assert upload_resp.status_code == 201
        evidence_id = upload_resp.json()['id']

        # Now try to delete as risk_owner
        _login(client, risk_owner)
        delete_resp = client.delete(f'/api/audits/evidence/{evidence_id}/')
        assert delete_resp.status_code == 403
