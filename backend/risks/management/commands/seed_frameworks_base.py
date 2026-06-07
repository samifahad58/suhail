"""
Seed base reference data: Legislators + ComplianceFramework rows.

Idempotent. Safe to run on any environment — does NOT create demo data
or any per-framework control rows.

The international-framework seeders (seed_nist_csf_2, seed_sama_csf,
seed_iso_27001_2022) rely on the base ComplianceFramework rows that this
command creates.

Usage:
    python manage.py seed_frameworks_base
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import Legislator, ComplianceFramework


LEGISLATORS = [
    {
        'name': 'NCA',
        'full_name': 'National Cybersecurity Authority',
        'country': 'Saudi Arabia',
        'website': 'https://nca.gov.sa',
        'description': 'الهيئة الوطنية للأمن السيبراني — الجهة الوطنية المختصة بالأمن السيبراني في المملكة العربية السعودية.',
    },
    {
        'name': 'SAMA',
        'full_name': 'Saudi Arabian Monetary Authority',
        'country': 'Saudi Arabia',
        'website': 'https://www.sama.gov.sa',
        'description': 'البنك المركزي السعودي — يُنظّم القطاع المالي ويُصدر أطر الأمن السيبراني للمؤسسات المالية.',
    },
    {
        'name': 'ISO',
        'full_name': 'International Organization for Standardization',
        'country': 'International',
        'website': 'https://www.iso.org',
        'description': 'المنظمة الدولية للتوحيد القياسي — تُصدر معايير دولية تشمل إدارة أمن المعلومات (ISO/IEC 27001).',
    },
    {
        'name': 'NIST',
        'full_name': 'National Institute of Standards and Technology',
        'country': 'USA',
        'website': 'https://www.nist.gov',
        'description': 'المعهد الوطني للمعايير والتقنية الأمريكي — يُصدر أطر الأمن السيبراني المعتمدة دولياً (NIST CSF, SP 800-53).',
    },
]


FRAMEWORKS = [
    {
        'name': 'NCA Essential Cybersecurity Controls (ECC-2:2024)',
        'framework_type': 'NCA_ECC',
        'version': '2.0',
        'description': 'الضوابط الأساسية للأمن السيبراني الإصدار الثاني ECC-2:2024 الصادرة عن الهيئة الوطنية للأمن السيبراني — إلزامية لجميع الجهات الحكومية والبنية التحتية الحرجة في المملكة العربية السعودية. يتضمن الإصدار 4 محاور رئيسية و28 مجالاً فرعياً.',
        'issuer': 'الهيئة الوطنية للأمن السيبراني (NCA)',
        'official_url': 'https://nca.gov.sa/en/regulatory-documents/controls-list/ecc/',
        'is_active': True,
        'legislator_name': 'NCA',
    },
    {
        'name': 'SAMA Cybersecurity Framework (CSF) v1.0',
        'framework_type': 'SAMA_CSF',
        'version': '1.0',
        'description': 'Saudi Arabian Monetary Authority Cybersecurity Framework (May 2017). Mandatory for all SAMA-regulated financial institutions. 4 domains, 29 subdomains, 114 control considerations covering governance, risk management, operations and third-party security.',
        'issuer': 'Saudi Arabian Monetary Authority (SAMA)',
        'official_url': 'https://www.sama.gov.sa/en-US/RulesInstructions/CyberSecurity/Cyber%20Security%20Framework.pdf',
        'is_active': True,
        'legislator_name': 'SAMA',
    },
    {
        'name': 'ISO/IEC 27001:2022 — Information Security Management',
        'framework_type': 'ISO_27001',
        'version': '2022',
        'description': 'International standard for information security management systems (ISMS). Annex A contains 93 controls across 4 themes: Organizational (37), People (8), Physical (14), Technological (34).',
        'issuer': 'International Organization for Standardization (ISO)',
        'official_url': 'https://www.iso.org/standard/27001',
        'is_active': True,
        'legislator_name': 'ISO',
    },
    {
        'name': 'NIST Cybersecurity Framework (CSF) 2.0',
        'framework_type': 'NIST_800_53',
        'version': '2.0',
        'description': 'NIST CSF 2.0 (February 2024). Voluntary framework with 6 functions: Govern (GV), Identify (ID), Protect (PR), Detect (DE), Respond (RS), Recover (RC). The GV function is new in v2.0.',
        'issuer': 'National Institute of Standards and Technology (NIST)',
        'official_url': 'https://www.nist.gov/cyberframework',
        'is_active': True,
        'legislator_name': 'NIST',
    },
]


class Command(BaseCommand):
    help = 'Seed Legislators + ComplianceFramework reference rows.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding base framework reference data...')
        with transaction.atomic():
            self._seed_legislators()
            self._seed_frameworks()
        self.stdout.write(self.style.SUCCESS('[OK] Base framework data seeded.'))

    def _seed_legislators(self):
        result = {}
        for data in LEGISLATORS:
            leg, _ = Legislator.objects.get_or_create(
                name=data['name'], defaults=data,
            )
            result[data['name']] = leg
        self._legislators = result
        self.stdout.write(f'[OK] Legislators seeded ({len(result)} records)')

    def _seed_frameworks(self):
        created = linked = 0
        for f in FRAMEWORKS:
            leg_name = f.pop('legislator_name', None)
            leg = self._legislators.get(leg_name)
            fw, was_created = ComplianceFramework.objects.get_or_create(
                framework_type=f['framework_type'],
                defaults=f,
            )
            # Backfill legislator on existing rows
            if leg and fw.legislator_id != leg.id:
                fw.legislator = leg
                fw.save(update_fields=['legislator'])
                linked += 1
            if was_created:
                created += 1
        self.stdout.write(
            f'[OK] Compliance frameworks seeded (created: {created}, linked: {linked})'
        )
