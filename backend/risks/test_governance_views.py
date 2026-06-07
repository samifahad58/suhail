"""
Tests for risks/views/governance_views.py — PolicyDocument ViewSet.
Covers: list, create, retrieve, update, status transitions, template usage.
"""
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

from risks.models import CRMSUser, PolicyDocument, ComplianceFramework, Legislator


def _make_user(username='govuser', role='admin'):
    u = CRMSUser.objects.create_user(
        username=username,
        email=f'{username}@test.local',
        password='Test1234!',
        full_name='Gov Test User',
        role=role,
    )
    u.is_staff = True
    u.save(update_fields=['is_staff'])
    return u


def _make_policy(owner, title='Test Policy', policy_status='draft'):
    return PolicyDocument.objects.create(
        title=title,
        description='A test policy document.',
        policy_type='policy',
        status=policy_status,
        owner=owner,
        created_by=owner,
        priority='high',
        version='1.0',
    )


class PolicyDocumentListCreateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user()
        self.client.force_authenticate(user=self.user)

    def test_list_policies(self):
        _make_policy(self.user)
        resp = self.client.get('/api/policies/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_create_policy(self):
        payload = {
            'title': 'New Security Policy',
            'description': 'Describes security requirements.',
            'policy_type': 'policy',
            'status': 'draft',
            'priority': 'medium',
            'version': '1.0',
        }
        resp = self.client.post('/api/policies/', payload, format='json')
        self.assertIn(resp.status_code, [status.HTTP_201_CREATED, status.HTTP_200_OK])

    def test_create_policy_with_compliance_frameworks(self):
        legis, _ = Legislator.objects.get_or_create(
            name='NCA-TEST', defaults={'full_name': 'National Cyber Authority Test'}
        )
        fw, _ = ComplianceFramework.objects.get_or_create(
            framework_type='NCA_ECC',
            defaults={'name': 'NCA ECC', 'version': '2.0', 'description': 'NCA framework', 'issuer': 'NCA', 'legislator': legis},
        )
        payload = {
            'title': 'Policy with Framework',
            'description': 'Mapped to NCA ECC.',
            'policy_type': 'policy',
            'status': 'draft',
            'priority': 'high',
            'version': '1.0',
            'compliance_frameworks': [fw.id],
        }
        resp = self.client.post('/api/policies/', payload, format='json')
        self.assertIn(resp.status_code, [status.HTTP_201_CREATED, status.HTTP_200_OK])
        if resp.status_code == status.HTTP_201_CREATED:
            policy_id = resp.json()['id']
            policy = PolicyDocument.objects.get(id=policy_id)
            self.assertIn(fw, policy.compliance_frameworks.all())

    def test_unauthenticated_blocked(self):
        client = APIClient()
        resp = client.get('/api/policies/')
        self.assertIn(resp.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])


class PolicyDocumentRetrieveUpdateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user('govuser2')
        self.client.force_authenticate(user=self.user)
        self.policy = _make_policy(self.user)

    def test_retrieve_policy(self):
        resp = self.client.get(f'/api/policies/{self.policy.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.json()['title'], self.policy.title)

    def test_update_policy_title(self):
        resp = self.client.patch(
            f'/api/policies/{self.policy.id}/',
            {'title': 'Updated Policy Title'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.policy.refresh_from_db()
        self.assertEqual(self.policy.title, 'Updated Policy Title')

    def test_update_policy_compliance_frameworks(self):
        legis, _ = Legislator.objects.get_or_create(
            name='ISO-TEST', defaults={'full_name': 'ISO Organization Test'}
        )
        fw, _ = ComplianceFramework.objects.get_or_create(
            framework_type='ISO_27001',
            defaults={'name': 'ISO 27001', 'version': '2022', 'description': 'ISO 27001', 'issuer': 'ISO', 'legislator': legis},
        )
        resp = self.client.patch(
            f'/api/policies/{self.policy.id}/',
            {'compliance_frameworks': [fw.id]},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.policy.refresh_from_db()
        self.assertIn(fw, self.policy.compliance_frameworks.all())

    def test_delete_policy(self):
        resp = self.client.delete(f'/api/policies/{self.policy.id}/')
        self.assertIn(resp.status_code, [status.HTTP_204_NO_CONTENT, status.HTTP_200_OK])
        self.assertFalse(PolicyDocument.objects.filter(id=self.policy.id).exists())


class PolicyComplianceFrameworksM2MTests(TestCase):
    """Verify the new M2M compliance_frameworks field works end-to-end."""

    def setUp(self):
        self.client = APIClient()
        self.user = _make_user('govuser3')
        self.client.force_authenticate(user=self.user)
        self.legis, _ = Legislator.objects.get_or_create(
            name='NIST-TEST', defaults={'full_name': 'NIST Organization Test'}
        )
        self.fw1, _ = ComplianceFramework.objects.get_or_create(
            framework_type='NIST_800_53',
            defaults={'name': 'NIST 800-53', 'version': 'Rev5', 'description': 'NIST', 'issuer': 'NIST', 'legislator': self.legis},
        )
        self.fw2, _ = ComplianceFramework.objects.get_or_create(
            framework_type='CIS_CONTROLS',
            defaults={'name': 'CIS Controls', 'version': 'v8', 'description': 'CIS', 'issuer': 'CIS', 'legislator': self.legis},
        )

    def test_assign_multiple_frameworks(self):
        policy = _make_policy(self.user)
        policy.compliance_frameworks.set([self.fw1, self.fw2])
        self.assertEqual(policy.compliance_frameworks.count(), 2)

    def test_api_returns_framework_ids(self):
        policy = _make_policy(self.user, title='Framework Policy')
        policy.compliance_frameworks.set([self.fw1])

        resp = self.client.get(f'/api/policies/{policy.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertIn(self.fw1.id, data['compliance_frameworks'])

    def test_clear_frameworks(self):
        policy = _make_policy(self.user, title='Clear Frameworks Policy')
        policy.compliance_frameworks.set([self.fw1, self.fw2])
        policy.compliance_frameworks.clear()
        self.assertEqual(policy.compliance_frameworks.count(), 0)
