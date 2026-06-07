"""
T-207 — Object-Level Permission Tests
Verifies that each role sees and can modify only the data permitted by their role.
"""

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from risks.factories import (
    AdminUserFactory,
    AuditorFactory,
    GRCManagerFactory,
    GovernanceSpecialistFactory,
    RiskAnalystFactory,
    RiskRegisterFactory,
    TreatmentPlanFactory,
    UserFactory,          # default role = risk_owner
)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _list_url():
    return reverse('risk-register-list')


def _detail_url(pk):
    return reverse('risk-register-detail', args=[pk])


def _tp_list_url():
    return reverse('treatment-plan-list')


def _tp_detail_url(pk):
    return reverse('treatment-plan-detail', args=[pk])


# ── RiskRegister — queryset / list tests ─────────────────────────────────────

class RiskRegisterListPermissionTests(APITestCase):
    """Verify that GET /api/risks/ returns the correct subset per role."""

    def setUp(self):
        self.owner1 = UserFactory(role='risk_owner')
        self.owner2 = UserFactory(role='risk_owner')

        self.risk_owned_by_1   = RiskRegisterFactory(owner_primary=self.owner1)
        self.risk_owned_by_2   = RiskRegisterFactory(owner_primary=self.owner2)
        self.risk_secondary_1  = RiskRegisterFactory(owner_secondary=self.owner1)
        self.unowned_risk      = RiskRegisterFactory()

    def _ids(self, response):
        return {r['id'] for r in response.data['results']}

    # ── risk_owner ────────────────────────────────────────────────────────────

    def test_risk_owner_sees_only_own_risks(self):
        """risk_owner list → only risks where they are primary or secondary owner."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._ids(resp)
        self.assertIn(self.risk_owned_by_1.id, ids)
        self.assertIn(self.risk_secondary_1.id, ids)
        self.assertNotIn(self.risk_owned_by_2.id, ids)
        self.assertNotIn(self.unowned_risk.id, ids)

    def test_risk_owner_cannot_retrieve_others_risk(self):
        """risk_owner detail on a risk they don't own → 404."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_detail_url(self.risk_owned_by_2.pk))
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_risk_owner_can_retrieve_own_risk(self):
        """risk_owner detail on their own risk → 200."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_detail_url(self.risk_owned_by_1.pk))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_risk_owner_secondary_can_retrieve_risk(self):
        """risk_owner listed as secondary owner can retrieve the risk."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_detail_url(self.risk_secondary_1.pk))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    # ── admin / grc_manager / risk_analyst — full visibility ─────────────────

    def test_admin_sees_all_risks(self):
        admin = AdminUserFactory()
        self.client.force_authenticate(admin)
        resp = self.client.get(_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._ids(resp)
        for risk in [self.risk_owned_by_1, self.risk_owned_by_2,
                     self.risk_secondary_1, self.unowned_risk]:
            self.assertIn(risk.id, ids)

    def test_grc_manager_sees_all_risks(self):
        manager = GRCManagerFactory()
        self.client.force_authenticate(manager)
        resp = self.client.get(_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._ids(resp)
        self.assertIn(self.unowned_risk.id, ids)
        self.assertIn(self.risk_owned_by_1.id, ids)

    def test_risk_analyst_sees_all_risks(self):
        analyst = RiskAnalystFactory()
        self.client.force_authenticate(analyst)
        resp = self.client.get(_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._ids(resp)
        self.assertIn(self.unowned_risk.id, ids)
        self.assertIn(self.risk_owned_by_2.id, ids)

    def test_auditor_sees_all_risks(self):
        auditor = AuditorFactory()
        self.client.force_authenticate(auditor)
        resp = self.client.get(_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._ids(resp)
        self.assertIn(self.unowned_risk.id, ids)
        self.assertIn(self.risk_owned_by_1.id, ids)


# ── RiskRegister — write permission tests ─────────────────────────────────────

class RiskRegisterWritePermissionTests(APITestCase):
    """Verify write access rules per role."""

    def setUp(self):
        self.owner1 = UserFactory(role='risk_owner')
        self.owner2 = UserFactory(role='risk_owner')
        self.risk   = RiskRegisterFactory(owner_primary=self.owner1)

    # ── risk_owner ────────────────────────────────────────────────────────────

    def test_risk_owner_can_update_own_risk(self):
        """risk_owner can PATCH a risk they own."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.patch(
            _detail_url(self.risk.pk),
            {'risk_title': 'Updated by owner'},
            format='json',
        )
        self.assertIn(resp.status_code, [status.HTTP_200_OK, status.HTTP_202_ACCEPTED])

    def test_risk_owner_cannot_update_others_risk(self):
        """risk_owner PATCH on a risk they don't own → 404 (filtered out of queryset)."""
        self.client.force_authenticate(self.owner2)
        resp = self.client.patch(
            _detail_url(self.risk.pk),
            {'risk_title': 'Should not update'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    # ── auditor — read-only ───────────────────────────────────────────────────

    def test_auditor_cannot_create_risk(self):
        """auditor POST → 403."""
        auditor = AuditorFactory()
        self.client.force_authenticate(auditor)
        resp = self.client.post(
            _list_url(),
            {'risk_title': 'Auditor risk'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_auditor_cannot_update_risk(self):
        """auditor PATCH → 403 (blocked at has_permission level)."""
        auditor = AuditorFactory()
        self.client.force_authenticate(auditor)
        resp = self.client.patch(
            _detail_url(self.risk.pk),
            {'risk_title': 'Auditor update'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    # ── admin / analyst — full write ──────────────────────────────────────────

    def test_admin_can_update_any_risk(self):
        """admin can PATCH any risk."""
        admin = AdminUserFactory()
        self.client.force_authenticate(admin)
        resp = self.client.patch(
            _detail_url(self.risk.pk),
            {'risk_title': 'Admin updated'},
            format='json',
        )
        self.assertIn(resp.status_code, [status.HTTP_200_OK, status.HTTP_202_ACCEPTED])

    def test_risk_analyst_can_update_any_risk(self):
        """risk_analyst can PATCH any risk."""
        analyst = RiskAnalystFactory()
        self.client.force_authenticate(analyst)
        resp = self.client.patch(
            _detail_url(self.risk.pk),
            {'risk_title': 'Analyst updated'},
            format='json',
        )
        self.assertIn(resp.status_code, [status.HTTP_200_OK, status.HTTP_202_ACCEPTED])


# ── TreatmentPlan — queryset tests ────────────────────────────────────────────

class TreatmentPlanPermissionTests(APITestCase):
    """Verify treatment-plan visibility is filtered for risk_owner."""

    def setUp(self):
        self.owner1 = UserFactory(role='risk_owner')
        self.owner2 = UserFactory(role='risk_owner')

        self.risk1 = RiskRegisterFactory(owner_primary=self.owner1)
        self.risk2 = RiskRegisterFactory(owner_primary=self.owner2)

        self.tp1 = TreatmentPlanFactory(risk=self.risk1)
        self.tp2 = TreatmentPlanFactory(risk=self.risk2)

    def _tp_ids(self, response):
        return {r['id'] for r in response.data['results']}

    def test_risk_owner_sees_only_own_treatment_plans(self):
        """risk_owner list → only TPs for risks they own."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_tp_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._tp_ids(resp)
        self.assertIn(self.tp1.id, ids)
        self.assertNotIn(self.tp2.id, ids)

    def test_risk_owner_cannot_retrieve_others_treatment_plan(self):
        """risk_owner detail on TP for a risk they don't own → 404."""
        self.client.force_authenticate(self.owner1)
        resp = self.client.get(_tp_detail_url(self.tp2.pk))
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_analyst_sees_all_treatment_plans(self):
        """risk_analyst sees all treatment plans."""
        analyst = RiskAnalystFactory()
        self.client.force_authenticate(analyst)
        resp = self.client.get(_tp_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._tp_ids(resp)
        self.assertIn(self.tp1.id, ids)
        self.assertIn(self.tp2.id, ids)

    def test_auditor_sees_all_treatment_plans(self):
        """auditor sees all treatment plans (read-only)."""
        auditor = AuditorFactory()
        self.client.force_authenticate(auditor)
        resp = self.client.get(_tp_list_url())
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = self._tp_ids(resp)
        self.assertIn(self.tp1.id, ids)
        self.assertIn(self.tp2.id, ids)

    def test_auditor_cannot_create_treatment_plan(self):
        """auditor POST to treatment-plan list → 403."""
        auditor = AuditorFactory()
        self.client.force_authenticate(auditor)
        import datetime
        resp = self.client.post(
            _tp_list_url(),
            {
                'risk': self.risk1.pk,
                'action_item': 'Auditor plan',
                'deadline': str(datetime.date.today() + datetime.timedelta(days=10)),
                'status': 'Pending',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
