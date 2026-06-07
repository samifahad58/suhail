"""
Management command: seed_nist_csf_2

Seeds the NIST Cybersecurity Framework 2.0 (2024) into the existing NIST
framework row (framework_type='NIST_800_53', id preserved). 6 Functions
become Domains, 22 Categories become Subdomains AND a one-per-Subdomain
leaf Control. The 4 Implementation Tiers are stored as framework metadata
(JSONField) — not as controls.

Usage:
    python manage.py seed_nist_csf_2

Idempotent: re-running updates existing records in place via update_or_create.
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import (
    ComplianceFramework,
    ComplianceDomain,
    ComplianceSubdomain,
    ComplianceControl,
)


# ---------------------------------------------------------------------------
# 6 Functions (Domains) → 22 Categories (Subdomains + Controls)
# Tuple per category: (code, name_en, name_ar, description_en, description_ar)
# ---------------------------------------------------------------------------

FUNCTIONS = [
    {
        'code': 'GV',
        'name_en': 'GOVERN',
        'name_ar': 'الحوكمة',
        'outcome_en': "The organization's cybersecurity risk management strategy, expectations, and policy are established, communicated, and monitored.",
        'outcome_ar': 'وضع وتوصيل ومراقبة استراتيجية وتوقعات وسياسات إدارة مخاطر الأمن السيبراني للمنظمة.',
        'order': 1,
        'categories': [
            ('GV.OC', 'Organizational Context', 'السياق التنظيمي',
             'The circumstances surrounding cybersecurity risk management decisions are understood.',
             'فهم الظروف المحيطة بقرارات إدارة المخاطر (المهمة، التوقعات، المتطلبات القانونية).'),
            ('GV.RM', 'Risk Management Strategy', 'استراتيجية إدارة المخاطر',
             'Priorities, constraints, and risk appetite are established and used to support operational decisions.',
             'تحديد الأولويات والقيود وتقبل المخاطر لدعم القرارات التشغيلية.'),
            ('GV.RR', 'Roles, Responsibilities, and Authorities', 'الأدوار والمسؤوليات والصلاحيات',
             'Cybersecurity roles, responsibilities, and authorities are established and communicated.',
             'تحديد المساءلة وتوفير الموارد الكافية وتحقيق ثقافة الوعي بالمخاطر.'),
            ('GV.PO', 'Policy', 'السياسات',
             'Organizational cybersecurity policies are established, communicated, and enforced.',
             'وضع السياسات التنظيمية وتعميمها وإنفاذها.'),
            ('GV.OV', 'Oversight', 'الإشراف',
             'Results of cybersecurity risk management activities are used to inform and adjust strategy.',
             'استخدام نتائج الأنشطة لتحسين وتعديل استراتيجية إدارة المخاطر.'),
            ('GV.SC', 'Cybersecurity Supply Chain Risk Management', 'إدارة مخاطر سلاسل الإمداد',
             'Cybersecurity risk management processes for the supply chain are established and identified.',
             'إدارة مخاطر الموردين والشركاء وتحسينها.'),
        ],
    },
    {
        'code': 'ID',
        'name_en': 'IDENTIFY',
        'name_ar': 'التحديد',
        'outcome_en': "The organization's current cybersecurity risks are understood.",
        'outcome_ar': 'فهم مخاطر الأمن السيبراني الحالية التي تواجه المنظمة وأصولها.',
        'order': 2,
        'categories': [
            ('ID.AM', 'Asset Management', 'إدارة الأصول',
             'Assets (data, hardware, software, people) are inventoried and managed based on their importance.',
             'جرد وإدارة الأصول (بيانات، أجهزة، برامج، أشخاص) حسب أهميتها.'),
            ('ID.RA', 'Risk Assessment', 'تقييم المخاطر',
             'Cybersecurity risks to the organization, assets, and individuals are understood.',
             'فهم المخاطر على المنظمة والأصول والأفراد وتحديد التهديدات والثغرات.'),
            ('ID.IM', 'Improvement', 'التحسين',
             'Improvements to organizational cybersecurity risk management processes are identified.',
             'تحديد فرص تحسين العمليات والإجراءات.'),
        ],
    },
    {
        'code': 'PR',
        'name_en': 'PROTECT',
        'name_ar': 'الحماية',
        'outcome_en': "Safeguards to manage the organization's cybersecurity risks are used.",
        'outcome_ar': 'استخدام الضمانات اللازمة لإدارة مخاطر الأمن السيبراني ومنع الحوادث.',
        'order': 3,
        'categories': [
            ('PR.AA', 'Identity Management, Authentication, and Access Control', 'إدارة الهويات والتحكم في الوصول',
             'Access to physical and logical assets is limited to authorized users and services.',
             'قصر الوصول على المستخدمين المصرح لهم فقط.'),
            ('PR.AT', 'Awareness and Training', 'التوعية والتدريب',
             'Personnel are provided cybersecurity awareness and training to perform their duties.',
             'تزويد الموظفين بالمعرفة والمهارات اللازمة للأمن.'),
            ('PR.DS', 'Data Security', 'أمن البيانات',
             "Data are managed consistent with the organization's risk strategy to protect CIA.",
             'حماية سرية وسلامة وتوافر البيانات.'),
            ('PR.PS', 'Platform Security', 'أمن المنصات',
             'Hardware and software platforms are secured to manage risks.',
             'حماية المكونات الصلبة والبرمجية للمنصات.'),
            ('PR.IR', 'Technology Infrastructure Resilience', 'صمود البنية التحتية التقنية',
             'Security architecture is managed to protect assets and ensure resilience.',
             'إدارة البنية الأمنية لضمان الاستمرارية.'),
        ],
    },
    {
        'code': 'DE',
        'name_en': 'DETECT',
        'name_ar': 'الكشف',
        'outcome_en': 'Possible cybersecurity attacks and compromises are found and analyzed.',
        'outcome_ar': 'العثور على الهجمات والأنشطة السيبرانية المشبوهة وتحليلها.',
        'order': 4,
        'categories': [
            ('DE.CM', 'Continuous Monitoring', 'المراقبة المستمرة',
             'Assets are monitored to find anomalies and indications of attacks.',
             'مراقبة الأصول لإيجاد الشذوذ ومؤشرات الاختراق.'),
            ('DE.AE', 'Adverse Event Analysis', 'تحليل الأحداث الضارة',
             'Anomalies and adverse events are analyzed to understand their nature and impact.',
             'تحليل الأحداث لتحديد طبيعتها والكشف عن الحوادث.'),
        ],
    },
    {
        'code': 'RS',
        'name_en': 'RESPOND',
        'name_ar': 'الاستجابة',
        'outcome_en': 'Actions regarding a detected cybersecurity incident are taken.',
        'outcome_ar': 'اتخاذ الإجراءات اللازمة بشأن الحوادث السيبرانية المكتشفة.',
        'order': 5,
        'categories': [
            ('RS.MA', 'Incident Management', 'إدارة الحوادث',
             'Incident response activities are managed and coordinated.',
             'إدارة وتنسيق الاستجابة للحوادث فور وقوعها.'),
            ('RS.AN', 'Incident Analysis', 'تحليل الحوادث',
             'Investigations are conducted to ensure effective response and support recovery.',
             'إجراء التحقيقات لضمان الاستجابة الفعالة.'),
            ('RS.CO', 'Incident Response Reporting and Communication', 'إبلاغ وتواصل الاستجابة',
             'Response activities are coordinated with internal and external stakeholders.',
             'تنسيق الأنشطة مع أصحاب المصلحة.'),
            ('RS.MI', 'Incident Mitigation', 'تخفيف آثار الحوادث',
             'Activities are performed to prevent expansion of an event and mitigate its effects.',
             'الأنشطة المنفذة لمنع توسع الحادث.'),
        ],
    },
    {
        'code': 'RC',
        'name_en': 'RECOVER',
        'name_ar': 'التعافي',
        'outcome_en': 'Assets and operations affected by a cybersecurity incident are restored.',
        'outcome_ar': 'استعادة الأصول والعمليات المتأثرة بالحادث السيبراني.',
        'order': 6,
        'categories': [
            ('RC.RP', 'Incident Recovery Plan Execution', 'تنفيذ خطة التعافي',
             'Recovery activities are performed to ensure the operational availability of systems.',
             'القيام بأنشطة الاستعادة لضمان التوافر التشغيلي.'),
            ('RC.CO', 'Incident Recovery Communication', 'تواصل التعافي',
             'Recovery activities are coordinated with internal and external parties.',
             'تنسيق أنشطة الاستعادة مع الأطراف المعنية.'),
        ],
    },
]


# ---------------------------------------------------------------------------
# 4 Implementation Tiers — stored as ComplianceFramework.metadata['tiers']
# ---------------------------------------------------------------------------

TIERS = [
    {
        'level': 1,
        'code': 'TIER_1',
        'name_en': 'Partial',
        'name_ar': 'جزئي',
        'description_en': 'Cybersecurity risk management practices are informal, and the organization responds to threats reactively rather than proactively. Threat information is not shared with external parties.',
        'description_ar': 'تكون ممارسات إدارة مخاطر الأمن السيبراني غير رسمية، وتتم الاستجابة للتهديدات بشكل تفاعلي (ردود فعل) بدلاً من التخطيط المسبق. لا يتم تبادل معلومات التهديدات مع أطراف خارجية.',
    },
    {
        'level': 2,
        'code': 'TIER_2',
        'name_en': 'Risk Informed',
        'name_ar': 'مطلع بالمخاطر',
        'description_en': 'Practices are approved by management but are not established as organization-wide policy. There is awareness of risk and resources are available, but response actions may still be localized.',
        'description_ar': 'الممارسات معتمدة من قبل الإدارة ولكنها ليست موحدة على مستوى المنظمة بالكامل. هناك وعي بالمخاطر وتتوفر موارد كافية، ولكن لا تزال الاستجابة تعتمد على جهود فردية في بعض الأقسام.',
    },
    {
        'level': 3,
        'code': 'TIER_3',
        'name_en': 'Repeatable',
        'name_ar': 'متكرر',
        'description_en': 'Risk management practices are formally approved as policies and consistently applied across the organization. Practices are updated based on changes in the threat landscape, and the organization participates in information sharing.',
        'description_ar': 'ممارسات إدارة المخاطر معتمدة رسمياً كسياسات ومطبقة بانتظام على مستوى المنظمة. يتم تحديث الممارسات بناءً على التغييرات في مشهد التهديدات، وتشارك المنظمة في تبادل معلومات المخاطر مع شركائها.',
    },
    {
        'level': 4,
        'code': 'TIER_4',
        'name_en': 'Adaptive',
        'name_ar': 'متكيف',
        'description_en': 'The organization adapts its practices based on lessons learned and predictive indicators. Cybersecurity is integrated into the organizational culture, and the organization uses advanced techniques to predict and adapt to attacks.',
        'description_ar': 'تعمل المنظمة على تطوير ممارساتها بناءً على الدروس المستفادة والمؤشرات الاستباقية. يتم دمج الأمن السيبراني في الثقافة المؤسسية، وتستخدم المنظمة تقنيات متقدمة للتنبؤ بالهجمات والتكيف معها قبل وقوعها.',
    },
]


class Command(BaseCommand):
    help = "Seed NIST CSF 2.0 (Functions/Categories/Tiers) into the existing NIST framework row."

    @transaction.atomic
    def handle(self, *args, **options):
        # 1) Locate the existing NIST framework row (preserve id and FK references)
        framework = ComplianceFramework.objects.get(framework_type='NIST_800_53')

        # 2) Update name/version/description/tiers metadata
        framework.name = 'NIST Cybersecurity Framework (CSF) 2.0'
        framework.version = '2.0'
        framework.description = (
            'NIST Cybersecurity Framework version 2.0 (2024). Defines six Functions, '
            'twenty-two Categories, and four Implementation Tiers used to organize '
            'cybersecurity outcomes and assess maturity.'
        )
        framework.issuer = 'NIST (US National Institute of Standards and Technology)'
        framework.metadata = {
            'full_id': 'NIST-CSF-2.0',
            'year': 2024,
            'authority_en': 'NIST (US National Institute of Standards and Technology)',
            'authority_ar': 'المعهد الوطني الأمريكي للمعايير والتكنولوجيا',
            'tiers': TIERS,
        }
        framework.save()

        d_count = sd_count = c_count = 0

        # 3) Domains (Functions) / Subdomains + Controls (Categories)
        for fn in FUNCTIONS:
            domain, _ = ComplianceDomain.objects.update_or_create(
                framework=framework,
                code=fn['code'],
                defaults={
                    'name_en': fn['name_en'],
                    'name_ar': fn['name_ar'],
                    'order': fn['order'],
                },
            )
            d_count += 1

            for order, (code, name_en, name_ar, desc_en, desc_ar) in enumerate(fn['categories'], start=1):
                subdomain, _ = ComplianceSubdomain.objects.update_or_create(
                    domain=domain,
                    code=code,
                    defaults={
                        'name_en': name_en,
                        'name_ar': name_ar,
                        'order': order,
                    },
                )
                sd_count += 1

                # One leaf control per Category, same code, with the outcome text
                # in the description field for both languages.
                ComplianceControl.objects.update_or_create(
                    framework=framework,
                    code=code,
                    defaults={
                        'subdomain': subdomain,
                        'name_en': name_en,
                        'name_ar': name_ar,
                        'description_en': desc_en,
                        'description_ar': desc_ar,
                    },
                )
                c_count += 1

        self.stdout.write(self.style.SUCCESS(
            f"NIST CSF 2.0 seeded: framework_id={framework.id} "
            f"domains={d_count} subdomains={sd_count} controls={c_count} tiers={len(TIERS)}"
        ))
