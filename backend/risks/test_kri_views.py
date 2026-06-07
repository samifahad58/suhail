"""
Tests for risks/views/kri_views.py — KeyRiskIndicator ViewSet.
Covers: list, create, retrieve, update, delete, record-measurement, history, dashboard.
"""
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from risks.models import CRMSUser, RiskRegister, KeyRiskIndicator, KRIMeasurement


def _make_user(username='kriuser', role='risk_analyst'):
    return CRMSUser.objects.create_user(
        username=username,
        email=f'{username}@test.local',
        password='Test1234!',
        full_name='KRI Test User',
        role=role,
    )


def _make_risk(owner):
    return RiskRegister.objects.create(
        risk_title='KRI Test Risk',
        description='desc',
        owner_primary=owner,
    )


def _make_kri(risk, owner, name='Test KRI', direction='above'):
    return KeyRiskIndicator.objects.create(
        name=name,
        risk=risk,
        owner=owner,
        created_by=owner,
        unit='count',
        frequency='monthly',
        threshold_green=10.0,
        threshold_yellow=20.0,
        threshold_red=30.0,
        threshold_direction=direction,
        is_active=True,
    )


class KRIListCreateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user()
        self.client.force_authenticate(user=self.user)
        self.risk = _make_risk(self.user)

    def test_list_kris(self):
        _make_kri(self.risk, self.user)
        resp = self.client.get('/api/kris/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_list_kris_filter_by_risk(self):
        _make_kri(self.risk, self.user)
        resp = self.client.get(f'/api/kris/?risk={self.risk.id}')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        results = data if isinstance(data, list) else data.get('results', [])
        self.assertTrue(all(k['risk'] == self.risk.id for k in results))

    def test_list_kris_filter_active(self):
        _make_kri(self.risk, self.user)
        resp = self.client.get('/api/kris/?active=true')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_create_kri(self):
        payload = {
            'name': 'New KRI',
            'risk': self.risk.id,
            'unit': 'percentage',
            'frequency': 'weekly',
            'threshold_green': 5.0,
            'threshold_yellow': 15.0,
            'threshold_red': 25.0,
            'threshold_direction': 'above',
        }
        resp = self.client.post('/api/kris/', payload, format='json')
        self.assertIn(resp.status_code, [status.HTTP_201_CREATED, status.HTTP_200_OK])

    def test_unauthenticated_blocked(self):
        client = APIClient()
        resp = client.get('/api/kris/')
        self.assertIn(resp.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_retrieve_kri(self):
        kri = _make_kri(self.risk, self.user)
        resp = self.client.get(f'/api/kris/{kri.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.json()['name'], kri.name)

    def test_update_kri(self):
        kri = _make_kri(self.risk, self.user)
        resp = self.client.patch(f'/api/kris/{kri.id}/', {'name': 'Updated KRI'}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        kri.refresh_from_db()
        self.assertEqual(kri.name, 'Updated KRI')

    def test_delete_kri(self):
        kri = _make_kri(self.risk, self.user)
        resp = self.client.delete(f'/api/kris/{kri.id}/')
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(KeyRiskIndicator.objects.filter(id=kri.id).exists())


class KRIRecordMeasurementTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user('kriuser2')
        self.client.force_authenticate(user=self.user)
        self.risk = _make_risk(self.user)
        self.kri = _make_kri(self.risk, self.user)

    def test_record_measurement_green(self):
        resp = self.client.post(
            f'/api/kris/{self.kri.id}/record-measurement/',
            {'value': 5.0, 'period': '2026-Q1'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertIn('measurement', data)
        self.assertIn('kri', data)
        self.kri.refresh_from_db()
        self.assertEqual(self.kri.current_value, 5.0)
        self.assertEqual(self.kri.current_status, 'green')

    def test_record_measurement_yellow(self):
        # threshold_yellow=20 threshold_red=30 → value between them = yellow
        resp = self.client.post(
            f'/api/kris/{self.kri.id}/record-measurement/',
            {'value': 25.0},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.kri.refresh_from_db()
        self.assertEqual(self.kri.current_status, 'yellow')

    def test_record_measurement_red(self):
        resp = self.client.post(
            f'/api/kris/{self.kri.id}/record-measurement/',
            {'value': 35.0},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.kri.refresh_from_db()
        self.assertEqual(self.kri.current_status, 'red')

    def test_record_measurement_missing_value(self):
        resp = self.client.post(
            f'/api/kris/{self.kri.id}/record-measurement/',
            {},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_measurement_stored_in_db(self):
        self.client.post(
            f'/api/kris/{self.kri.id}/record-measurement/',
            {'value': 8.0, 'notes': 'Weekly check'},
            format='json',
        )
        self.assertEqual(KRIMeasurement.objects.filter(kri=self.kri).count(), 1)


class KRIHistoryTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user('kriuser3')
        self.client.force_authenticate(user=self.user)
        self.risk = _make_risk(self.user)
        self.kri = _make_kri(self.risk, self.user)

    def test_history_empty(self):
        resp = self.client.get(f'/api/kris/{self.kri.id}/history/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertEqual(data['kri_id'], self.kri.id)
        self.assertEqual(data['measurements'], [])

    def test_history_with_measurements(self):
        KRIMeasurement.objects.create(
            kri=self.kri, value=12.0, status='yellow',
            period='2026-01', measured_by=self.user,
        )
        resp = self.client.get(f'/api/kris/{self.kri.id}/history/?months=3')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.json()['measurements']), 1)

    def test_history_thresholds_in_response(self):
        resp = self.client.get(f'/api/kris/{self.kri.id}/history/')
        thresholds = resp.json()['thresholds']
        self.assertEqual(thresholds['green'], self.kri.threshold_green)
        self.assertEqual(thresholds['red'], self.kri.threshold_red)


class KRIDashboardTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = _make_user('kriuser4')
        self.client.force_authenticate(user=self.user)
        self.risk = _make_risk(self.user)

    def test_dashboard_empty(self):
        resp = self.client.get('/api/kris/dashboard/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertIn('total', data)
        self.assertIn('green', data)
        self.assertIn('red', data)
        self.assertIn('critical_kris', data)

    def test_dashboard_counts(self):
        kri1 = _make_kri(self.risk, self.user, 'KRI A')
        kri2 = _make_kri(self.risk, self.user, 'KRI B')
        kri1.current_status = 'green'
        kri1.save(update_fields=['current_status'])
        kri2.current_status = 'red'
        kri2.save(update_fields=['current_status'])

        resp = self.client.get('/api/kris/dashboard/')
        data = resp.json()
        self.assertEqual(data['green'], 1)
        self.assertEqual(data['red'], 1)
        self.assertEqual(len(data['critical_kris']), 1)
