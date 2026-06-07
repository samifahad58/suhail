"""
Seed foundational reference data — required for the app to function.

Tier-1 in apps.py auto-seed: runs on every Railway deploy.
Idempotent: uses get_or_create — re-runs are safe.

Contents:
    - LikelihoodCriteria (5 levels)  — drives the 5×5 risk matrix
    - ImpactCriteria     (5 levels)  — drives the 5×5 risk matrix
    - Department         (6 units)   — required for user/asset assignments

Extracted from seed_data.py to separate foundational reference data
(this file, always seeded) from demo data (seed_demo_data, opt-in).
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import LikelihoodCriteria, ImpactCriteria, Department


LIKELIHOOD_CRITERIA = [
    (1, 'Very Rare', 'Less than 10% - Once every 3 years'),
    (2, 'Rare', '11% to 30% - Once every year'),
    (3, 'Unlikely', '31% to 65% - Once every 6 months'),
    (4, 'Likely', '66% to 89% - Once every 3 months'),
    (5, 'Almost Certain', 'Over 90% - Once per month'),
]

IMPACT_CRITERIA = [
    (1, 'Very Low', 'Insignificant financial loss (<1M SAR)'),
    (2, 'Low', 'Low financial loss (1M - 10M SAR)'),
    (3, 'Moderate', 'Huge financial loss (10M - 30M SAR)'),
    (4, 'High', 'Significant financial loss (30M - 100M SAR)'),
    (5, 'Catastrophic', 'Critical financial loss (>100M SAR)'),
]

DEPARTMENTS = [
    ('Information Security', 'ISEC'),
    ('IT Infrastructure', 'IT-INFRA'),
    ('Human Resources', 'HR'),
    ('Finance', 'FIN'),
    ('Operations', 'OPS'),
    ('Compliance', 'COMP'),
]


class Command(BaseCommand):
    help = 'Seed foundational reference data: criteria + departments (idempotent).'

    def handle(self, *args, **options):
        self.stdout.write('Seeding foundational data...')
        with transaction.atomic():
            self._seed_likelihood_criteria()
            self._seed_impact_criteria()
            self._seed_departments()
        self.stdout.write(self.style.SUCCESS('[OK] Foundational data seeded.'))

    def _seed_likelihood_criteria(self):
        for value, name, description in LIKELIHOOD_CRITERIA:
            LikelihoodCriteria.objects.get_or_create(
                value=value,
                defaults={'name': name, 'description': description},
            )
        self.stdout.write(f'  [OK] Likelihood criteria ({len(LIKELIHOOD_CRITERIA)} levels)')

    def _seed_impact_criteria(self):
        for value, name, description in IMPACT_CRITERIA:
            ImpactCriteria.objects.get_or_create(
                value=value,
                defaults={'name': name, 'description': description},
            )
        self.stdout.write(f'  [OK] Impact criteria ({len(IMPACT_CRITERIA)} levels)')

    def _seed_departments(self):
        for name, code in DEPARTMENTS:
            Department.objects.get_or_create(
                code=code,
                defaults={'name': name, 'manager_name': f'{name} Manager'},
            )
        self.stdout.write(f'  [OK] Departments ({len(DEPARTMENTS)} units)')
