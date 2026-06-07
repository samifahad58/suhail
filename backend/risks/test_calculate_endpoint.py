"""
Tests for POST /api/risks/calculate-score/
Verifies that the authoritative backend risk engine endpoint returns correct scores.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status

from .factories import UserFactory


class CalculateRiskScoreViewTests(APITestCase):
    """Tests for CalculateRiskScoreView (POST /api/risks/calculate-score/)."""

    def setUp(self):
        self.user = UserFactory()
        self.client.force_authenticate(user=self.user)
        self.url = reverse('calculate-risk-score')

    # ── Authentication ────────────────────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        self.client.logout()
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {'likelihood': 3, 'impact': 3})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Score calculation correctness ─────────────────────────────────────────

    def test_very_low_score(self):
        """likelihood=1, impact=1 → score=1, Very Low"""
        response = self.client.post(self.url, {'likelihood': 1, 'impact': 1})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 1)
        self.assertEqual(response.data['level'], 'Very Low')

    def test_low_score(self):
        """likelihood=2, impact=3 → score=6, Low"""
        response = self.client.post(self.url, {'likelihood': 2, 'impact': 3})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 6)
        self.assertEqual(response.data['level'], 'Low')

    def test_moderate_score(self):
        """likelihood=3, impact=4 → score=12, Moderate"""
        response = self.client.post(self.url, {'likelihood': 3, 'impact': 4})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 12)
        self.assertEqual(response.data['level'], 'Moderate')

    def test_high_score(self):
        """likelihood=4, impact=4 → score=16, High"""
        response = self.client.post(self.url, {'likelihood': 4, 'impact': 4})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 16)
        self.assertEqual(response.data['level'], 'High')

    def test_catastrophic_score(self):
        """likelihood=5, impact=5 → score=25, Catastrophic"""
        response = self.client.post(self.url, {'likelihood': 5, 'impact': 5})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 25)
        self.assertEqual(response.data['level'], 'Catastrophic')

    def test_response_shape(self):
        """Response must contain score, level, color, severity, action."""
        response = self.client.post(self.url, {'likelihood': 3, 'impact': 3})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        for field in ('score', 'level', 'color', 'severity', 'action'):
            self.assertIn(field, response.data, f'Missing field: {field}')

    # ── Input boundary clamping ───────────────────────────────────────────────

    def test_clamped_above_5(self):
        """Values > 5 are clamped to 5."""
        response = self.client.post(self.url, {'likelihood': 99, 'impact': 99})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 25)

    def test_clamped_below_1(self):
        """Values < 1 (or 0) are clamped to 1."""
        response = self.client.post(self.url, {'likelihood': 0, 'impact': 0})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['score'], 1)

    # ── Residual calculation (optional control_effectiveness) ─────────────────

    def test_residual_included_when_control_effectiveness_provided(self):
        """When control_effectiveness is provided, response includes residual."""
        response = self.client.post(self.url, {
            'likelihood': 4, 'impact': 4, 'control_effectiveness': 50
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('residual', response.data)
        residual = response.data['residual']
        for field in ('score', 'level'):
            self.assertIn(field, residual)

    def test_residual_score_is_lower_than_inherent(self):
        """Residual score must be <= inherent score when controls are effective."""
        response = self.client.post(self.url, {
            'likelihood': 5, 'impact': 5, 'control_effectiveness': 80
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertLessEqual(response.data['residual']['score'], response.data['score'])

    def test_no_residual_when_control_effectiveness_absent(self):
        """Without control_effectiveness, residual key must not appear."""
        response = self.client.post(self.url, {'likelihood': 3, 'impact': 3})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn('residual', response.data)

    # ── Invalid input ─────────────────────────────────────────────────────────

    def test_invalid_string_returns_400(self):
        """Non-numeric likelihood/impact returns 400."""
        response = self.client.post(self.url, {'likelihood': 'abc', 'impact': 'xyz'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
