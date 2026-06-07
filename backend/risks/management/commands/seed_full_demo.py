"""
Full demo data seeder for CRMS
Populates: extra RiskRegister entries, TreatmentPlans, RiskSnapshots,
PolicyDocuments, ComplianceFrameworks.

Per-framework controls land in ComplianceControl via the dedicated seeders
(seed_ecc_2024, seed_iso_27001_2022, seed_nist_csf_2, seed_sama_csf, and
the 7 NCA-modern seeders) wired into TIER_1_SEEDS in apps.py.
"""
import json
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from risks.models import (
    RiskRegister, RiskLibrary, LikelihoodCriteria, ImpactCriteria,
    CRMSUser, Asset, Department, TreatmentPlan, RiskSnapshot,
    Legislator, ComplianceFramework, PolicyDocument,
)


class Command(BaseCommand):
    help = 'Seed full demo data for all CRMS pages'

    def handle(self, *args, **options):
        self.stdout.write('Starting full demo data seeding...')
        try:
            with transaction.atomic():
                self.seed_company_users()
                self.seed_additional_assets()
                self.seed_additional_risks()
                self.seed_treatment_plans()
                self.seed_risk_snapshots()
                self.seed_compliance_frameworks()
                self.seed_policy_documents()
            self.stdout.write(self.style.SUCCESS('[OK] Full demo data seeding completed!'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'[ERROR] Error: {str(e)}'))
            raise

    # ─── Helpers ────────────────────────────────────────────────────────────────

    def _lh(self, v):
        return LikelihoodCriteria.objects.get(value=v)

    def _im(self, v):
        return ImpactCriteria.objects.get(value=v)

    def _user(self, username):
        return CRMSUser.objects.filter(username=username).first()

    def _asset(self, name):
        return Asset.objects.filter(name=name).first()

    def _dept(self, code):
        return Department.objects.filter(code=code).first()

    # ─── Company Users ─────────────────────────────────────────────────────────

    def seed_company_users(self):
        dept_isec = self._dept('ISEC')
        dept_it   = self._dept('IT-INFRA')
        dept_ops  = self._dept('OPS')
        dept_comp = self._dept('COMP')

        company_users = [
            {
                'username': 'sami',
                'email': 'sami@crms.sa',
                'full_name': 'سامي فهد',
                'role': 'grc_manager',
                'department': dept_isec,
            },
            {
                'username': 'fahad',
                'email': 'fahad@crms.sa',
                'full_name': 'فهد العتيبي',
                'role': 'risk_analyst',
                'department': dept_it,
            },
            {
                'username': 'abdullah',
                'email': 'abdullah@crms.sa',
                'full_name': 'عبدالله السالم',
                'role': 'risk_owner',
                'department': dept_ops,
            },
            {
                'username': 'salman',
                'email': 'salman@crms.sa',
                'full_name': 'سلمان حمود',
                'role': 'auditor',
                'department': dept_comp,
            },
        ]

        created = 0
        for u in company_users:
            username = u['username']
            if CRMSUser.objects.filter(username=username).exists():
                continue
            user = CRMSUser(**u)
            user.set_password('Crms@2026')
            user.save()
            created += 1

        self.stdout.write(f'[OK] Company users seeded (created: {created})')

    # ─── Additional Assets (5) ────────────────────────────────────────────────

    def seed_additional_assets(self):
        assets = [
            {'name': 'Firewall Cluster',        'description': 'Next-gen firewall protecting perimeter',   'environment': 'On-Premises', 'classification': 'Confidential', 'confidentiality': 4, 'integrity': 5, 'availability': 5},
            {'name': 'Active Directory Server',  'description': 'Central identity and access management',   'environment': 'On-Premises', 'classification': 'Top Secret',   'confidentiality': 5, 'integrity': 5, 'availability': 5},
            {'name': 'ERP System',               'description': 'Enterprise resource planning (SAP)',       'environment': 'Hybrid',      'classification': 'Confidential', 'confidentiality': 4, 'integrity': 5, 'availability': 4},
            {'name': 'HR Management System',     'description': 'Employee data and payroll system',         'environment': 'Cloud',       'classification': 'Confidential', 'confidentiality': 5, 'integrity': 4, 'availability': 3},
            {'name': 'SIEM Platform',            'description': 'Security information and event management','environment': 'On-Premises', 'classification': 'Restricted',   'confidentiality': 3, 'integrity': 4, 'availability': 5},
        ]
        owner = self._user('abdullah') or self._user('risk_owner')
        created = 0
        for a in assets:
            if owner:
                a['owner'] = owner
            _, was_created = Asset.objects.get_or_create(name=a['name'], defaults=a)
            if was_created:
                created += 1
        self.stdout.write(f'[OK] Additional assets seeded (created: {created})')

    # ─── Additional RiskRegister entries (10) ─────────────────────────────────

    def seed_additional_risks(self):
        # Prefer named company users, fallback to generic demo users
        risk_owner    = self._user('abdullah')  or self._user('risk_owner')
        risk_analyst  = self._user('fahad')     or self._user('risk_analyst')
        risk_manager  = self._user('sami')      or self._user('risk_manager')
        auditor       = self._user('salman')    or self._user('auditor')

        risks = [
            {
                'risk_unique_id': 'CRMS-2026-011',
                'risk_title': 'Cloud Misconfiguration Exposing Sensitive Data',
                'risk_taxonomy': 'Infrastructure Related Risk',
                'tactical_risk': 'Technology Deficiency Risk',
                'description': 'Misconfigured cloud storage buckets or services exposing sensitive organizational data to the internet.',
                'associated_threats': 'Unauthorized data access, Data exfiltration, Reputational damage',
                'associated_vulnerability': 'Lack of cloud security posture management, No automated configuration checks',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(4),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Manual cloud configuration reviews quarterly',
                'control_effectiveness': 45.0,
                'action_plan': 'Deploy CSPM tool, enforce IaC security policies, automated scanning in CI/CD pipeline',
                'implementation_status': 'In Progress',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 1, 1), 'due_date': date(2026, 6, 30),
                'assets': ['Cloud Storage', 'SIEM Platform'],
            },
            {
                'risk_unique_id': 'CRMS-2026-012',
                'risk_title': 'Multi-Factor Authentication Not Enforced',
                'risk_taxonomy': 'Human Factor Risk',
                'tactical_risk': 'Insider Threat',
                'description': 'Critical systems accessible with single-factor authentication, increasing account takeover risk.',
                'associated_threats': 'Account compromise, Credential stuffing, Brute force attacks',
                'associated_vulnerability': 'Legacy systems without MFA support, No enforcement policy',
                'inherent_impact': self._im(4), 'inherent_likelihood': self._lh(4),
                'residual_impact': self._im(2), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'MFA enabled on email only; VPN and admin consoles still use passwords',
                'control_effectiveness': 30.0,
                'action_plan': 'Enforce MFA on all critical systems within 90 days, migrate legacy apps',
                'implementation_status': 'Planned',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 2, 1), 'due_date': date(2026, 4, 30),
                'assets': ['Active Directory Server', 'Web Application Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-013',
                'risk_title': 'Unpatched Operating System Vulnerabilities',
                'risk_taxonomy': 'Infrastructure Related Risk',
                'tactical_risk': 'Vulnerability & Patch Management Risk',
                'description': 'Critical OS patches not applied within defined SLA, leaving systems exposed to known exploits.',
                'associated_threats': 'Remote code execution, Privilege escalation, Lateral movement',
                'associated_vulnerability': 'No automated patch management, Extended maintenance windows',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(3),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Monthly manual patching cycle with documented exceptions',
                'control_effectiveness': 60.0,
                'action_plan': 'Deploy automated patch management, enforce 14-day critical patch SLA',
                'implementation_status': 'In Progress',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2025, 11, 1), 'due_date': date(2026, 3, 31),
                'assets': ['Web Application Server', 'Database Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-014',
                'risk_title': 'Inadequate Data Loss Prevention Controls',
                'risk_taxonomy': 'Data Security Risk',
                'tactical_risk': 'Data Leakage Risk',
                'description': 'Sensitive data can be exfiltrated via email, USB, or cloud uploads without detection or prevention.',
                'associated_threats': 'Data leakage, IP theft, Regulatory violation',
                'associated_vulnerability': 'No DLP solution, Unrestricted USB access, Unmonitored cloud uploads',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(3),
                'residual_impact': self._im(4), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Email filtering in place; no endpoint DLP',
                'control_effectiveness': 25.0,
                'action_plan': 'Implement endpoint DLP, classify sensitive data, restrict USB on managed devices',
                'implementation_status': 'Planned',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 3, 1), 'due_date': date(2026, 9, 30),
                'assets': ['Database Server', 'HR Management System'],
            },
            {
                'risk_unique_id': 'CRMS-2026-015',
                'risk_title': 'Physical Access Control Breach at Data Center',
                'risk_taxonomy': 'Infrastructure Related Risk',
                'tactical_risk': 'Cybersecurity Business Continuity Risk',
                'description': 'Unauthorized physical access to server rooms could result in hardware theft or tampering.',
                'associated_threats': 'Hardware theft, Sabotage, Unauthorized data access',
                'associated_vulnerability': 'Shared access badges, No biometric controls, Incomplete CCTV coverage',
                'inherent_impact': self._im(4), 'inherent_likelihood': self._lh(2),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(1),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Key card access with quarterly review of access list',
                'control_effectiveness': 70.0,
                'action_plan': 'Upgrade to biometric access, increase CCTV coverage, implement mantraps',
                'implementation_status': 'Completed',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2025, 9, 1), 'due_date': date(2025, 12, 31),
                'assets': ['Web Application Server', 'Database Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-016',
                'risk_title': 'Backup and Recovery Process Failure',
                'risk_taxonomy': 'Infrastructure Related Risk',
                'tactical_risk': 'Cybersecurity Business Continuity Risk',
                'description': 'Backup systems not tested regularly, risking inability to recover from data loss events.',
                'associated_threats': 'Data loss, Extended downtime, Business disruption',
                'associated_vulnerability': 'Untested backups, Single backup location, No documented RTO/RPO',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(3),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Daily automated backups to on-premises storage',
                'control_effectiveness': 55.0,
                'action_plan': 'Implement 3-2-1 backup strategy, conduct monthly restore tests, document RTO/RPO',
                'implementation_status': 'In Progress',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_manager,
                'start_date': date(2025, 12, 1), 'due_date': date(2026, 3, 31),
                'assets': ['ERP System', 'Database Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-017',
                'risk_title': 'API Security Vulnerabilities in Public Endpoints',
                'risk_taxonomy': 'Business Applications Related Risk',
                'tactical_risk': 'Vulnerability Assessment',
                'description': 'Public APIs lack proper authentication, rate limiting, and input validation controls.',
                'associated_threats': 'API abuse, Data scraping, Unauthorized access',
                'associated_vulnerability': 'Missing API gateway, No rate limiting, Verbose error messages',
                'inherent_impact': self._im(4), 'inherent_likelihood': self._lh(4),
                'residual_impact': self._im(2), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Basic API key authentication',
                'control_effectiveness': 35.0,
                'action_plan': 'Deploy API gateway with WAF, implement OAuth 2.0, add rate limiting and logging',
                'implementation_status': 'In Progress',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 1, 15), 'due_date': date(2026, 5, 31),
                'assets': ['Firewall Cluster', 'Web Application Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-018',
                'risk_title': 'Vishing and Social Engineering Attacks on Staff',
                'risk_taxonomy': 'Human Factor Risk',
                'tactical_risk': 'Social Engineering',
                'description': 'Employees susceptible to voice phishing and social engineering resulting in credential disclosure.',
                'associated_threats': 'Credential theft, Unauthorized wire transfers, Data breach',
                'associated_vulnerability': 'Insufficient security awareness training, No call verification procedures',
                'inherent_impact': self._im(4), 'inherent_likelihood': self._lh(4),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Annual security awareness training',
                'control_effectiveness': 40.0,
                'action_plan': 'Monthly phishing simulations, implement callback verification, quarterly awareness campaigns',
                'implementation_status': 'In Progress',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 1, 1), 'due_date': date(2026, 12, 31),
                'assets': ['Email System'],
            },
            {
                'risk_unique_id': 'CRMS-2026-019',
                'risk_title': 'Cryptographic Key Management Failures',
                'risk_taxonomy': 'Data Security Risk',
                'tactical_risk': 'Unauthorized Access',
                'description': 'Encryption keys stored insecurely or with inadequate rotation policies, risking decryption of sensitive data.',
                'associated_threats': 'Data decryption, Unauthorized access, Long-term compromise',
                'associated_vulnerability': 'Keys stored in code repos, No HSM, Infrequent key rotation',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(2),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(1),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Keys stored in environment variables with access controls',
                'control_effectiveness': 50.0,
                'action_plan': 'Deploy HSM, implement automated key rotation every 90 days, audit key usage',
                'implementation_status': 'Planned',
                'owner_primary': risk_owner, 'assessed_by_primary': risk_analyst,
                'start_date': date(2026, 4, 1), 'due_date': date(2026, 9, 30),
                'assets': ['Database Server', 'Web Application Server'],
            },
            {
                'risk_unique_id': 'CRMS-2026-020',
                'risk_title': 'Non-Compliance with NCA ECC Regulations',
                'risk_taxonomy': 'Third-Party Cybersecurity Risk',
                'tactical_risk': 'Reputation and Brand Risk',
                'description': 'Failure to meet NCA ECC mandatory controls resulting in regulatory penalties and reputational damage.',
                'associated_threats': 'Regulatory fines, License suspension, Reputational damage',
                'associated_vulnerability': 'Gap in ECC compliance assessment, Missing mandatory controls',
                'inherent_impact': self._im(5), 'inherent_likelihood': self._lh(3),
                'residual_impact': self._im(3), 'residual_likelihood': self._lh(2),
                'treatment_strategy': 'Mitigate',
                'current_control_description': 'Annual compliance self-assessment',
                'control_effectiveness': 55.0,
                'action_plan': 'Conduct formal ECC gap assessment, remediate critical gaps, engage external auditor',
                'implementation_status': 'In Progress',
                'owner_primary': risk_manager, 'assessed_by_primary': auditor,
                'start_date': date(2025, 10, 1), 'due_date': date(2026, 6, 30),
                'assets': ['Web Application Server', 'Database Server'],
            },
        ]

        created = 0
        for r in risks:
            asset_names = r.pop('assets', [])
            if RiskRegister.objects.filter(risk_unique_id=r['risk_unique_id']).exists():
                continue
            r['risk_id'] = r['risk_unique_id']
            risk_obj = RiskRegister.objects.create(**r)
            for aname in asset_names:
                a = self._asset(aname)
                if a:
                    risk_obj.assets.add(a)
            created += 1

        self.stdout.write(f'[OK] Additional risks seeded (created: {created})')

    # ─── Treatment Plans ─────────────────────────────────────────────────────────

    def seed_treatment_plans(self):
        risk_owner   = self._user('abdullah')  or self._user('risk_owner')
        risk_analyst = self._user('fahad')     or self._user('risk_analyst')
        risk_manager = self._user('sami')      or self._user('risk_manager')
        auditor      = self._user('salman')    or self._user('auditor')

        plans_map = {
            'CRMS-2026-011': [
                ('Deploy Cloud Security Posture Management (CSPM) tool',      risk_analyst,  date(2026, 3, 31), 'In Progress'),
                ('Enforce infrastructure-as-code security scanning in CI/CD',  risk_owner,    date(2026, 4, 30), 'Pending'),
                ('Conduct cloud configuration audit across all subscriptions', risk_manager,  date(2026, 2, 28), 'Completed'),
            ],
            'CRMS-2026-012': [
                ('Enable MFA on all admin consoles and VPN',                   risk_analyst,  date(2026, 3, 15), 'In Progress'),
                ('Migrate legacy applications to SAML/OIDC for MFA support',  risk_owner,    date(2026, 4, 30), 'Pending'),
            ],
            'CRMS-2026-013': [
                ('Deploy automated patch management platform',                  risk_analyst,  date(2026, 2, 28), 'Completed'),
                ('Define and enforce 14-day critical patch SLA policy',         risk_manager,  date(2026, 1, 31), 'Completed'),
                ('Create exception handling process for non-patchable systems', risk_owner,    date(2026, 3, 31), 'In Progress'),
            ],
            'CRMS-2026-014': [
                ('Implement endpoint DLP solution across all managed devices',  risk_analyst,  date(2026, 6, 30), 'Pending'),
                ('Complete data classification and labeling project',           risk_owner,    date(2026, 5, 31), 'Pending'),
                ('Block unauthorized USB usage on all endpoints',               risk_analyst,  date(2026, 4, 30), 'Pending'),
            ],
            'CRMS-2026-016': [
                ('Implement 3-2-1 backup strategy (3 copies, 2 media, 1 offsite)', risk_owner, date(2026, 3, 31), 'In Progress'),
                ('Conduct monthly backup restore tests and document results',    risk_analyst,  date(2026, 2, 28), 'Completed'),
            ],
            'CRMS-2026-017': [
                ('Deploy API gateway with WAF capabilities',                    risk_analyst,  date(2026, 4, 30), 'In Progress'),
                ('Implement OAuth 2.0 and API rate limiting',                   risk_owner,    date(2026, 5, 31), 'Pending'),
            ],
            'CRMS-2026-020': [
                ('Conduct formal NCA ECC gap assessment',                       auditor,       date(2026, 3, 31), 'Completed'),
                ('Remediate all critical ECC compliance gaps',                  risk_manager,  date(2026, 6, 30), 'In Progress'),
                ('Schedule external ECC compliance audit',                      risk_manager,  date(2026, 9, 30), 'Pending'),
            ],
        }

        created = 0
        for uid, plans in plans_map.items():
            risk = RiskRegister.objects.filter(risk_unique_id=uid).first()
            if not risk:
                continue
            for action, assigned, deadline, status in plans:
                _, was_created = TreatmentPlan.objects.get_or_create(
                    risk=risk,
                    action_item=action,
                    defaults={'assigned_to': assigned, 'deadline': deadline, 'status': status}
                )
                if was_created:
                    created += 1

        self.stdout.write(f'[OK] Treatment plans seeded (created: {created})')

    # ─── Risk Snapshots ──────────────────────────────────────────────────────────

    def seed_risk_snapshots(self):
        risk_manager = self._user('sami')   or self._user('risk_manager')
        auditor      = self._user('salman') or self._user('auditor')

        snapshots = [
            {
                'period_name':   'Q3-2025',
                'version_label': 'الربع الثالث 2025',
                'snapshot_date': date(2025, 9, 30),
                'purpose':       'quarterly_review',
                'created_by':    risk_manager,
                'total_risks':   10,
                'critical_risks': 4,
                'snapshot_data': {
                    'total': 10,
                    'by_level': {'Low': 2, 'Medium': 3, 'High': 3, 'Critical': 2},
                    'avg_inherent': 15.6,
                    'avg_residual': 11.2,
                    'library_count': 64,
                    'risks': [
                        {'risk_unique_id': 'CRMS-2026-011', 'risk_title': 'Cloud Misconfiguration',           'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 20, 'residual_score': 14, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-012', 'risk_title': 'MFA Not Enforced',                 'risk_taxonomy': 'Human Factor Risk',           'inherent_score': 16, 'residual_score': 12, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-013', 'risk_title': 'Unpatched OS Vulnerabilities',     'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 15, 'residual_score': 12, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-014', 'risk_title': 'Data Loss Prevention Failure',     'risk_taxonomy': 'Data Security Risk',          'inherent_score': 15, 'residual_score': 12, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-020', 'risk_title': 'NCA ECC Non-Compliance',           'risk_taxonomy': 'Third-Party Risk',            'inherent_score': 15, 'residual_score': 10, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                    ],
                },
            },
            {
                'period_name':   'Q4-2025',
                'version_label': 'الربع الرابع 2025',
                'snapshot_date': date(2025, 12, 31),
                'purpose':       'quarterly_review',
                'created_by':    risk_manager,
                'total_risks':   10,
                'critical_risks': 3,
                'snapshot_data': {
                    'total': 10,
                    'by_level': {'Low': 2, 'Medium': 4, 'High': 3, 'Critical': 1},
                    'avg_inherent': 15.2,
                    'avg_residual': 9.4,
                    'library_count': 64,
                    'risks': [
                        {'risk_unique_id': 'CRMS-2026-011', 'risk_title': 'Cloud Misconfiguration',           'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 20, 'residual_score': 12, 'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-012', 'risk_title': 'MFA Not Enforced',                 'risk_taxonomy': 'Human Factor Risk',           'inherent_score': 16, 'residual_score': 8,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-013', 'risk_title': 'Unpatched OS Vulnerabilities',     'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 15, 'residual_score': 9,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-014', 'risk_title': 'Data Loss Prevention Failure',     'risk_taxonomy': 'Data Security Risk',          'inherent_score': 15, 'residual_score': 12, 'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-020', 'risk_title': 'NCA ECC Non-Compliance',           'risk_taxonomy': 'Third-Party Risk',            'inherent_score': 15, 'residual_score': 9,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                    ],
                },
            },
            {
                'period_name':   'Q1-2026',
                'version_label': 'الربع الأول 2026',
                'snapshot_date': date(2026, 2, 25),
                'purpose':       'quarterly_review',
                'created_by':    auditor,
                'total_risks':   10,
                'critical_risks': 2,
                'snapshot_data': {
                    'total': 10,
                    'by_level': {'Low': 3, 'Medium': 4, 'High': 2, 'Critical': 1},
                    'avg_inherent': 14.6,
                    'avg_residual': 5.6,
                    'library_count': 64,
                    'risks': [
                        {'risk_unique_id': 'CRMS-2026-011', 'risk_title': 'Cloud Misconfiguration',           'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 20, 'residual_score': 6,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-012', 'risk_title': 'MFA Not Enforced',                 'risk_taxonomy': 'Human Factor Risk',           'inherent_score': 16, 'residual_score': 4,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-013', 'risk_title': 'Unpatched OS Vulnerabilities',     'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 15, 'residual_score': 6,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-014', 'risk_title': 'Data Loss Prevention Failure',     'risk_taxonomy': 'Data Security Risk',          'inherent_score': 15, 'residual_score': 8,  'implementation_status': 'Planned',      'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-015', 'risk_title': 'Physical Access Control Breach',   'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 8,  'residual_score': 3,  'implementation_status': 'Completed',    'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-016', 'risk_title': 'Ransomware / Backup Failure',      'risk_taxonomy': 'Infrastructure Related Risk', 'inherent_score': 20, 'residual_score': 8,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-017', 'risk_title': 'Insecure API Exposure',            'risk_taxonomy': 'Application Security Risk',   'inherent_score': 12, 'residual_score': 5,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                        {'risk_unique_id': 'CRMS-2026-020', 'risk_title': 'NCA ECC Non-Compliance',           'risk_taxonomy': 'Third-Party Risk',            'inherent_score': 15, 'residual_score': 6,  'implementation_status': 'In Progress',  'treatment_strategy': 'Mitigate'},
                    ],
                },
            },
        ]

        created = 0
        for s in snapshots:
            _, was_created = RiskSnapshot.objects.get_or_create(
                period_name=s['period_name'],
                defaults=s,
            )
            if was_created:
                created += 1
        self.stdout.write(f'[OK] Risk snapshots seeded (created: {created})')

    # ─── Legislators ─────────────────────────────────────────────────────────────

    def seed_legislators(self):
        legislators_data = [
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
        result = {}
        for data in legislators_data:
            leg, _ = Legislator.objects.get_or_create(name=data['name'], defaults=data)
            result[data['name']] = leg
        self.stdout.write(f'[OK] Legislators seeded ({len(result)} records)')
        return result

    # ─── Compliance Frameworks ───────────────────────────────────────────────────

    def seed_compliance_frameworks(self):
        legislators = self.seed_legislators()

        frameworks = [
            {
                'name': 'NCA Essential Cybersecurity Controls (ECC-2:2024)',
                'framework_type': 'NCA_ECC',
                'version': '2.0',
                'description': 'الضوابط الأساسية للأمن السيبراني الإصدار الثاني ECC-2:2024 الصادرة عن الهيئة الوطنية للأمن السيبراني — إلزامية لجميع الجهات الحكومية والبنية التحتية الحرجة في المملكة العربية السعودية. يتضمن الإصدار 4 محاور رئيسية و28 مجالاً فرعياً.',
                'issuer': 'الهيئة الوطنية للأمن السيبراني (NCA)',
                'official_url': 'https://nca.gov.sa/en/regulatory-documents/controls-list/ecc/',
                'is_active': True,
                'legislator': legislators.get('NCA'),
            },
            {
                'name': 'SAMA Cybersecurity Framework (CSF) v1.0',
                'framework_type': 'SAMA_CSF',
                'version': '1.0',
                'description': 'Saudi Arabian Monetary Authority Cybersecurity Framework (May 2017). Mandatory for all SAMA-regulated financial institutions. 4 domains, 29 subdomains, 114 control considerations covering governance, risk management, operations and third-party security.',
                'issuer': 'Saudi Arabian Monetary Authority (SAMA)',
                'official_url': 'https://www.sama.gov.sa/en-US/RulesInstructions/CyberSecurity/Cyber%20Security%20Framework.pdf',
                'is_active': True,
                'legislator': legislators.get('SAMA'),
            },
            {
                'name': 'ISO/IEC 27001:2022 — Information Security Management',
                'framework_type': 'ISO_27001',
                'version': '2022',
                'description': 'International standard for information security management systems (ISMS). Annex A contains 93 controls across 4 themes: Organizational (37), People (8), Physical (14), Technological (34).',
                'issuer': 'International Organization for Standardization (ISO)',
                'official_url': 'https://www.iso.org/standard/27001',
                'is_active': True,
                'legislator': legislators.get('ISO'),
            },
            {
                'name': 'NIST Cybersecurity Framework (CSF) 2.0',
                'framework_type': 'NIST_800_53',
                'version': '2.0',
                'description': 'NIST CSF 2.0 (February 2024). Voluntary framework with 6 functions: Govern (GV), Identify (ID), Protect (PR), Detect (DE), Respond (RS), Recover (RC). The GV function is new in v2.0.',
                'issuer': 'National Institute of Standards and Technology (NIST)',
                'official_url': 'https://www.nist.gov/cyberframework',
                'is_active': True,
                'legislator': legislators.get('NIST'),
            },
        ]
        created = updated = 0
        for f in frameworks:
            leg = f.pop('legislator', None)
            fw, was_created = ComplianceFramework.objects.get_or_create(
                framework_type=f['framework_type'],
                defaults=f,
            )
            # Always update the legislator link (even on existing records)
            if fw.legislator != leg:
                fw.legislator = leg
                fw.save(update_fields=['legislator'])
                updated += 1
            if was_created:
                created += 1
        self.stdout.write(f'[OK] Compliance frameworks seeded (created: {created}, linked: {updated})')
    # ─── Policy Documents ────────────────────────────────────────────────────────

    def seed_policy_documents(self):
        sami     = self._user('sami')     or self._user('risk_manager') or self._user('admin')
        fahad    = self._user('fahad')    or self._user('risk_analyst')
        abdullah = self._user('abdullah') or self._user('risk_owner')
        salman   = self._user('salman')   or self._user('auditor')
        admin    = self._user('admin')
        dept_isec = self._dept('ISEC')
        dept_it   = self._dept('IT-INFRA')
        dept_comp = self._dept('COMP')

        approver = sami or admin

        policies = [
            {
                'title': 'Information Security Policy',
                'description': 'Top-level policy defining the organization\'s commitment to information security, scope, principles, and high-level requirements for protecting information assets.',
                'policy_type': 'policy',
                'version': '3.1',
                'status': 'published',
                'priority': 'critical',
                'owner': sami,
                'approver': approver,
                'department': dept_isec,
                'compliance_frameworks': ['NCA_ECC', 'ISO_27001'],
                'control_objectives': ['Establish security governance', 'Define security responsibilities', 'Set security requirements'],
                'review_frequency': 'annually',
                'next_review_date': date(2027, 1, 1),
                'implementation_status': 'implemented',
                'audit_score': 92,
                'compliance_score': 95,
                'tags': ['governance', 'security', 'policy', 'mandatory'],
            },
            {
                'title': 'Access Control Policy',
                'description': 'Defines requirements for managing user access rights, including user provisioning, de-provisioning, privileged access, and periodic access reviews.',
                'policy_type': 'policy',
                'version': '2.3',
                'status': 'published',
                'priority': 'high',
                'owner': fahad,
                'approver': approver,
                'department': dept_isec,
                'compliance_frameworks': ['NCA_ECC', 'ISO_27001'],
                'control_objectives': ['Control user access', 'Manage privileged accounts', 'Enforce least privilege'],
                'review_frequency': 'annually',
                'next_review_date': date(2026, 6, 30),
                'implementation_status': 'implemented',
                'audit_score': 85,
                'compliance_score': 88,
                'tags': ['access', 'iam', 'security'],
            },
            {
                'title': 'Incident Response Policy',
                'description': 'Establishes procedures for detecting, reporting, assessing, responding to, and recovering from cybersecurity incidents affecting organizational systems and data.',
                'policy_type': 'policy',
                'version': '2.0',
                'status': 'published',
                'priority': 'critical',
                'owner': sami,
                'approver': approver,
                'department': dept_isec,
                'compliance_frameworks': ['NCA_ECC', 'ISO_27001'],
                'control_objectives': ['Define IR process', 'Establish response team', 'Ensure rapid containment'],
                'review_frequency': 'annually',
                'next_review_date': date(2026, 9, 30),
                'implementation_status': 'partial',
                'audit_score': 72,
                'compliance_score': 75,
                'tags': ['incident', 'response', 'security', 'mandatory'],
            },
            {
                'title': 'Data Classification and Handling Policy',
                'description': 'Defines the classification scheme for organizational data (Public, Restricted, Confidential, Top Secret) and handling requirements for each level.',
                'policy_type': 'policy',
                'version': '1.5',
                'status': 'published',
                'priority': 'high',
                'owner': salman,
                'approver': approver,
                'department': dept_comp,
                'compliance_frameworks': ['NCA_ECC', 'ISO_27001'],
                'control_objectives': ['Classify organizational data', 'Define handling requirements', 'Protect sensitive information'],
                'review_frequency': 'annually',
                'next_review_date': date(2026, 12, 31),
                'implementation_status': 'implemented',
                'audit_score': 88,
                'compliance_score': 90,
                'tags': ['data', 'classification', 'handling'],
            },
            {
                'title': 'Business Continuity and Disaster Recovery Policy',
                'description': 'Defines requirements for ensuring business continuity and IT disaster recovery capabilities to maintain critical operations during and after disruptive events.',
                'policy_type': 'policy',
                'version': '1.8',
                'status': 'published',
                'priority': 'critical',
                'owner': abdullah,
                'approver': approver,
                'department': dept_it,
                'compliance_frameworks': ['NCA_ECC', 'ISO_27001'],
                'control_objectives': ['Define RTO and RPO', 'Establish DR procedures', 'Test recovery capabilities'],
                'review_frequency': 'annually',
                'next_review_date': date(2026, 3, 31),
                'implementation_status': 'partial',
                'audit_score': 68,
                'compliance_score': 70,
                'tags': ['bcp', 'dr', 'resilience', 'continuity'],
            },
        ]

        from risks.models import ComplianceFramework as CF
        created = 0
        for p in policies:
            framework_codes = p.pop('compliance_frameworks', [])
            doc, was_created = PolicyDocument.objects.get_or_create(
                title=p['title'],
                defaults=p,
            )
            if framework_codes:
                frameworks = CF.objects.filter(framework_type__in=framework_codes)
                doc.compliance_frameworks.set(frameworks)
            if was_created:
                created += 1
        self.stdout.write(f'[OK] Policy documents seeded (created: {created})')
