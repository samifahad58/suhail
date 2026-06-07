"""
Auto-seed safety tests.

Guards the behavioural claim of seed_frameworks_base that it seeds only
Legislator + ComplianceFramework reference rows and never pulls in demo
data.
"""
import pytest
from unittest.mock import MagicMock, patch
from django.core.management import call_command

from risks.models import (
    CRMSUser,
    Asset,
    RiskRegister,
    TreatmentPlan,
    RiskSnapshot,
    PolicyDocument,
)


@pytest.mark.django_db
class TestSeedFrameworksBaseSafety:

    def test_seed_frameworks_base_does_not_create_demo_records(self):
        call_command('seed_frameworks_base')

        assert CRMSUser.objects.count() == 0, (
            'seed_frameworks_base created CRMSUser records — it should only '
            'seed Legislators and ComplianceFramework rows.'
        )
        assert Asset.objects.count() == 0, (
            'seed_frameworks_base created Asset records.'
        )
        assert RiskRegister.objects.count() == 0, (
            'seed_frameworks_base created RiskRegister records.'
        )
        assert TreatmentPlan.objects.count() == 0, (
            'seed_frameworks_base created TreatmentPlan records.'
        )
        assert RiskSnapshot.objects.count() == 0, (
            'seed_frameworks_base created RiskSnapshot records.'
        )
        assert PolicyDocument.objects.count() == 0, (
            'seed_frameworks_base created PolicyDocument records.'
        )

    def test_seed_frameworks_base_does_not_invoke_demo_methods(self):
        from risks.management.commands.seed_full_demo import Command as FullDemoCommand

        demo_methods = [
            'seed_company_users',
            'seed_additional_assets',
            'seed_additional_risks',
            'seed_treatment_plans',
            'seed_risk_snapshots',
            'seed_policy_documents',
        ]
        mocks = {name: MagicMock() for name in demo_methods}

        with patch.multiple(FullDemoCommand, **mocks):
            call_command('seed_frameworks_base')

        for name, mock in mocks.items():
            assert not mock.called, (
                f'seed_frameworks_base unexpectedly invoked '
                f'FullDemoCommand.{name} — this would be a regression. '
                f'See backend/risks/apps.py TIER_1_SEEDS.'
            )
