"""
Seed demo data — sample users, assets, and risk library.

Tier-2 in apps.py auto-seed: opt-in via SUHAIL_SEED_DEMO_DATA=true.
Idempotent: skips records that already exist.

Contents:
    - Sample users (6 demo accounts, password: Admin@1234)
    - Sample assets (5 IT assets)
    - Risk library (loaded from risk_library_seed_data.json)

Extracted from seed_data.py to separate demo content (this file, opt-in)
from foundational reference data (seed_foundational, always seeded).

Depends on seed_foundational running first (needs Department records).
"""
import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import Department, CRMSUser, Asset, RiskLibrary


SAMPLE_USERS = [
    {'username': 'risk_manager', 'email': 'riskmanager@crms.com', 'full_name': 'Risk Manager', 'role': 'grc_manager'},
    {'username': 'risk_analyst', 'email': 'riskanalyst@crms.com', 'full_name': 'Risk Analyst', 'role': 'risk_analyst'},
    {'username': 'risk_owner', 'email': 'riskowner@crms.com', 'full_name': 'Risk Owner', 'role': 'risk_owner'},
    {'username': 'governance_specialist', 'email': 'governance@crms.com', 'full_name': 'Governance Specialist', 'role': 'governance_specialist'},
    {'username': 'compliance_specialist', 'email': 'compliance@crms.com', 'full_name': 'Compliance Specialist', 'role': 'compliance_specialist'},
    {'username': 'auditor', 'email': 'auditor@crms.com', 'full_name': 'Internal Auditor', 'role': 'auditor'},
]

SAMPLE_ASSETS = [
    {'name': 'Web Application Server', 'description': 'Main web application hosting server',
     'environment': 'On-Premises', 'classification': 'Confidential',
     'confidentiality': 4, 'integrity': 4, 'availability': 5},
    {'name': 'Database Server', 'description': 'Primary database server with customer data',
     'environment': 'On-Premises', 'classification': 'Top Secret',
     'confidentiality': 5, 'integrity': 5, 'availability': 5},
    {'name': 'Cloud Storage', 'description': 'AWS S3 bucket for backup storage',
     'environment': 'Cloud', 'classification': 'Restricted',
     'confidentiality': 3, 'integrity': 3, 'availability': 4},
    {'name': 'Email System', 'description': 'Microsoft Exchange email server',
     'environment': 'Hybrid', 'classification': 'Restricted',
     'confidentiality': 3, 'integrity': 3, 'availability': 4},
    {'name': 'Network Infrastructure', 'description': 'Core network switches and routers',
     'environment': 'On-Premises', 'classification': 'Public',
     'confidentiality': 2, 'integrity': 3, 'availability': 5},
]

SAMPLE_USER_PASSWORD = 'Admin@1234'


class Command(BaseCommand):
    help = 'Seed demo data: sample users, assets, risk library (idempotent).'

    def handle(self, *args, **options):
        self.stdout.write('Seeding demo data...')
        with transaction.atomic():
            self._seed_sample_users()
            self._seed_sample_assets()
            self._seed_sample_risk_library()
        self.stdout.write(self.style.SUCCESS('[OK] Demo data seeded.'))

    def _seed_sample_users(self):
        dept = Department.objects.filter(code='IT-INFRA').first()
        created = 0
        for user_data in SAMPLE_USERS:
            if CRMSUser.objects.filter(username=user_data['username']).exists():
                continue
            data = dict(user_data)
            if dept:
                data['department'] = dept
            user = CRMSUser(**data)
            user.set_password(SAMPLE_USER_PASSWORD)
            user.save()
            created += 1
        self.stdout.write(f'  [OK] Sample users ({created} created, password: {SAMPLE_USER_PASSWORD})')

    def _seed_sample_assets(self):
        risk_owner = CRMSUser.objects.filter(role='RiskOwner').first()
        created = 0
        for asset_data in SAMPLE_ASSETS:
            data = dict(asset_data)
            if risk_owner:
                data['owner'] = risk_owner
            _, was_created = Asset.objects.get_or_create(
                name=data['name'],
                defaults=data,
            )
            if was_created:
                created += 1
        self.stdout.write(f'  [OK] Sample assets ({created} created)')

    def _seed_sample_risk_library(self):
        json_path = Path(__file__).resolve().parents[3] / 'risk_library_seed_data.json'
        if not json_path.exists():
            self.stdout.write(self.style.WARNING(
                f'  [SKIP] risk_library_seed_data.json not found at {json_path}'
            ))
            return

        data = json.loads(json_path.read_text(encoding='utf-8'))
        created = 0
        for i in data:
            _, was_created = RiskLibrary.objects.get_or_create(
                risk_taxonomy=i.get('risk_taxonomy'),
                tactical_risk=i.get('tactical_risk'),
                vulnerability=i.get('vulnerability'),
                risk_scenario=i.get('risk_scenario'),
                defaults={},
            )
            if was_created:
                created += 1
        self.stdout.write(
            f'  [OK] Risk library ({created} created, total: {RiskLibrary.objects.count()})'
        )
