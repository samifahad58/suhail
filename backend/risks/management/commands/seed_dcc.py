"""
Management command: seed_dcc

Seeds the NCA Data Cybersecurity Controls (DCC-1:2022) framework.
Coexists with ECC-2:2024 — never modifies ECC records.

Usage:
    python manage.py seed_dcc

Idempotent: re-running updates existing records in place.
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import (
    Legislator,
    ComplianceFramework,
    ComplianceDomain,
    ComplianceSubdomain,
    ComplianceControl,
)

# ---------------------------------------------------------------------------
# Applicability shorthand helpers
# Each control's applicability is a dict keyed by classification level:
#   {"public": <val>|None, "restricted": ..., "confidential": ..., "top_secret": ...}
# Each non-None value is bilingual: {"en": "...", "ar": "..."}
# ---------------------------------------------------------------------------

APPLIED = {"en": "Applied ✓", "ar": "مطبق ✓"}
ANNUALLY = {"en": "At least annually", "ar": "كل سنة على الأقل"}
EVERY_2Y = {"en": "At least every 2 years", "ar": "كل سنتان على الأقل"}
EVERY_3Y = {"en": "Every 3 years", "ar": "كل ٣ سنوات على الأقل"}
EVERY_3M = {"en": "At least every 3 months", "ar": "كل ٣ أشهر على الأقل"}
EVERY_6M = {"en": "Every 6 months", "ar": "كل ٦ أشهر على الأقل"}
MONTHLY = {"en": "Monthly", "ar": "كل شهر على الأقل"}
IMMEDIATE = {"en": "Immediate", "ar": "فوري"}
PROHIBIT_BYOD = {"en": "Prohibit BYOD use", "ar": "يمنع استخدام أجهزة BYOD"}


def app(public=None, restricted=None, confidential=None, top_secret=None):
    """Build applicability dict; None means level is not listed."""
    return {
        "public": public,
        "restricted": restricted,
        "confidential": confidential,
        "top_secret": top_secret,
    }


# ---------------------------------------------------------------------------
# Each control tuple: (code, name_en, name_ar, applicability_dict)
# ---------------------------------------------------------------------------

DOMAINS = [
    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 1 — Cybersecurity Governance | حوكمة الأمن السيبراني
    # ══════════════════════════════════════════════════════════════════════
    {
        'code': '1',
        'name_en': 'Cybersecurity Governance',
        'name_ar': 'حوكمة الأمن السيبراني',
        'order': 1,
        'subdomains': [
            {
                'code': '1-1',
                'name_en': 'Periodical Cybersecurity Review and Audit',
                'name_ar': 'المراجعة والتدقيق الدوري للأمن السيبراني',
                'order': 1,
                'controls': [
                    ('1-1-1',
                     'Relevant department review of DCC implementation',
                     'مراجعة الإدارة المعنية لتطبيق ضوابط الأمن السيبراني للبيانات',
                     app(public=ANNUALLY, restricted=ANNUALLY, confidential=ANNUALLY, top_secret=ANNUALLY)),
                    ('2-1-1',
                     'Review of DCC by independent internal parties',
                     'مراجعة ضوابط الأمن السيبراني للبيانات من قبل أطراف مستقلة من داخل الجهة',
                     app(public=EVERY_2Y, restricted=EVERY_2Y, confidential=ANNUALLY, top_secret=ANNUALLY)),
                ],
            },
            {
                'code': '1-2',
                'name_en': 'Cybersecurity in Human Resources',
                'name_ar': 'الأمن السيبراني المتعلق بالموارد البشرية',
                'order': 2,
                'controls': [
                    ('1-1-2-1',
                     'Security screening and vetting for personnel in data-related roles',
                     'إجراء المسح الأمني (Screening and vetting) للعاملين في الوظائف ذات العلاقة بالتعامل مع البيانات',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-2-1',
                     'Personnel undertaking not to use messaging apps or personal cloud storage for entity data',
                     'تعهد العاملين بعدم استخدام تطبيقات التراسل أو خدمات التخزين السحابية الشخصية لبيانات الجهة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
            {
                'code': '1-3',
                'name_en': 'Cybersecurity Awareness and Training Program',
                'name_ar': 'برنامج التوعية والتدريب بالأمن السيبراني',
                'order': 3,
                'controls': [
                    ('1-1-3-1',
                     'Awareness of leakage risks and unauthorized access to data',
                     'التوعية بمخاطر التسريب والوصول غير المصرح به للبيانات',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-3-1',
                     'Safe data handling during travel',
                     'التعامل الآمن مع البيانات المصنفة خلال السفر',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-3-1',
                     'Safe data handling during virtual and in-person meetings',
                     'التعامل الآمن مع البيانات خلال الاجتماعات الافتراضية والحضورية',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('1-3-1-4',
                     'Safe use of printers, scanners, and copiers',
                     'الاستخدام الآمن للطابعات والماسحات الضوئية وآلات التصوير',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('1-3-1-5',
                     'Awareness of secure data disposal procedures',
                     'التوعية بإجراءات الإتلاف الآمن للبيانات',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('1-3-1-6',
                     'Risks of sharing documents via unsecured channels',
                     'مخاطر مشاركة الوثائق عبر قنوات غير مؤمنة',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('7-1-3-1',
                     'Cybersecurity risks of external storage media',
                     'المخاطر السيبرانية لوسائط التخزين الخارجية',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
        ],
    },
    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 2 — Cybersecurity Defense | تعزيز الأمن السيبراني
    # ══════════════════════════════════════════════════════════════════════
    {
        'code': '2',
        'name_en': 'Cybersecurity Defense',
        'name_ar': 'تعزيز الأمن السيبراني',
        'order': 2,
        'subdomains': [
            {
                'code': '2-1',
                'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة هويات الدخول والصلاحيات',
                'order': 1,
                'controls': [
                    ('1-1-1-2',
                     'Strict access restriction to Saudis only, except by head of entity approval',
                     'التقييد الحازم بالوصول للسعوديين فقط إلا باستثناء من رئيس الجهة',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-1-2',
                     'Prohibiting sharing of approved access lists with unauthorized persons',
                     'منع مشاركة قوائم الصلاحيات مع غير المصرح لهم',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-2',
                     'Access management using Privileged Access Management (PAM) systems',
                     'إدارة الصلاحيات باستخدام أنظمة (PAM)',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-2',
                     'Review of approved access lists',
                     'مراجعة قوائم الصلاحيات المعتمدة',
                     app(public=ANNUALLY, restricted=ANNUALLY, confidential=EVERY_3M, top_secret=EVERY_3M)),
                ],
            },
            {
                'code': '2-2',
                'name_en': 'System and Information Processing Facilities Protection',
                'name_ar': 'حماية الأنظمة وأجهزة معالجة المعلومات',
                'order': 2,
                'controls': [
                    ('1-1-2-2',
                     'Applying security patches and updates',
                     'تطبيق حزم التحديثات والإصلاحات الأمنية',
                     app(public=MONTHLY, restricted=MONTHLY, confidential=IMMEDIATE, top_secret=IMMEDIATE)),
                    ('2-1-2-2',
                     'Reviewing secure configuration and hardening',
                     'مراجعة إعدادات الحماية والتحصين (Hardening)',
                     app(public=ANNUALLY, restricted=ANNUALLY, confidential=EVERY_6M, top_secret=EVERY_6M)),
                    ('3-1-2-2',
                     'Hardening default settings (Static passwords)',
                     'تحصين الإعدادات المصنعية (كلمات المرور الثابتة)',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-2-1-4',
                     'Disabling Print Screen functionality',
                     'تعطيل خاصية تصوير الشاشة (Print Screen)',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
            {
                'code': '2-3',
                'name_en': 'Mobile Devices Security',
                'name_ar': 'أمن الأجهزة المحمولة',
                'order': 3,
                'controls': [
                    ('1-1-3-2',
                     'Centralized MDM management for corporate-owned devices with remote wipe',
                     'إدارة الأجهزة المملوكة للجهة مركزياً (MDM) مع الحذف عن بعد',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-3-2',
                     'Centralized MDM management for BYOD with remote wipe',
                     'إدارة أجهزة (BYOD) مركزياً (MDM) مع الحذف عن بعد',
                     app(public=APPLIED, restricted=APPLIED, confidential=PROHIBIT_BYOD, top_secret=PROHIBIT_BYOD)),
                ],
            },
            {
                'code': '2-4',
                'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات',
                'order': 4,
                'controls': [
                    ('2-4-1-1',
                     'Use of traceable watermarking',
                     'استخدام العلامات المائية (Watermarking) القابلة للتتبع',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-4-1-2',
                     'Use of DLP and Rights Management technologies',
                     'استخدام تقنيات (DLP) وإدارة الصلاحيات (Rights Management)',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-4-1-3',
                     'Prohibiting data use outside production unless using masking or scrambling',
                     'حظر استخدام البيانات خارج الإنتاج إلا بتقنيات (Masking) أو (Scrambling)',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-4-1-4',
                     'Use of brand protection services',
                     'استخدام خدمة حماية العلامة التجارية (Brand Protection)',
                     app(public=APPLIED, restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
            {
                'code': '2-5',
                'name_en': 'Cryptography',
                'name_ar': 'التشفير',
                'order': 5,
                'controls': [
                    ('2-5-1-1',
                     'Encryption according to the Advanced level in NCS standards',
                     'التشفير وفق المستوى المتقدم (Advanced) في معايير NCS',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-5-1-2',
                     'Encryption according to the Moderate level in NCS standards',
                     'التشفير وفق المستوى الأساسي (Moderate) في معايير NCS',
                     app(restricted=APPLIED)),
                ],
            },
            {
                'code': '2-6',
                'name_en': 'Secure Data Disposal',
                'name_ar': 'الإتلاف الآمن للبيانات',
                'order': 6,
                'controls': [
                    ('2-6-1-1',
                     'Identifying techniques and procedures for secure disposal',
                     'تحديد التقنيات والإجراءات لتنفيذ عمليات الإتلاف الآمن',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-6-1-2',
                     'Secure disposal of storage media when no longer needed',
                     'الإتلاف الآمن لوسائط التخزين عند انتهاء الحاجة لها',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-6-1-3',
                     'Secure erasure of data when reusing media',
                     'الحذف الآمن للبيانات (Secure Erasure) عند إعادة الاستخدام',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-6-1-4',
                     'Verifying implementation of secure disposal or erasure',
                     'التحقق من تنفيذ عمليات الإتلاف أو الحذف الآمن',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-6-1-5',
                     'Maintaining a log for secure disposal or erasure operations',
                     'الاحتفاظ بسجل لعمليات الإتلاف أو الحذف الآمن',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-6-2',
                     'Reviewing implementation of secure data disposal requirements',
                     'مراجعة تطبيق متطلبات الإتلاف الآمن للبيانات',
                     app(public=ANNUALLY, restricted=ANNUALLY, confidential=EVERY_6M, top_secret=EVERY_6M)),
                ],
            },
            {
                'code': '2-7',
                'name_en': 'Cybersecurity of Printers, Scanners, and Copiers',
                'name_ar': 'الأمن السيبراني للطابعات والماسحات الضوئية وآلات التصوير',
                'order': 7,
                'controls': [
                    ('1-7-2',
                     'Documenting and approving device cybersecurity requirements',
                     'توثيق واعتماد متطلبات الأمن السيبراني للأجهزة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('2-7-2',
                     'Implementing device cybersecurity requirements within the entity',
                     'تطبيق متطلبات الأمن السيبراني للأجهزة في الجهة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-7-2',
                     'Device requirements must include at minimum',
                     'يجب أن تغطي متطلبات الأجهزة بحد أدنى ما يلي',
                     app()),
                    ('1-3-7-2',
                     'Disabling caching functionality',
                     'تعطيل خاصية التخزين المؤقت',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-3-7-2',
                     'Enabling identity verification before print/copy/scan',
                     'تفعيل التحقق من الهوية قبل الطباعة/التصوير/المسح',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('3-3-7-2',
                     'Retaining electronic logs for at least 12 months',
                     'الاحتفاظ بسجل إلكتروني للعمليات لفترة لا تقل عن ١٢ شهر',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-7-3-4',
                     'Enabling and protecting CCTV logs for central device locations',
                     'تفعيل وحماية سجلات المراقبة (CCTV) لمواقع الأجهزة المركزية',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-7-3-5',
                     'Using cross-shredding for final disposal',
                     'استخدام أجهزة تمزيق الورق (Cross Shredding) للإتلاف النهائي',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-7-4',
                     'Reviewing implementation of device requirements within the entity',
                     'مراجعة تطبيق متطلبات الأجهزة في الجهة',
                     app(public=EVERY_3Y, restricted=EVERY_3Y, confidential=ANNUALLY, top_secret=ANNUALLY)),
                ],
            },
        ],
    },
    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 3 — Cloud Computing and External Parties Cybersecurity
    # ══════════════════════════════════════════════════════════════════════
    {
        'code': '3',
        'name_en': 'Cloud Computing and External Parties Cybersecurity',
        'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية والحوسبة السحابية',
        'order': 3,
        'subdomains': [
            {
                'code': '3-1',
                'name_en': 'External Parties Cybersecurity',
                'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية',
                'order': 1,
                'controls': [
                    ('1-1-3',
                     'External party requirements must include at minimum',
                     'يجب أن تشمل متطلبات الأطراف الخارجية بحد أدنى ما يلي',
                     app()),
                    ('1-1-1-3',
                     'Security screening or vetting for external party personnel',
                     'المسح الأمني (Screening or Vetting) لموظفي الطرف الخارجي',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-1-1-3',
                     'Contractual guarantees for secure data deletion with evidence',
                     'ضمانات تعاقدية لحذف البيانات بطرق آمنة مع تقديم الأدلة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-1-3',
                     'Documenting all data sharing operations with justifications',
                     'توثيق كافة عمليات مشاركة البيانات مع المبررات',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-1-4',
                     'Verifying data protection outside the Kingdom and head of entity approval',
                     'التحقق من حماية البيانات خارج المملكة وموافقة صاحب الصلاحية',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-1-5',
                     'Obligating the external party to report cyber incidents immediately',
                     'إلزام الطرف الخارجي بالإبلاغ المباشر عن الحوادث السيبرانية',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-1-6',
                     'Re-classifying data to a lower level (Masking/Scrambling) before sharing',
                     'إعادة تصنيف البيانات لأقل مستوى (Masking/Scrambling) قبل المشاركة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
            {
                'code': '3-1-2',
                'name_en': 'Requirements for High-Sensitivity Strategic Projects',
                'name_ar': 'متطلبات المشاريع الاستراتيجية ذات الحساسية العالية',
                'order': 2,
                'controls': [
                    ('1-2-1-3',
                     'Security screening for consulting firm personnel',
                     'المسح الأمني لموظفي شركات الخدمات الاستشارية',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('2-2-1-3',
                     'Contractual guarantees for non-disclosure and secure data deletion',
                     'ضمانات تعاقدية لعدم إفشاء المعلومات وحذف البيانات بطرق آمنة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-2-1-3',
                     'Documenting all data sharing operations with justifications',
                     'توثيق كافة عمليات مشاركة البيانات مع مبرراتها',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-2-4',
                     'Obligating companies to report cyber incidents immediately',
                     'إلزام الشركات بالإبلاغ المباشر عن الحوادث السيبرانية',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-2-5',
                     'Re-classifying data to a lower level (Masking/Scrambling) before sharing',
                     'إعادة تصنيف البيانات لأقل مستوى (Masking/Scrambling) قبل المشاركة',
                     app(restricted=APPLIED, confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-2-6',
                     'Allocating a closed room and providing entity-owned devices for data processing',
                     'تخصيص قاعة مغلقة وتوفير أجهزة مملوكة للجهة لمعالجة البيانات',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('7-2-1-3',
                     'Enabling Access Control systems for the closed room',
                     'تفعيل أنظمة التحكم بالدخول والخروج (Access Control) للقاعة المغلقة',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                    ('3-1-2-8',
                     'Prohibiting device/document removal from the room and prohibiting any electronic device entry',
                     'منع خروج الأجهزة والوثائق من القاعة ومنع إدخال أي أجهزة إلكترونية',
                     app(confidential=APPLIED, top_secret=APPLIED)),
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = "Seed the NCA Data Cybersecurity Controls (DCC-1:2022) framework. Idempotent."

    @transaction.atomic
    def handle(self, *args, **options):
        # 1) Legislator (NCA)
        nca, _ = Legislator.objects.get_or_create(
            name='NCA',
            defaults={
                'full_name': 'National Cybersecurity Authority',
                'country': 'Saudi Arabia',
                'description': 'Saudi National Cybersecurity Authority',
            },
        )

        # 2) Framework
        framework, fw_created = ComplianceFramework.objects.update_or_create(
            framework_type='NCA_DCC',
            version='1',
            defaults={
                'name': 'NCA Data Cybersecurity Controls (DCC-1:2022)',
                'description': 'Data Cybersecurity Controls (DCC-1:2022) issued by the National Cybersecurity Authority. Specifies cybersecurity controls applicable to entity data based on its classification level (Public, Restricted, Confidential, Top Secret).',
                'issuer': 'National Cybersecurity Authority (NCA)',
                'legislator': nca,
                'is_active': True,
            },
        )

        d_count = sd_count = c_count = 0

        # 3) Domains / Subdomains / Controls
        for d in DOMAINS:
            domain, _ = ComplianceDomain.objects.update_or_create(
                framework=framework,
                code=d['code'],
                defaults={
                    'name_en': d['name_en'],
                    'name_ar': d['name_ar'],
                    'order': d['order'],
                },
            )
            d_count += 1

            for s in d['subdomains']:
                subdomain, _ = ComplianceSubdomain.objects.update_or_create(
                    domain=domain,
                    code=s['code'],
                    defaults={
                        'name_en': s['name_en'],
                        'name_ar': s['name_ar'],
                        'order': s['order'],
                    },
                )
                sd_count += 1

                for code, name_en, name_ar, applicability in s['controls']:
                    ComplianceControl.objects.update_or_create(
                        framework=framework,
                        code=code,
                        defaults={
                            'subdomain': subdomain,
                            'name_en': name_en,
                            'name_ar': name_ar,
                            'classification_applicability': applicability,
                        },
                    )
                    c_count += 1

        self.stdout.write(self.style.SUCCESS(
            f"DCC seeded: framework={'created' if fw_created else 'updated'} "
            f"domains={d_count} subdomains={sd_count} controls={c_count}"
        ))
