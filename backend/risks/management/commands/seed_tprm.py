"""
Seed 8 diverse vendors for TPRM Phase 1 demos.
Idempotent — re-running updates existing vendors by name.
"""
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import Vendor, VendorContract, VendorAssessment, VendorAssessmentFinding, CRMSUser


VENDORS = [
    {
        'name': 'CloudHost MENA',
        'name_ar': 'كلاود هوست الشرق الأوسط',
        'legal_name': 'CloudHost Middle East LLC',
        'commercial_reg': '1010123456',
        'country': 'Saudi Arabia',
        'website': 'https://cloudhost-mena.example.sa',
        'vendor_type': 'hosting',
        'criticality': 'critical',
        'status': 'active',
        'inherent_risk_score': 22,
        'residual_risk_score': 12,
        'primary_contact_name': 'Khalid Al-Otaibi',
        'primary_contact_email': 'khalid@cloudhost-mena.example.sa',
        'onboarding_months_ago': 18,
        'services': [
            {'name': 'IaaS hosting — Riyadh region', 'data_classification': 'confidential', 'processes_pii': True},
            {'name': 'Managed backups', 'data_classification': 'restricted', 'processes_pii': True},
        ],
        'contracts': [
            {'contract_number': 'CH-2024-001', 'title': 'Master hosting agreement',
             'start_months_ago': 18, 'end_months_ahead': 18,
             'annual_value': 1_200_000, 'has_dpa': True, 'has_sla': True},
        ],
        'assessments': [
            {'assessment_type': 'annual', 'status': 'approved',
             'inherent_risk_score': 22, 'residual_risk_score': 12,
             'findings_summary': 'One critical gap in backup encryption key rotation.',
             'findings': [
                 {'title': 'Backup encryption key rotation policy missing',
                  'severity': 'critical', 'status': 'in_progress',
                  'recommendation': 'Implement quarterly KMS key rotation per ISO 27001 A.8.24.'},
             ]},
        ],
    },
    {
        'name': 'Suhail Analytics',
        'name_ar': 'سهيل للتحليلات',
        'legal_name': 'Suhail Analytics Co.',
        'commercial_reg': '1010234567',
        'country': 'Saudi Arabia',
        'website': 'https://suhail-analytics.example.sa',
        'vendor_type': 'technology',
        'criticality': 'high',
        'status': 'active',
        'inherent_risk_score': 18,
        'residual_risk_score': 9,
        'primary_contact_name': 'Nora Al-Qahtani',
        'primary_contact_email': 'nora@suhail-analytics.example.sa',
        'onboarding_months_ago': 10,
        'services': [
            {'name': 'BI dashboard SaaS', 'data_classification': 'confidential', 'processes_pii': False},
        ],
        'contracts': [
            {'contract_number': 'SA-2024-044', 'title': 'Annual SaaS subscription',
             'start_months_ago': 10, 'end_months_ahead': 2,
             'annual_value': 180_000, 'has_dpa': True, 'has_sla': False},
        ],
        'assessments': [
            {'assessment_type': 'initial', 'status': 'approved',
             'inherent_risk_score': 18, 'residual_risk_score': 9,
             'findings_summary': 'No SLA document on file; follow up before renewal.',
             'findings': [
                 {'title': 'Missing SLA addendum', 'severity': 'medium', 'status': 'open',
                  'recommendation': 'Attach a formal SLA with 99.5% uptime commitment.'},
             ]},
        ],
    },
    {
        'name': 'Arqam Legal Advisors',
        'name_ar': 'أرقام للاستشارات القانونية',
        'legal_name': 'Arqam Law Firm',
        'commercial_reg': '1010345678',
        'country': 'Saudi Arabia',
        'website': 'https://arqam-legal.example.sa',
        'vendor_type': 'legal',
        'criticality': 'medium',
        'status': 'active',
        'inherent_risk_score': 12,
        'residual_risk_score': 5,
        'primary_contact_name': 'Faisal Al-Harbi',
        'primary_contact_email': 'faisal@arqam-legal.example.sa',
        'onboarding_months_ago': 36,
        'services': [
            {'name': 'Corporate legal counsel', 'data_classification': 'confidential', 'processes_pii': True},
        ],
        'contracts': [
            {'contract_number': 'AR-2022-007', 'title': 'Retainer — corporate legal',
             'start_months_ago': 36, 'end_months_ahead': 0,
             'annual_value': 360_000, 'has_dpa': True, 'has_sla': False},
        ],
        'assessments': [],
    },
    {
        'name': 'Tahaluf Consulting',
        'name_ar': 'تحالف للاستشارات',
        'legal_name': 'Tahaluf Management Consulting',
        'commercial_reg': '1010456789',
        'country': 'UAE',
        'website': 'https://tahaluf.example.ae',
        'vendor_type': 'consulting',
        'criticality': 'low',
        'status': 'active',
        'inherent_risk_score': 8,
        'residual_risk_score': 4,
        'primary_contact_name': 'Reem Al-Marri',
        'primary_contact_email': 'reem@tahaluf.example.ae',
        'onboarding_months_ago': 6,
        'services': [
            {'name': 'Strategy consulting', 'data_classification': 'internal', 'processes_pii': False},
        ],
        'contracts': [],
        'assessments': [],
    },
    {
        'name': 'Riyad Capital Treasury',
        'name_ar': 'خزانة الرياض المالية',
        'legal_name': 'Riyad Capital Treasury Services',
        'commercial_reg': '1010567890',
        'country': 'Saudi Arabia',
        'website': 'https://riyad-capital.example.sa',
        'vendor_type': 'financial',
        'criticality': 'high',
        'status': 'active',
        'inherent_risk_score': 20,
        'residual_risk_score': 11,
        'primary_contact_name': 'Abdullah Al-Dosari',
        'primary_contact_email': 'abdullah@riyad-capital.example.sa',
        'onboarding_months_ago': 24,
        'services': [
            {'name': 'Treasury & FX services', 'data_classification': 'restricted', 'processes_pii': True},
        ],
        'contracts': [
            {'contract_number': 'RC-2023-019', 'title': 'Treasury services master agreement',
             'start_months_ago': 24, 'end_months_ahead': 24,
             'annual_value': 850_000, 'has_dpa': True, 'has_sla': True},
        ],
        'assessments': [
            {'assessment_type': 'annual', 'status': 'reviewed',
             'inherent_risk_score': 20, 'residual_risk_score': 11,
             'findings_summary': 'Monitoring arrangements robust; minor doc gaps.',
             'findings': []},
        ],
    },
    {
        'name': 'GlobalCloud AWS Partner',
        'name_ar': 'شريك AWS السحابي',
        'legal_name': 'GlobalCloud Partner Co.',
        'commercial_reg': '1010678901',
        'country': 'Ireland',
        'website': 'https://globalcloud.example.ie',
        'vendor_type': 'hosting',
        'criticality': 'critical',
        'status': 'active',
        'inherent_risk_score': 24,
        'residual_risk_score': 13,
        'primary_contact_name': 'Sarah Chen',
        'primary_contact_email': 'sarah@globalcloud.example.ie',
        'onboarding_months_ago': 30,
        'services': [
            {'name': 'Multi-region hosting', 'data_classification': 'restricted', 'processes_pii': True},
            {'name': 'Managed Kubernetes', 'data_classification': 'confidential', 'processes_pii': False},
        ],
        'contracts': [
            {'contract_number': 'GC-2022-003', 'title': 'Enterprise cloud agreement',
             'start_months_ago': 30, 'end_months_ahead': 6,
             'annual_value': 2_400_000, 'has_dpa': True, 'has_sla': True},
        ],
        'assessments': [
            {'assessment_type': 'annual', 'status': 'submitted',
             'inherent_risk_score': 24, 'residual_risk_score': 13,
             'findings_summary': 'Cross-region data residency questions outstanding.',
             'findings': [
                 {'title': 'Data residency for Saudi customers not documented',
                  'severity': 'high', 'status': 'open',
                  'recommendation': 'Obtain written confirmation that PII stays within the Riyadh region.'},
             ]},
        ],
    },
    {
        'name': 'Aman Hardware Supplies',
        'name_ar': 'أمان لتوريدات الأجهزة',
        'legal_name': 'Aman Hardware & Equipment',
        'commercial_reg': '1010789012',
        'country': 'Saudi Arabia',
        'website': 'https://aman-hw.example.sa',
        'vendor_type': 'hardware',
        'criticality': 'low',
        'status': 'active',
        'inherent_risk_score': 6,
        'residual_risk_score': 3,
        'primary_contact_name': 'Majed Al-Ghamdi',
        'primary_contact_email': 'majed@aman-hw.example.sa',
        'onboarding_months_ago': 14,
        'services': [
            {'name': 'Endpoint device procurement', 'data_classification': 'none', 'processes_pii': False},
        ],
        'contracts': [
            {'contract_number': 'AM-2024-011', 'title': 'Hardware supply framework',
             'start_months_ago': 14, 'end_months_ahead': 10,
             'annual_value': 450_000, 'has_dpa': False, 'has_sla': False},
        ],
        'assessments': [],
    },
    {
        'name': 'Mutamed Outsourcing',
        'name_ar': 'معتمد للخدمات المساندة',
        'legal_name': 'Mutamed BPO Services',
        'commercial_reg': '1010890123',
        'country': 'Jordan',
        'website': 'https://mutamed.example.jo',
        'vendor_type': 'outsourcing',
        'criticality': 'high',
        'status': 'suspended',
        'inherent_risk_score': 19,
        'residual_risk_score': 16,
        'primary_contact_name': 'Layla Haddad',
        'primary_contact_email': 'layla@mutamed.example.jo',
        'onboarding_months_ago': 20,
        'services': [
            {'name': 'Tier-1 customer support', 'data_classification': 'confidential', 'processes_pii': True},
        ],
        'contracts': [
            {'contract_number': 'MT-2023-022', 'title': 'BPO services master agreement',
             'start_months_ago': 20, 'end_months_ahead': 4,
             'annual_value': 720_000, 'has_dpa': True, 'has_sla': True},
        ],
        'assessments': [
            {'assessment_type': 'incident_driven', 'status': 'in_progress',
             'inherent_risk_score': 19, 'residual_risk_score': 16,
             'findings_summary': 'Phishing incident on agent workstation — account suspended pending review.',
             'findings': [
                 {'title': 'Credential exposure via phishing', 'severity': 'critical', 'status': 'in_progress',
                  'recommendation': 'Rotate agent credentials, enforce hardware MFA, mandatory retraining.'},
                 {'title': 'No MFA on remote support portal', 'severity': 'high', 'status': 'open',
                  'recommendation': 'Enable MFA for all remote agents within 30 days.'},
             ]},
        ],
    },
]


class Command(BaseCommand):
    help = 'Seed 8 diverse vendors with contracts, assessments, and findings'

    def handle(self, *args, **options):
        self.stdout.write('Starting TPRM seeding...')

        owner = (
            CRMSUser.objects.filter(is_superuser=True).first()
            or CRMSUser.objects.filter(role='admin').first()
        )

        today = date.today()

        def months_ago(n):
            return today - timedelta(days=n * 30)

        def months_ahead(n):
            return today + timedelta(days=n * 30)

        with transaction.atomic():
            created = updated = 0
            for vdata in VENDORS:
                contracts = vdata.pop('contracts', [])
                assessments = vdata.pop('assessments', [])
                onboarding = months_ago(vdata.pop('onboarding_months_ago', 0))
                vdata['onboarding_date'] = onboarding
                vdata['next_review_date'] = onboarding + timedelta(days=365)
                vdata['owner'] = owner
                vdata['created_by'] = owner

                vendor, was_created = Vendor.objects.update_or_create(
                    name=vdata['name'], defaults=vdata
                )
                if was_created:
                    created += 1
                else:
                    updated += 1
                    vendor.contracts.all().delete()
                    vendor.assessments.all().delete()

                for cdata in contracts:
                    VendorContract.objects.create(
                        vendor=vendor,
                        contract_number=cdata['contract_number'],
                        title=cdata.get('title', ''),
                        start_date=months_ago(cdata['start_months_ago']),
                        end_date=months_ahead(cdata['end_months_ahead']) if cdata.get('end_months_ahead') else None,
                        annual_value=cdata.get('annual_value'),
                        currency='SAR',
                        renewal_type='manual',
                        has_dpa=cdata.get('has_dpa', False),
                        has_sla=cdata.get('has_sla', False),
                    )

                for adata in assessments:
                    findings = adata.pop('findings', [])
                    assessment = VendorAssessment.objects.create(
                        vendor=vendor,
                        assessed_by=owner,
                        next_review_date=today + timedelta(days=365),
                        **adata,
                    )
                    for fdata in findings:
                        VendorAssessmentFinding.objects.create(
                            assessment=assessment,
                            title=fdata['title'],
                            severity=fdata['severity'],
                            status=fdata['status'],
                            recommendation=fdata.get('recommendation', ''),
                        )

        self.stdout.write(self.style.SUCCESS(
            f'[OK] TPRM seeding complete — created={created}, updated={updated}, total={len(VENDORS)}'
        ))
