"""
Tests for risks/views/tprm.py — Vendor / Contract / Assessment / Finding ViewSets.

Coverage:
  - list vendors (authenticated)
  - create vendor (admin → 201)
  - create vendor (read-only auditor role → 403)
  - vendor stats endpoint
  - nested vendor → contracts / assessments actions
  - assessment findings nested action
  - vendor detail includes contracts + assessments
"""
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

from risks.models import (
    CRMSUser, Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding,
)


def _make_user(username, role, is_staff=False):
    u = CRMSUser.objects.create_user(
        username=username,
        email=f'{username}@test.local',
        password='Test1234!',
        full_name=f'Test {username}',
        role=role,
    )
    if is_staff:
        u.is_staff = True
        u.save(update_fields=['is_staff'])
    return u


def _make_vendor(creator, name='ACME Cloud', criticality='high', status_='active'):
    return Vendor.objects.create(
        name=name,
        legal_name=f'{name} LLC',
        country='Saudi Arabia',
        vendor_type='technology',
        criticality=criticality,
        status=status_,
        inherent_risk_score=15,
        residual_risk_score=8,
        created_by=creator,
        owner=creator,
    )


class VendorListCreateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = _make_user('tprmadmin', 'admin', is_staff=True)
        self.auditor = _make_user('tprmauditor', 'auditor')

    def test_list_vendors_as_admin(self):
        _make_vendor(self.admin)
        self.client.force_authenticate(user=self.admin)
        resp = self.client.get('/api/vendors/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        payload = resp.json()
        results = payload if isinstance(payload, list) else payload.get('results', [])
        self.assertGreaterEqual(len(results), 1)

    def test_create_vendor_as_admin(self):
        self.client.force_authenticate(user=self.admin)
        payload = {
            'name': 'New Vendor Inc.',
            'legal_name': 'New Vendor Inc.',
            'vendor_type': 'technology',
            'criticality': 'medium',
            'status': 'prospective',
            'country': 'Saudi Arabia',
        }
        resp = self.client.post('/api/vendors/', payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.json()['name'], 'New Vendor Inc.')

    def test_create_vendor_as_auditor_is_forbidden(self):
        """Auditors are read-only in TPRM."""
        self.client.force_authenticate(user=self.auditor)
        payload = {
            'name': 'Sneaky Vendor',
            'vendor_type': 'technology',
            'criticality': 'low',
            'status': 'prospective',
        }
        resp = self.client.post('/api/vendors/', payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_list_vendors_as_auditor_is_allowed(self):
        _make_vendor(self.admin)
        self.client.force_authenticate(user=self.auditor)
        resp = self.client.get('/api/vendors/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)


class VendorStatsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = _make_user('statsadmin', 'admin', is_staff=True)
        self.client.force_authenticate(user=self.admin)
        _make_vendor(self.admin, name='V-Critical', criticality='critical', status_='active')
        _make_vendor(self.admin, name='V-High',     criticality='high',     status_='active')
        _make_vendor(self.admin, name='V-Low',      criticality='low',      status_='terminated')

    def test_stats_shape_and_counts(self):
        resp = self.client.get('/api/vendors/stats/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertEqual(data['total_vendors'], 3)
        self.assertEqual(data['active_vendors'], 2)
        self.assertEqual(data['critical_vendors'], 1)
        self.assertEqual(data['high_risk_vendors'], 2)
        self.assertIn('by_criticality', data)
        self.assertIn('by_status', data)
        self.assertIn('by_type', data)
        self.assertIn('active_contracts', data)
        self.assertIn('open_findings', data)


class VendorNestedActionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = _make_user('nestedadmin', 'admin', is_staff=True)
        self.client.force_authenticate(user=self.admin)
        self.vendor = _make_vendor(self.admin)

    def test_list_contracts_on_vendor(self):
        VendorContract.objects.create(
            vendor=self.vendor, contract_number='C-001',
            start_date='2025-01-01', annual_value=100000,
        )
        resp = self.client.get(f'/api/vendors/{self.vendor.id}/contracts/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.json()), 1)

    def test_create_contract_on_vendor(self):
        payload = {
            'contract_number': 'C-002',
            'title': 'Service agreement',
            'start_date': '2025-06-01',
            'annual_value': 250000,
            'currency': 'SAR',
            'renewal_type': 'manual',
        }
        resp = self.client.post(f'/api/vendors/{self.vendor.id}/contracts/', payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.vendor.contracts.count(), 1)

    def test_create_assessment_on_vendor(self):
        payload = {
            'assessment_type': 'initial',
            'status': 'draft',
            'inherent_risk_score': 15,
            'residual_risk_score': 8,
        }
        resp = self.client.post(f'/api/vendors/{self.vendor.id}/assessments/', payload, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.vendor.assessments.count(), 1)
        # assessed_by is auto-filled from request.user
        self.assertEqual(self.vendor.assessments.first().assessed_by_id, self.admin.id)

    def test_detail_serializer_includes_nested(self):
        assessment = VendorAssessment.objects.create(
            vendor=self.vendor, assessment_type='initial', status='draft',
        )
        VendorAssessmentFinding.objects.create(
            assessment=assessment, title='Missing DPA', severity='high',
        )
        resp = self.client.get(f'/api/vendors/{self.vendor.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertIn('contracts', data)
        self.assertIn('assessments', data)
        self.assertEqual(len(data['assessments']), 1)
        self.assertEqual(data['assessments'][0]['findings_count'], 1)


class VendorAssessmentFindingsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = _make_user('findadmin', 'admin', is_staff=True)
        self.client.force_authenticate(user=self.admin)
        self.vendor = _make_vendor(self.admin)
        self.assessment = VendorAssessment.objects.create(
            vendor=self.vendor, assessment_type='initial', status='in_progress',
            assessed_by=self.admin,
        )

    def test_create_finding_on_assessment(self):
        payload = {
            'title': 'No encryption at rest',
            'severity': 'high',
            'status': 'open',
            'recommendation': 'Enable AES-256 encryption on all storage.',
        }
        resp = self.client.post(
            f'/api/vendor-assessments/{self.assessment.id}/findings/',
            payload, format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.assessment.findings.count(), 1)
        self.assertEqual(self.assessment.findings.first().severity, 'high')

    def test_list_findings_via_flat_viewset_filter(self):
        VendorAssessmentFinding.objects.create(
            assessment=self.assessment, title='F1', severity='low',
        )
        VendorAssessmentFinding.objects.create(
            assessment=self.assessment, title='F2', severity='critical',
        )
        resp = self.client.get(
            f'/api/vendor-findings/?assessment={self.assessment.id}',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        body = resp.json()
        results = body if isinstance(body, list) else body.get('results', [])
        self.assertEqual(len(results), 2)
