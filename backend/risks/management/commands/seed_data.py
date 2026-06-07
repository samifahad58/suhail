"""
Django management command to seed initial data for CRMS system.
Translated from SQL INSERT statements.

⚠️  DEPRECATED — kept for backward compatibility with external scripts / CI.

This command mixes foundational reference data (criteria, departments) with
demo data (sample users, assets, risk library). The auto-seed in apps.py now
uses the split commands:

    python manage.py seed_foundational   # Tier-1: reference data only (always)
    python manage.py seed_demo_data      # Tier-2: demo data only (opt-in)

Use the split commands for new code. This file remains callable so existing
references to `seed_data` keep working unchanged.
"""

import json
from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from risks.models import Department, LikelihoodCriteria, ImpactCriteria, CRMSUser, Asset, RiskLibrary


class Command(BaseCommand):
    help = 'Seed initial data for CRMS system'

    def handle(self, *args, **options):
        self.stdout.write('Starting CRMS data seeding...')
        
        try:
            with transaction.atomic():
                self.seed_likelihood_criteria()
                self.seed_impact_criteria()
                self.seed_departments()
                self.seed_sample_users()
                self.seed_sample_assets()
                self.seed_sample_risk_library()
                
            self.stdout.write(self.style.SUCCESS('✅ CRMS data seeding completed successfully!'))
            
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'❌ Error during seeding: {str(e)}'))
            raise

    def seed_likelihood_criteria(self):
        """Seed likelihood criteria from SQL"""
        likelihood_data = [
            (1, 'Very Rare', 'Less than 10% - Once every 3 years'),
            (2, 'Rare', '11% to 30% - Once every year'),
            (3, 'Unlikely', '31% to 65% - Once every 6 months'),
            (4, 'Likely', '66% to 89% - Once every 3 months'),
            (5, 'Almost Certain', 'Over 90% - Once per month'),
        ]
        
        for value, name, description in likelihood_data:
            LikelihoodCriteria.objects.get_or_create(
                value=value,
                defaults={
                    'name': name,
                    'description': description
                }
            )
        
        self.stdout.write('✅ Likelihood criteria seeded')

    def seed_impact_criteria(self):
        """Seed impact criteria from SQL"""
        impact_data = [
            (1, 'Very Low', 'Insignificant financial loss (<1M SAR)'),
            (2, 'Low', 'Low financial loss (1M - 10M SAR)'),
            (3, 'Moderate', 'Huge financial loss (10M - 30M SAR)'),
            (4, 'High', 'Significant financial loss (30M - 100M SAR)'),
            (5, 'Catastrophic', 'Critical financial loss (>100M SAR)'),
        ]
        
        for value, name, description in impact_data:
            ImpactCriteria.objects.get_or_create(
                value=value,
                defaults={
                    'name': name,
                    'description': description
                }
            )
        
        self.stdout.write('✅ Impact criteria seeded')

    def seed_departments(self):
        """Seed departments from SQL"""
        departments = [
            ('Information Security', 'ISEC'),
            ('IT Infrastructure', 'IT-INFRA'),
            ('Human Resources', 'HR'),
            ('Finance', 'FIN'),
            ('Operations', 'OPS'),
            ('Compliance', 'COMP'),
        ]
        
        for name, code in departments:
            Department.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'manager_name': f'{name} Manager'
                }
            )
        
        self.stdout.write('✅ Departments seeded')

    def seed_sample_users(self):
        """Create sample demo users (skip admin — handled by ensure_admin)."""
        users = [
            {
                'username': 'risk_manager',
                'email': 'riskmanager@crms.com',
                'full_name': 'Risk Manager',
                'role': 'grc_manager',
            },
            {
                'username': 'risk_analyst',
                'email': 'riskanalyst@crms.com',
                'full_name': 'Risk Analyst',
                'role': 'risk_analyst',
            },
            {
                'username': 'risk_owner',
                'email': 'riskowner@crms.com',
                'full_name': 'Risk Owner',
                'role': 'risk_owner',
            },
            {
                'username': 'governance_specialist',
                'email': 'governance@crms.com',
                'full_name': 'Governance Specialist',
                'role': 'governance_specialist',
            },
            {
                'username': 'compliance_specialist',
                'email': 'compliance@crms.com',
                'full_name': 'Compliance Specialist',
                'role': 'compliance_specialist',
            },
            {
                'username': 'auditor',
                'email': 'auditor@crms.com',
                'full_name': 'Internal Auditor',
                'role': 'auditor',
            },
        ]

        dept = Department.objects.filter(code='IT-INFRA').first()

        for user_data in users:
            username = user_data['username']
            # Skip if username already exists to avoid IntegrityError
            if CRMSUser.objects.filter(username=username).exists():
                continue
            if dept:
                user_data['department'] = dept
            user = CRMSUser(**user_data)
            user.set_password('Admin@1234')
            user.save()

        self.stdout.write('✅ Sample users seeded (password: Admin@1234)')

    def seed_sample_assets(self):
        """Create sample assets for testing"""
        assets = [
            {
                'name': 'Web Application Server',
                'description': 'Main web application hosting server',
                'environment': 'On-Premises',
                'classification': 'Confidential',
                'confidentiality': 4,
                'integrity': 4,
                'availability': 5,
            },
            {
                'name': 'Database Server',
                'description': 'Primary database server with customer data',
                'environment': 'On-Premises',
                'classification': 'Top Secret',
                'confidentiality': 5,
                'integrity': 5,
                'availability': 5,
            },
            {
                'name': 'Cloud Storage',
                'description': 'AWS S3 bucket for backup storage',
                'environment': 'Cloud',
                'classification': 'Restricted',
                'confidentiality': 3,
                'integrity': 3,
                'availability': 4,
            },
            {
                'name': 'Email System',
                'description': 'Microsoft Exchange email server',
                'environment': 'Hybrid',
                'classification': 'Restricted',
                'confidentiality': 3,
                'integrity': 3,
                'availability': 4,
            },
            {
                'name': 'Network Infrastructure',
                'description': 'Core network switches and routers',
                'environment': 'On-Premises',
                'classification': 'Public',
                'confidentiality': 2,
                'integrity': 3,
                'availability': 5,
            },
        ]
        
        # Get risk owner user
        risk_owner = CRMSUser.objects.filter(role='RiskOwner').first()
        
        for asset_data in assets:
            if risk_owner:
                asset_data['owner'] = risk_owner
            
            Asset.objects.get_or_create(
                name=asset_data['name'],
                defaults=asset_data
            )
        
        self.stdout.write('✅ Sample assets seeded')

    def seed_sample_risk_library(self):
        """Seed Risk Library from JSON (matches current model fields)."""
        json_path = Path(__file__).resolve().parents[3] / "risk_library_seed_data.json"
        if not json_path.exists():
            raise FileNotFoundError(f"risk_library_seed_data.json not found at: {json_path}")

        data = json.loads(json_path.read_text(encoding="utf-8"))

        created = 0
        for i in data:
            _, was_created = RiskLibrary.objects.get_or_create(
                risk_taxonomy=i.get("risk_taxonomy"),
                tactical_risk=i.get("tactical_risk"),
                vulnerability=i.get("vulnerability"),
                risk_scenario=i.get("risk_scenario"),
                defaults={}
            )
            if was_created:
                created += 1

        self.stdout.write(
            f"✅ Risk library seeded (created: {created}, total: {RiskLibrary.objects.count()})"
        )

