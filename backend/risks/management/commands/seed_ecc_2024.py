"""
Management command: seed_ecc_2024 (Phase 4 Final — Option A)

Seeds ECC-2:2024 compliance hierarchy into ComplianceControl (dedicated model).

Usage:
    python manage.py seed_ecc_2024 --dry-run   # plan only, no writes
    python manage.py seed_ecc_2024             # write (deletes + recreates ECC CC)

Coverage: 108 / 108 controls. Zero placeholders.

Source breakdown (audit-honest):
    11 controls (D3 BCM tail + D4 Third-Party + Cloud)
        EN + AR descriptions are spec-verbatim from ECC_VERBATIM.
        Short EN + AR titles are derived to match the seeder's existing
        Def / Impl / Review naming pattern.
    97 controls (all of D1, D2, and 3-1-1)
        Carried forward unchanged from the original hand-written seeder.
        Descriptions are partly paraphrased relative to ECC_VERBATIM:
            EN matches official spec: 66 / 97
            AR matches official spec:  1 / 97
        The Phase 4 audit (docs/phase-4-ecc-audit.md §3) decided that
        rewriting all 97 entries to be spec-verbatim is Phase 5 work —
        it does not block the ECC mock → DB migration that Phase 4 ships.

TODO: Reconcile the 97 paraphrased entries against ECC_VERBATIM for full
spec faithfulness (especially Arabic — 99% of AR currently matches
developer wording, not NCA wording). See the audit doc for the strategy
options (B: static rewrite, C: dynamic JSON load).

Drift rows decision (Phase 4 audit §1.3):
    The 7 NCA-ECC rows from the legacy table that had no counterpart in
    this seeder (1-4-3, 1-7-2, 1-7-3, 2-7-4, 3-2-1/2/3) are NOT carried in
    here — this command seeds only the spec structure. The drift carry was
    performed by the one-shot `migrate_ecc_audit_fks` Phase-4 command (now
    removed) which created the 4 D1/D2 legitimate-pattern codes + 3 D3
    Incident-Mgmt rows in ComplianceControl with `is_custom=True`. The 3
    mis-coded `3-2-X` rows were dropped (their semantic BCM content is
    already in the seeder at 3-1).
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
# Each control tuple:
#   (code, name_en, name_ar, description_en, description_ar, priority)
# ---------------------------------------------------------------------------

DOMAINS = [
    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 1 — Cybersecurity Governance  |  حوكمة الأمن السيبراني
    # ══════════════════════════════════════════════════════════════════════
    {
        'code': '1',
        'name_en': 'Cybersecurity Governance',
        'name_ar': 'حوكمة الأمن السيبراني',
        'order': 1,
        'subdomains': [
            # ── 1-1 ──────────────────────────────────────────────────────
            {
                'code': '1-1',
                'name_en': 'Cybersecurity Strategy',
                'name_ar': 'استراتيجية الأمن السيبراني',
                'order': 1,
                'controls': [
                    ('1-1-1',
                     'Cybersecurity Strategy Definition',
                     'تعريف استراتيجية الأمن السيبراني',
                     'The cybersecurity strategy of the entity shall be identified, documented, and approved, and it shall be supported by the head of the entity or his/her delegate (Hereinafter referred to as the "Authorized Official"). The strategy goals shall be in line with the relevant legislative and regulatory requirements.',
                     'يجب تحديد استراتيجية الأمن السيبراني للجهة وتوثيقها واعتمادها، ويجب أن تكون مدعومة من رئيس الجهة أو من ينيبه (المشار إليه فيما بعد بـ "المسؤول المخوّل"). ويجب أن تكون أهداف الاستراتيجية متوافقة مع المتطلبات التشريعية والتنظيمية ذات العلاقة.',
                     'high'),
                    ('1-1-2',
                     'Strategy Implementation Roadmap',
                     'خارطة تنفيذ الاستراتيجية',
                     'The entity shall execute an action plan to apply the cybersecurity strategy.',
                     'يجب على الجهة تنفيذ خطة عمل لتطبيق استراتيجية الأمن السيبراني.',
                     'high'),
                    ('1-1-3',
                     'Periodic Strategy Review',
                     'المراجعة الدورية للاستراتيجية',
                     'The cybersecurity strategy shall be reviewed at planned intervals (or in case of changes to the relevant legislative and regulatory requirements).',
                     'يجب مراجعة استراتيجية الأمن السيبراني على فترات مخططة (أو في حالة التغييرات في المتطلبات التشريعية والتنظيمية ذات العلاقة).',
                     'high'),
                ],
            },
            # ── 1-2 ──────────────────────────────────────────────────────
            {
                'code': '1-2',
                'name_en': 'Cybersecurity Management',
                'name_ar': 'إدارة الأمن السيبراني',
                'order': 2,
                'controls': [
                    ('1-2-1',
                     'Cybersecurity Department Establishment',
                     'إنشاء إدارة الأمن السيبراني',
                     'A department for cybersecurity shall be established within the entity. This department shall be independent from the Information Technology and Communications Department (As per High Order No. 37140, dated 14/08/1438H.). It is recommended that the Cybersecurity Department reports directly to the head of the entity or his/her delegate while ensuring that this does not result in a conflict of interests.',
                     'يجب إنشاء إدارة للأمن السيبراني داخل الجهة. ويجب أن تكون هذه الإدارة مستقلة عن إدارة تقنية المعلومات والاتصالات (وفقاً للأمر السامي رقم 37140 وتاريخ 14/08/1438هـ). ويُوصى بأن ترفع إدارة الأمن السيبراني تقاريرها مباشرة إلى رئيس الجهة أو من ينيبه مع ضمان عدم تعارض المصالح.',
                     'high'),
                    ('1-2-2',
                     'Cybersecurity Staffing Requirements',
                     'متطلبات التوظيف في الأمن السيبراني',
                     'All cybersecurity positions shall be filled out with full-time and qualified Saudi cybersecurity professionals.',
                     'يجب شغل جميع وظائف الأمن السيبراني بمتخصصين سعوديين مؤهلين ومتفرغين في مجال الأمن السيبراني.',
                     'high'),
                    ('1-2-3',
                     'Cybersecurity Supervisory Committee',
                     'لجنة الإشراف على الأمن السيبراني',
                     'A cybersecurity supervisory committee shall be established pursuant to the instruction of the entity\'s Authorized Official to ensure compliance with, support for, and monitoring of the implementation of the cybersecurity programs and regulations. The committee\'s members, responsibilities, and governance framework shall be identified, documented, and approved. The committee shall include the head of the cybersecurity department as a member. It is recommended that the committee reports directly to the head of the entity or his/her delegate while ensuring that this does not result in a conflict of interests.',
                     'يجب إنشاء لجنة إشرافية للأمن السيبراني بتوجيه من المسؤول المخوّل بالجهة لضمان الامتثال والدعم ومراقبة تنفيذ برامج وأنظمة الأمن السيبراني. ويجب تحديد أعضاء اللجنة ومسؤولياتها وإطار حوكمتها وتوثيقها واعتمادها. ويجب أن تضم اللجنة رئيس إدارة الأمن السيبراني كعضو.',
                     'high'),
                ],
            },
            # ── 1-3 ──────────────────────────────────────────────────────
            {
                'code': '1-3',
                'name_en': 'Cybersecurity Policies and Procedures',
                'name_ar': 'سياسات وإجراءات الأمن السيبراني',
                'order': 3,
                'controls': [
                    ('1-3-1',
                     'Cybersecurity Policies Documentation',
                     'توثيق سياسات الأمن السيبراني',
                     'The cybersecurity department of the entity shall identify and document cybersecurity policies and procedures, including the cybersecurity controls and requirements, and have them approved by the entity\'s Authorized Official, and communicate them to the relevant personnel and parties inside the entity.',
                     'يجب على إدارة الأمن السيبراني بالجهة تحديد وتوثيق سياسات وإجراءات الأمن السيبراني بما في ذلك الضوابط والمتطلبات واعتمادها من المسؤول المخوّل وتعميمها على الجهات والأشخاص المعنيين داخل الجهة.',
                     'high'),
                    ('1-3-2',
                     'Cybersecurity Policies Implementation',
                     'تطبيق سياسات الأمن السيبراني',
                     'The cybersecurity department shall ensure that the cybersecurity policies and procedures, including the relevant controls and requirements, are implemented at the entity.',
                     'يجب على إدارة الأمن السيبراني ضمان تطبيق سياسات وإجراءات الأمن السيبراني بما في ذلك الضوابط والمتطلبات ذات العلاقة في الجهة.',
                     'high'),
                    ('1-3-3',
                     'Technical Security Standards',
                     'المعايير الأمنية التقنية',
                     'The cybersecurity policies and procedures shall be supported by technical security standards (e.g. technical security standards for firewall, databases, operating systems, etc.).',
                     'يجب أن تكون سياسات وإجراءات الأمن السيبراني مدعومة بمعايير أمنية تقنية (مثل المعايير الأمنية التقنية لجدران الحماية وقواعد البيانات وأنظمة التشغيل وغيرها).',
                     'medium'),
                    ('1-3-4',
                     'Policies Periodic Review',
                     'المراجعة الدورية للسياسات',
                     'The cybersecurity policies and procedures shall be reviewed and updated at planned intervals (or in case of changes to the relevant legislative and regulatory requirements and standards). Changes shall be documented and approved.',
                     'يجب مراجعة وتحديث سياسات وإجراءات الأمن السيبراني على فترات مخططة (أو في حالة التغييرات في المتطلبات التشريعية والتنظيمية والمعايير ذات العلاقة). ويجب توثيق التغييرات واعتمادها.',
                     'medium'),
                ],
            },
            # ── 1-4 ──────────────────────────────────────────────────────
            {
                'code': '1-4',
                'name_en': 'Cybersecurity Roles and Responsibilities',
                'name_ar': 'أدوار ومسؤوليات الأمن السيبراني',
                'order': 4,
                'controls': [
                    ('1-4-1',
                     'Roles and Responsibilities Definition',
                     'تحديد الأدوار والمسؤوليات',
                     'The Authorized Official shall identify, document, and approve the governance organizational structure, roles, and responsibilities of the entity\'s cybersecurity, and assign the persons concerned therewith. The necessary support shall be provided for the implementation thereof while ensuring that this does not result in a conflict of interests.',
                     'يجب على المسؤول المخوّل تحديد وتوثيق واعتماد الهيكل التنظيمي للحوكمة والأدوار والمسؤوليات الخاصة بالأمن السيبراني للجهة وتعيين الأشخاص المعنيين بها. ويجب توفير الدعم اللازم للتنفيذ مع ضمان عدم تعارض المصالح.',
                     'high'),
                    ('1-4-2',
                     'Roles Periodic Review',
                     'المراجعة الدورية للأدوار',
                     'The cybersecurity roles and responsibilities within the entity shall be reviewed and updated at planned intervals (or in case of changes to the relevant legislative and regulatory requirements).',
                     'يجب مراجعة وتحديث أدوار ومسؤوليات الأمن السيبراني داخل الجهة على فترات مخططة (أو في حالة التغييرات في المتطلبات التشريعية والتنظيمية ذات العلاقة).',
                     'medium'),
                ],
            },
            # ── 1-5 ──────────────────────────────────────────────────────
            {
                'code': '1-5',
                'name_en': 'Cybersecurity Risk Management',
                'name_ar': 'إدارة مخاطر الأمن السيبراني',
                'order': 5,
                'controls': [
                    ('1-5-1',
                     'Risk Management Methodology Definition',
                     'تحديد منهجية إدارة المخاطر',
                     'The cybersecurity department of the entity shall identify, document, and approve the cybersecurity risk management methodology and procedures within the entity, in accordance with considerations of confidentiality, and the integrity and availability of information and technology assets.',
                     'يجب على إدارة الأمن السيبراني بالجهة تحديد وتوثيق واعتماد منهجية وإجراءات إدارة مخاطر الأمن السيبراني داخل الجهة وفقاً لاعتبارات السرية وسلامة وتوافر أصول المعلومات والتقنية.',
                     'high'),
                    ('1-5-2',
                     'Risk Management Implementation',
                     'تطبيق إدارة المخاطر',
                     'The cybersecurity department shall implement the cybersecurity risk management methodology and procedures within the entity.',
                     'يجب على إدارة الأمن السيبراني تطبيق منهجية وإجراءات إدارة مخاطر الأمن السيبراني داخل الجهة.',
                     'high'),
                    ('1-5-3',
                     'Risk Assessment Implementation',
                     'تنفيذ تقييم المخاطر',
                     'The cybersecurity risk assessment procedures shall be implemented at least in the following cases: 1.5.3.1 At early stage of technology projects. 1.5.3.2 Before making major changes to technology infrastructure. 1.5.3.3 During planning to obtain third party services. 1.5.3.4 During planning and before the release of new technology services and products.',
                     'يجب تطبيق إجراءات تقييم مخاطر الأمن السيبراني على الأقل في الحالات التالية: في المراحل المبكرة للمشاريع التقنية، وقبل إجراء تغييرات جوهرية على البنية التحتية التقنية، وأثناء التخطيط للحصول على خدمات أطراف ثالثة، وأثناء التخطيط وقبل إطلاق خدمات ومنتجات تقنية جديدة.',
                     'high'),
                    ('1-5-4',
                     'Risk Management Periodic Review',
                     'المراجعة الدورية لإدارة المخاطر',
                     'The cybersecurity risk management methodology and procedures shall be reviewed and updated at planned intervals (or in case of changes to the relevant legislative and regulatory requirements and standards). Changes shall be documented and approved.',
                     'يجب مراجعة وتحديث منهجية وإجراءات إدارة مخاطر الأمن السيبراني على فترات مخططة. ويجب توثيق التغييرات واعتمادها.',
                     'medium'),
                ],
            },
            # ── 1-6 ──────────────────────────────────────────────────────
            {
                'code': '1-6',
                'name_en': 'Cybersecurity in Project Management',
                'name_ar': 'الأمن السيبراني في إدارة المشاريع',
                'order': 6,
                'controls': [
                    ('1-6-1',
                     'Project Management Cybersecurity Integration',
                     'دمج الأمن السيبراني في إدارة المشاريع',
                     'Cybersecurity requirements shall be included in the project management methodology and procedures and in the information and technology asset change management within the entity to ensure identifying and managing cybersecurity risks as part of the technology project lifecycle. The cybersecurity requirements shall be a key part of the requirements for technology projects.',
                     'يجب تضمين متطلبات الأمن السيبراني في منهجية وإجراءات إدارة المشاريع وفي إدارة تغيير أصول المعلومات والتقنية داخل الجهة لضمان تحديد وإدارة مخاطر الأمن السيبراني كجزء من دورة حياة المشاريع التقنية.',
                     'high'),
                    ('1-6-2',
                     'Project Change Management Requirements',
                     'متطلبات إدارة تغيير المشاريع',
                     'The cybersecurity requirements for project management and information and technology asset changes within the entity shall include the following as a minimum: 1.6.2.1 Vulnerability assessment and remediation. 1.6.2.2 Reviewing secure configuration and hardening and updates packages before launching projects and changes.',
                     'يجب أن تتضمن متطلبات الأمن السيبراني لإدارة المشاريع وتغييرات أصول المعلومات والتقنية كحد أدنى: تقييم ومعالجة الثغرات، ومراجعة التكوين الآمن والتقسية وحزم التحديثات قبل إطلاق المشاريع والتغييرات.',
                     'high'),
                    ('1-6-3',
                     'Software Development Security Requirements',
                     'متطلبات أمن تطوير البرمجيات',
                     'The cybersecurity requirements for software and application development projects within the entity shall include the following as a minimum: 1.6.3.1 Using the secure coding standards. 1.6.3.2 Using trusted and licensed sources for software development tools and libraries. 1.6.3.3 Conducting compliance test for software against the cybersecurity requirements within the entity. 1.6.3.4 Secure integration between applications. 1.6.3.5 Reviewing secure configuration and hardening and updates packages before launching software products.',
                     'يجب أن تتضمن متطلبات الأمن السيبراني لمشاريع تطوير البرمجيات والتطبيقات كحد أدنى: استخدام معايير البرمجة الآمنة، واستخدام مصادر موثوقة ومرخصة لأدوات ومكتبات التطوير، وإجراء اختبار امتثال البرمجيات، والتكامل الآمن بين التطبيقات، ومراجعة التكوين الآمن قبل إطلاق المنتجات.',
                     'high'),
                    ('1-6-4',
                     'Project Security Periodic Review',
                     'المراجعة الدورية لأمن المشاريع',
                     'The cybersecurity requirements for project management within the entity shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة المشاريع داخل الجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 1-7 ──────────────────────────────────────────────────────
            {
                'code': '1-7',
                'name_en': 'Compliance with Cybersecurity Standards',
                'name_ar': 'الالتزام بمعايير الأمن السيبراني',
                'order': 7,
                'controls': [
                    ('1-7-1',
                     'International Agreements Compliance',
                     'الالتزام بالاتفاقيات الدولية',
                     'If there are nationally approved international agreements or commitments that include cybersecurity requirements, the entity shall identify and comply with these requirements.',
                     'إذا كانت هناك اتفاقيات أو التزامات دولية معتمدة وطنياً تتضمن متطلبات للأمن السيبراني، فيجب على الجهة تحديد هذه المتطلبات والالتزام بها.',
                     'medium'),
                ],
            },
            # ── 1-8 ──────────────────────────────────────────────────────
            {
                'code': '1-8',
                'name_en': 'Cybersecurity Periodical Assessment and Audit',
                'name_ar': 'التقييم والتدقيق الدوري للأمن السيبراني',
                'order': 8,
                'controls': [
                    ('1-8-1',
                     'Internal Cybersecurity Review',
                     'المراجعة الداخلية للأمن السيبراني',
                     'The cybersecurity department of the entity shall periodically review the implementation of cybersecurity controls by the entity.',
                     'يجب على إدارة الأمن السيبراني بالجهة مراجعة تطبيق ضوابط الأمن السيبراني من قبل الجهة بشكل دوري.',
                     'high'),
                    ('1-8-2',
                     'Independent Cybersecurity Audit',
                     'التدقيق المستقل للأمن السيبراني',
                     'The implementation of cybersecurity controls by the entity shall be reviewed and audited by parties other than the cybersecurity department at the entity, provided that the audit and review are to be conducted independently while considering the principle of conflict of interest, as per the Generally Accepted Auditing Standards (GAAS) and the relevant legislative and regulatory requirements.',
                     'يجب مراجعة وتدقيق تطبيق ضوابط الأمن السيبراني من قبل أطراف أخرى غير إدارة الأمن السيبراني بالجهة، على أن يتم التدقيق والمراجعة بشكل مستقل مع مراعاة مبدأ تعارض المصالح وفقاً لمعايير التدقيق المقبولة عموماً والمتطلبات التشريعية والتنظيمية.',
                     'high'),
                    ('1-8-3',
                     'Audit Results Documentation',
                     'توثيق نتائج التدقيق',
                     'The results of cybersecurity audits and reviews shall be documented and presented to the cybersecurity supervisory committee and the Authorized Official. Results shall include the audit and review scope, observations, recommendations, corrective actions, and remediation plans.',
                     'يجب توثيق نتائج عمليات تدقيق ومراجعة الأمن السيبراني وتقديمها للجنة الإشرافية للأمن السيبراني والمسؤول المخوّل. ويجب أن تشمل النتائج نطاق التدقيق والمراجعة والملاحظات والتوصيات والإجراءات التصحيحية وخطط المعالجة.',
                     'high'),
                ],
            },
            # ── 1-9 ──────────────────────────────────────────────────────
            {
                'code': '1-9',
                'name_en': 'Cybersecurity in Human Resources',
                'name_ar': 'الأمن السيبراني في الموارد البشرية',
                'order': 9,
                'controls': [
                    ('1-9-1',
                     'Personnel Requirements Definition',
                     'تحديد متطلبات الموظفين',
                     'Cybersecurity requirements for personnel of the entity shall be identified, documented, and approved prior to, during, and upon the end or termination of their employment.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لموظفي الجهة قبل وأثناء وعند انتهاء أو إنهاء علاقة العمل.',
                     'high'),
                    ('1-9-2',
                     'Personnel Requirements Implementation',
                     'تطبيق متطلبات الموظفين',
                     'Cybersecurity requirements for personnel of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لموظفي الجهة.',
                     'high'),
                    ('1-9-3',
                     'Pre-Employment Requirements',
                     'متطلبات ما قبل التوظيف',
                     'Cybersecurity requirements prior to the commencement of the employment relationship between personnel and the entity shall include the following as a minimum: 1.9.3.1 Incorporating the personnel\'s cybersecurity responsibilities clauses and non-disclosure clauses in their employment contracts with the entity (including during and after employment end/termination with the entity). 1.9.3.2 Conducting screening or vetting for personnel in cybersecurity positions and technical positions with critical and privileged powers.',
                     'يجب أن تتضمن متطلبات الأمن السيبراني قبل بدء علاقة العمل كحد أدنى: تضمين بنود مسؤوليات الأمن السيبراني وبنود عدم الإفصاح في عقود العمل (بما في ذلك أثناء وبعد انتهاء العمل)، وإجراء الفحص والتدقيق للموظفين في وظائف الأمن السيبراني والوظائف التقنية ذات الصلاحيات الحرجة والمميزة.',
                     'high'),
                    ('1-9-4',
                     'During Employment Requirements',
                     'متطلبات أثناء التوظيف',
                     'Cybersecurity requirements for personnel during their employment relationship with the entity shall include the following as a minimum: 1.9.4.1 Cybersecurity awareness (during on-boarding and during employment). 1.9.4.2 Implementation and compliance with cybersecurity requirements, as per the entity\'s cybersecurity policies, procedures, and operations.',
                     'يجب أن تتضمن متطلبات الأمن السيبراني للموظفين أثناء فترة العمل كحد أدنى: التوعية بالأمن السيبراني (أثناء التهيئة وأثناء فترة العمل)، والتطبيق والالتزام بمتطلبات الأمن السيبراني وفقاً لسياسات وإجراءات وعمليات الأمن السيبراني بالجهة.',
                     'high'),
                    ('1-9-5',
                     'Employment Termination Requirements',
                     'متطلبات انتهاء التوظيف',
                     'The personnel\'s powers shall be reviewed and revoked immediately upon the end/termination of their employment with the entity.',
                     'يجب مراجعة وإلغاء صلاحيات الموظفين فوراً عند انتهاء أو إنهاء عملهم بالجهة.',
                     'high'),
                    ('1-9-6',
                     'Personnel Requirements Periodic Review',
                     'المراجعة الدورية لمتطلبات الموظفين',
                     'Cybersecurity requirements for personnel of the entity shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لموظفي الجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 1-10 ─────────────────────────────────────────────────────
            {
                'code': '1-10',
                'name_en': 'Cybersecurity Awareness and Training',
                'name_ar': 'التوعية والتدريب بالأمن السيبراني',
                'order': 10,
                'controls': [
                    ('1-10-1',
                     'Awareness Program Development',
                     'تطوير برنامج التوعية',
                     'A cybersecurity awareness program, delivered through multiple channels, shall be periodically developed and approved by the entity to strengthen the awareness about cybersecurity, cyber threats, and risks, and to build a positive cybersecurity awareness culture.',
                     'يجب تطوير واعتماد برنامج للتوعية بالأمن السيبراني بشكل دوري يُقدم عبر قنوات متعددة لتعزيز الوعي بالأمن السيبراني والتهديدات والمخاطر السيبرانية وبناء ثقافة توعوية إيجابية.',
                     'high'),
                    ('1-10-2',
                     'Awareness Program Implementation',
                     'تنفيذ برنامج التوعية',
                     'The approved cybersecurity awareness program shall be implemented within the entity.',
                     'يجب تنفيذ برنامج التوعية بالأمن السيبراني المعتمد داخل الجهة.',
                     'high'),
                    ('1-10-3',
                     'Awareness Program Content',
                     'محتوى برنامج التوعية',
                     'The cybersecurity awareness program shall include how to protect the entity against the most important and latest cyber risks and threats, including: 1.10.3.1 Secure handling of email services, especially phishing emails. 1.10.3.2 Secure handling of mobile devices and storage media. 1.10.3.3 Secure Internet browsing. 1.10.3.4 Secure usage of social media.',
                     'يجب أن يتضمن برنامج التوعية كيفية حماية الجهة من أهم وأحدث المخاطر والتهديدات السيبرانية بما في ذلك: التعامل الآمن مع خدمات البريد الإلكتروني وخاصة رسائل التصيد، والتعامل الآمن مع الأجهزة المحمولة ووسائط التخزين، والتصفح الآمن للإنترنت، والاستخدام الآمن لوسائل التواصل الاجتماعي.',
                     'high'),
                    ('1-10-4',
                     'Specialized Cybersecurity Training',
                     'التدريب المتخصص في الأمن السيبراني',
                     'Specialized skills and necessary training shall be provided to personnel in positions that are linked directly to cybersecurity within the entity. Such skills and training shall be classified in line with their cybersecurity responsibilities, including: 1.10.4.1 Cybersecurity department personnel. 1.10.4.2 Personnel working on software/application development and those working on information and technology assets of the entity. 1.10.4.3 Executive and supervisory positions.',
                     'يجب توفير المهارات المتخصصة والتدريب اللازم للموظفين في المناصب المرتبطة مباشرة بالأمن السيبراني داخل الجهة. ويجب تصنيف هذه المهارات والتدريب بما يتوافق مع مسؤولياتهم في الأمن السيبراني بما في ذلك: موظفو إدارة الأمن السيبراني، والموظفون العاملون في تطوير البرمجيات/التطبيقات وأصول المعلومات والتقنية، والمناصب التنفيذية والإشرافية.',
                     'high'),
                    ('1-10-5',
                     'Awareness Program Periodic Review',
                     'المراجعة الدورية لبرنامج التوعية',
                     'The implementation of cybersecurity awareness program within the entity shall be periodically reviewed.',
                     'يجب مراجعة تنفيذ برنامج التوعية بالأمن السيبراني داخل الجهة بشكل دوري.',
                     'medium'),
                ],
            },
        ],
    },

    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 2 — Cybersecurity Defense  |  تعزيز الأمن السيبراني
    # ══════════════════════════════════════════════════════════════════════
    {
        'code': '2',
        'name_en': 'Cybersecurity Defense',
        'name_ar': 'تعزيز الأمن السيبراني',
        'order': 2,
        'subdomains': [
            # ── 2-1 ──────────────────────────────────────────────────────
            {
                'code': '2-1',
                'name_en': 'Asset Management',
                'name_ar': 'إدارة الأصول',
                'order': 1,
                'controls': [
                    ('2-1-1',
                     'Asset Management Requirements Definition',
                     'تحديد متطلبات إدارة الأصول',
                     'Cybersecurity requirements for managing information and technology assets of the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة أصول المعلومات والتقنية بالجهة.',
                     'high'),
                    ('2-1-2',
                     'Asset Management Implementation',
                     'تطبيق إدارة الأصول',
                     'Cybersecurity requirements for managing information and technology assets of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة أصول المعلومات والتقنية بالجهة.',
                     'high'),
                    ('2-1-3',
                     'Acceptable Use Policy Definition',
                     'تحديد سياسة الاستخدام المقبول',
                     'The policy of acceptable use of information and technology assets of the entity shall be identified, documented, approved, and communicated.',
                     'يجب تحديد وتوثيق واعتماد وتعميم سياسة الاستخدام المقبول لأصول المعلومات والتقنية بالجهة.',
                     'high'),
                    ('2-1-4',
                     'Acceptable Use Policy Implementation',
                     'تطبيق سياسة الاستخدام المقبول',
                     'The policy of acceptable use of information and technology assets of the entity shall be implemented.',
                     'يجب تطبيق سياسة الاستخدام المقبول لأصول المعلومات والتقنية بالجهة.',
                     'high'),
                    ('2-1-5',
                     'Asset Classification and Labeling',
                     'تصنيف الأصول ووسمها',
                     'Information and technology assets of the entity shall be classified, labeled, and handled as per the relevant legislative and regulatory requirements.',
                     'يجب تصنيف ووسم والتعامل مع أصول المعلومات والتقنية بالجهة وفقاً للمتطلبات التشريعية والتنظيمية ذات العلاقة.',
                     'high'),
                    ('2-1-6',
                     'Asset Management Periodic Review',
                     'المراجعة الدورية لإدارة الأصول',
                     'Cybersecurity requirements for managing information and technology assets of the entity shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة أصول المعلومات والتقنية بالجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-2 ──────────────────────────────────────────────────────
            {
                'code': '2-2',
                'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة الهوية والوصول',
                'order': 2,
                'controls': [
                    ('2-2-1',
                     'IAM Requirements Definition',
                     'تحديد متطلبات إدارة الهوية والوصول',
                     'Cybersecurity requirements for identity and access management of the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة الهوية والوصول بالجهة.',
                     'high'),
                    ('2-2-2',
                     'IAM Implementation',
                     'تطبيق إدارة الهوية والوصول',
                     'Cybersecurity requirements for identity and access management of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة الهوية والوصول بالجهة.',
                     'high'),
                    ('2-2-3',
                     'IAM Minimum Requirements',
                     'الحد الأدنى لمتطلبات إدارة الهوية والوصول',
                     'Cybersecurity requirements for identity and access management of the entity shall include the following as a minimum: 2.2.3.1 Single-factor authentication based on username and password. 2.2.3.2 Multi-factor authentication, and defining the suitable authentication factors and their numbers as well as the suitable authentication techniques based on the result of impact assessment of authentication failure and bypass for remote access and for privileged accounts. 2.2.3.3 User authorization based on identity and access control principles (Need-to-Know and Need-to-Use principle, Least Privilege principle, and Segregation of Duties principle). 2.2.3.4 Privileged access management. 2.2.3.5 Periodic review of identities and access rights.',
                     'يجب أن تتضمن متطلبات إدارة الهوية والوصول كحد أدنى: المصادقة أحادية العامل بناءً على اسم المستخدم وكلمة المرور، والمصادقة متعددة العوامل مع تحديد عوامل المصادقة المناسبة، وتفويض المستخدم بناءً على مبادئ التحكم في الوصول (مبدأ الحاجة للمعرفة ومبدأ أقل الصلاحيات ومبدأ الفصل بين المهام)، وإدارة الوصول المميز، والمراجعة الدورية للهويات وحقوق الوصول.',
                     'high'),
                    ('2-2-4',
                     'IAM Periodic Review',
                     'المراجعة الدورية لإدارة الهوية والوصول',
                     'The implementation of cybersecurity requirements for identity and access management of the entity shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات الأمن السيبراني لإدارة الهوية والوصول بالجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-3 ──────────────────────────────────────────────────────
            {
                'code': '2-3',
                'name_en': 'Information System and Processing Facilities Protection',
                'name_ar': 'حماية أنظمة المعلومات ومرافق المعالجة',
                'order': 3,
                'controls': [
                    ('2-3-1',
                     'System Protection Requirements Definition',
                     'تحديد متطلبات حماية الأنظمة',
                     'Cybersecurity requirements for protection of information system and processing facilities of the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لحماية أنظمة المعلومات ومرافق المعالجة بالجهة.',
                     'high'),
                    ('2-3-2',
                     'System Protection Implementation',
                     'تطبيق حماية الأنظمة',
                     'Cybersecurity requirements for protection of information systems and processing facilities of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية أنظمة المعلومات ومرافق المعالجة بالجهة.',
                     'high'),
                    ('2-3-3',
                     'System Protection Minimum Requirements',
                     'الحد الأدنى لمتطلبات حماية الأنظمة',
                     'Cybersecurity requirements for protection of information systems and processing facilities of the entity shall include the following as a minimum: 2.3.3.1 Protection from viruses, suspicious programs and activities, and malware on workstations and servers, using modern and advanced protection technologies and mechanisms, and securely managing them. 2.3.3.2 Strict restriction on the use of external storage media and their security. 2.3.3.3 Patch management for systems, applications, and devices. 2.3.3.4 Centralized clock synchronization with an accurate and trusted source, such as sources provided by the Saudi Standards, Metrology and Quality Organization (SASO).',
                     'يجب أن تتضمن متطلبات حماية أنظمة المعلومات ومرافق المعالجة كحد أدنى: الحماية من الفيروسات والبرامج والأنشطة المشبوهة والبرمجيات الضارة باستخدام تقنيات وآليات حماية حديثة ومتقدمة، والتقييد الصارم لاستخدام وسائط التخزين الخارجية، وإدارة التصحيحات للأنظمة والتطبيقات والأجهزة، ومزامنة الساعة المركزية مع مصدر دقيق وموثوق.',
                     'high'),
                    ('2-3-4',
                     'System Protection Periodic Review',
                     'المراجعة الدورية لحماية الأنظمة',
                     'The implementation of cybersecurity requirements for protection of the information system and processing facilities of the entity shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات حماية أنظمة المعلومات ومرافق المعالجة بالجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-4 ──────────────────────────────────────────────────────
            {
                'code': '2-4',
                'name_en': 'Email Protection',
                'name_ar': 'حماية البريد الإلكتروني',
                'order': 4,
                'controls': [
                    ('2-4-1',
                     'Email Protection Requirements Definition',
                     'تحديد متطلبات حماية البريد الإلكتروني',
                     'Cybersecurity requirements for protection of the email service of the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لحماية خدمة البريد الإلكتروني بالجهة.',
                     'high'),
                    ('2-4-2',
                     'Email Protection Implementation',
                     'تطبيق حماية البريد الإلكتروني',
                     'Cybersecurity requirements for protection of email service of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية خدمة البريد الإلكتروني بالجهة.',
                     'high'),
                    ('2-4-3',
                     'Email Protection Minimum Requirements',
                     'الحد الأدنى لمتطلبات حماية البريد الإلكتروني',
                     'Cybersecurity requirements for protection of the email service of the entity shall include the following as a minimum: 2.4.3.1 Analyzing and filtering email messages (specifically phishing emails and spam emails) using modern and advanced email protection techniques and mechanisms. 2.4.3.2 Multi-factor authentication, and defining the suitable authentication factors and their numbers as well as the suitable authentication techniques based on the result of impact assessment of authentication failure and bypass for remote and webmail access. 2.4.3.3 Email archiving and backup. 2.4.3.4 Secure management and protection against Advanced Persistent Threats (APT), which normally utilize zero-day malware and viruses. 2.4.3.5 Validation of the entity\'s email service domains by using Sender Policy Framework (SPF), Domain Keys Identified Mail (DKIM), and Domain Message Authentication Reporting and Conformance (DMARC).',
                     'يجب أن تتضمن متطلبات حماية البريد الإلكتروني كحد أدنى: تحليل وتصفية رسائل البريد الإلكتروني باستخدام تقنيات حماية حديثة ومتقدمة، والمصادقة متعددة العوامل للوصول عن بعد وعبر الويب، وأرشفة البريد الإلكتروني والنسخ الاحتياطي، والحماية من التهديدات المتقدمة المستمرة (APT)، والتحقق من نطاقات البريد الإلكتروني باستخدام SPF وDKIM وDMARC.',
                     'high'),
                    ('2-4-4',
                     'Email Protection Periodic Review',
                     'المراجعة الدورية لحماية البريد الإلكتروني',
                     'The implementation of cybersecurity requirements for email service of the entity shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات حماية البريد الإلكتروني بالجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-5 ──────────────────────────────────────────────────────
            {
                'code': '2-5',
                'name_en': 'Network Security Management',
                'name_ar': 'إدارة أمن الشبكات',
                'order': 5,
                'controls': [
                    ('2-5-1',
                     'Network Security Requirements Definition',
                     'تحديد متطلبات أمن الشبكات',
                     'Cybersecurity requirements for the entity\'s network security management shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة أمن الشبكات بالجهة.',
                     'high'),
                    ('2-5-2',
                     'Network Security Implementation',
                     'تطبيق أمن الشبكات',
                     'Cybersecurity requirements for the entity\'s network security management shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة أمن الشبكات بالجهة.',
                     'high'),
                    ('2-5-3',
                     'Network Security Minimum Requirements',
                     'الحد الأدنى لمتطلبات أمن الشبكات',
                     'Cybersecurity requirements for the entity\'s network security management shall include the following as a minimum: 2.5.3.1 Logical or physical isolation and segmentation of network segments using firewall and defense-in-depth principle. 2.5.3.2 Isolation of production network from testing and development environment networks. 2.5.3.3 Secure browsing and internet connectivity. 2.5.3.4 Wireless network security and protection. 2.5.3.5 Restricting and managing network services, protocols, and ports. 2.5.3.6 Intrusion Prevention Systems (IPS). 2.5.3.7 Security of Domain Name Service (DNS). 2.5.3.8 Secure management and protection against Advanced Persistent Threats (APT). 2.5.3.9 Protecting against Distributed Denial of Service (DDoS) attacks.',
                     'يجب أن تتضمن متطلبات إدارة أمن الشبكات كحد أدنى: العزل والتقسيم المنطقي أو المادي لقطاعات الشبكة باستخدام جدار الحماية ومبدأ الدفاع في العمق، وعزل شبكة الإنتاج عن بيئات الاختبار والتطوير، والتصفح الآمن، وأمن الشبكات اللاسلكية، وتقييد وإدارة خدمات وبروتوكولات ومنافذ الشبكة، وأنظمة منع التسلل (IPS)، وأمن خدمة أسماء النطاقات (DNS)، والحماية من التهديدات المتقدمة المستمرة (APT)، والحماية من هجمات حجب الخدمة الموزعة (DDoS).',
                     'high'),
                    ('2-5-4',
                     'Network Security Periodic Review',
                     'المراجعة الدورية لأمن الشبكات',
                     'The implementation of cybersecurity requirements for the entity\'s network security management shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات إدارة أمن الشبكات بالجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-6 ──────────────────────────────────────────────────────
            {
                'code': '2-6',
                'name_en': 'Mobile Device Security',
                'name_ar': 'أمن الأجهزة المحمولة',
                'order': 6,
                'controls': [
                    ('2-6-1',
                     'Mobile Security Requirements Definition',
                     'تحديد متطلبات أمن الأجهزة المحمولة',
                     'Cybersecurity requirements for mobile devices and BYOD security when connected to the entity\'s network shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لأمن الأجهزة المحمولة وأجهزة BYOD عند الاتصال بشبكة الجهة.',
                     'high'),
                    ('2-6-2',
                     'Mobile Security Implementation',
                     'تطبيق أمن الأجهزة المحمولة',
                     'Cybersecurity requirements for mobile devices and BYOD security of the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لأمن الأجهزة المحمولة وBYOD بالجهة.',
                     'high'),
                    ('2-6-3',
                     'Mobile Security Minimum Requirements',
                     'الحد الأدنى لمتطلبات أمن الأجهزة المحمولة',
                     'Cybersecurity requirements for mobile devices and BYOD security shall include the following as a minimum: 2.6.3.1 Separation and encryption of the entity\'s data. 2.6.3.2 Controlled and restricted use. 2.6.3.3 Deletion of data on loss/termination. 2.6.3.4 Security awareness for users.',
                     'يجب أن تتضمن متطلبات أمن الأجهزة المحمولة وBYOD كحد أدنى: فصل وتشفير بيانات الجهة، والاستخدام المحكوم والمقيد، وحذف البيانات عند فقدان الجهاز أو انتهاء العمل، والتوعية الأمنية للمستخدمين.',
                     'high'),
                    ('2-6-4',
                     'Mobile Security Periodic Review',
                     'المراجعة الدورية لأمن الأجهزة المحمولة',
                     'The implementation of cybersecurity requirements for mobile devices and BYOD security shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات أمن الأجهزة المحمولة وBYOD بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-7 ──────────────────────────────────────────────────────
            {
                'code': '2-7',
                'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات',
                'order': 7,
                'controls': [
                    ('2-7-1',
                     'Data Protection Requirements Definition',
                     'تحديد متطلبات حماية البيانات',
                     'Cybersecurity requirements for protecting and handling data and information of the entity shall be identified, documented, and approved, as per the relevant legislative and regulatory requirements.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لحماية والتعامل مع بيانات ومعلومات الجهة وفقاً للمتطلبات التشريعية والتنظيمية ذات العلاقة.',
                     'high'),
                    ('2-7-2',
                     'Data Protection Implementation',
                     'تطبيق حماية البيانات',
                     'Cybersecurity requirements for protecting data and information of the entity shall be implemented, based on its classification level.',
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية بيانات ومعلومات الجهة بناءً على مستوى تصنيفها.',
                     'high'),
                    ('2-7-3',
                     'Data Protection Periodic Review',
                     'المراجعة الدورية لحماية البيانات',
                     'The implementation of cybersecurity requirements for protecting data and information shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات حماية بيانات ومعلومات الجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-8 ──────────────────────────────────────────────────────
            {
                'code': '2-8',
                'name_en': 'Cryptography',
                'name_ar': 'التشفير',
                'order': 8,
                'controls': [
                    ('2-8-1',
                     'Cryptography Requirements Definition',
                     'تحديد متطلبات التشفير',
                     'Cybersecurity requirements for cryptography within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني للتشفير داخل الجهة.',
                     'high'),
                    ('2-8-2',
                     'Cryptography Implementation',
                     'تطبيق التشفير',
                     'Cybersecurity requirements for cryptography within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني للتشفير داخل الجهة.',
                     'high'),
                    ('2-8-3',
                     'Cryptography Minimum Requirements',
                     'الحد الأدنى لمتطلبات التشفير',
                     'Cybersecurity requirements for cryptography shall include at least the requirements in the National Cryptographic Standards, published by NCA: 2.8.3.1 Approved cryptographic systems and solutions standards. 2.8.3.2 Secure management of cryptographic keys during their lifecycles. 2.8.3.3 Encryption of data in-transit and at-rest.',
                     'يجب أن تتضمن متطلبات التشفير على الأقل متطلبات المعايير الوطنية للتشفير الصادرة عن الهيئة الوطنية للأمن السيبراني، بما في ذلك: معايير أنظمة وحلول التشفير المعتمدة، والإدارة الآمنة لمفاتيح التشفير خلال دورة حياتها، وتشفير البيانات أثناء النقل والتخزين.',
                     'high'),
                    ('2-8-4',
                     'Cryptography Periodic Review',
                     'المراجعة الدورية للتشفير',
                     'The implementation of cybersecurity requirements for cryptography shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات التشفير داخل الجهة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-9 ──────────────────────────────────────────────────────
            {
                'code': '2-9',
                'name_en': 'Backup and Recovery',
                'name_ar': 'النسخ الاحتياطي والاستعادة',
                'order': 9,
                'controls': [
                    ('2-9-1',
                     'Backup Requirements Definition',
                     'تحديد متطلبات النسخ الاحتياطي',
                     'Cybersecurity requirements for backup and recovery management within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة النسخ الاحتياطي والاستعادة داخل الجهة.',
                     'high'),
                    ('2-9-2',
                     'Backup Implementation',
                     'تطبيق النسخ الاحتياطي',
                     'Cybersecurity requirements for backup and recovery management within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة النسخ الاحتياطي والاستعادة داخل الجهة.',
                     'high'),
                    ('2-9-3',
                     'Backup Minimum Requirements',
                     'الحد الأدنى لمتطلبات النسخ الاحتياطي',
                     'Cybersecurity requirements for backup and recovery management shall include the following as a minimum: 2.9.3.1 Scope of backups to cover critical technology and information assets. 2.9.3.2 Ability to perform quick recovery of data and systems after cybersecurity incidents. 2.9.3.3 Periodic testing for the effectiveness of backup recovery.',
                     'يجب أن تتضمن متطلبات النسخ الاحتياطي والاستعادة كحد أدنى: نطاق النسخ الاحتياطي ليشمل أصول المعلومات والتقنية الحرجة، والقدرة على الاستعادة السريعة بعد حوادث الأمن السيبراني، والاختبار الدوري لفعالية استعادة النسخ الاحتياطية.',
                     'high'),
                    ('2-9-4',
                     'Backup Periodic Review',
                     'المراجعة الدورية للنسخ الاحتياطي',
                     'The implementation of cybersecurity requirements for backup and recovery management shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات النسخ الاحتياطي والاستعادة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-10 ─────────────────────────────────────────────────────
            {
                'code': '2-10',
                'name_en': 'Vulnerability Management',
                'name_ar': 'إدارة الثغرات التقنية',
                'order': 10,
                'controls': [
                    ('2-10-1',
                     'Vulnerability Management Requirements Definition',
                     'تحديد متطلبات إدارة الثغرات',
                     'Cybersecurity requirements for technical vulnerabilities management within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة الثغرات التقنية داخل الجهة.',
                     'high'),
                    ('2-10-2',
                     'Vulnerability Management Implementation',
                     'تطبيق إدارة الثغرات',
                     'Cybersecurity requirements for technical vulnerabilities management within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة الثغرات التقنية داخل الجهة.',
                     'high'),
                    ('2-10-3',
                     'Vulnerability Management Minimum Requirements',
                     'الحد الأدنى لمتطلبات إدارة الثغرات',
                     'Cybersecurity requirements for technical vulnerabilities management shall include the following as a minimum: 2.10.3.1 Periodic vulnerabilities assessment and detection. 2.10.3.2 Vulnerabilities classification based on their severities. 2.10.3.3 Vulnerabilities remediation based on their classification and the associated cyber risks. 2.10.3.4 Patch management to remediate vulnerabilities. 2.10.3.5 Communication and subscription with trusted resources for new vulnerabilities.',
                     'يجب أن تتضمن متطلبات إدارة الثغرات التقنية كحد أدنى: التقييم والكشف الدوري عن الثغرات، وتصنيف الثغرات بناءً على خطورتها، ومعالجة الثغرات بناءً على تصنيفها، وإدارة التصحيحات، والتواصل مع مصادر موثوقة للثغرات الجديدة.',
                     'high'),
                    ('2-10-4',
                     'Vulnerability Management Periodic Review',
                     'المراجعة الدورية لإدارة الثغرات',
                     'The implementation of cybersecurity requirements for technical vulnerabilities management shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات إدارة الثغرات التقنية بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-11 ─────────────────────────────────────────────────────
            {
                'code': '2-11',
                'name_en': 'Penetration Testing',
                'name_ar': 'اختبار الاختراق',
                'order': 11,
                'controls': [
                    ('2-11-1',
                     'Penetration Testing Requirements Definition',
                     'تحديد متطلبات اختبار الاختراق',
                     'Cybersecurity requirements for penetration testing within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لاختبار الاختراق داخل الجهة.',
                     'high'),
                    ('2-11-2',
                     'Penetration Testing Implementation',
                     'تنفيذ اختبار الاختراق',
                     'Cybersecurity requirements for penetration testing within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لاختبار الاختراق داخل الجهة.',
                     'high'),
                    ('2-11-3',
                     'Penetration Testing Minimum Requirements',
                     'الحد الأدنى لمتطلبات اختبار الاختراق',
                     'Cybersecurity requirements for penetration testing shall include the following as a minimum: 2.11.3.1 Scope of penetration testing to include all externally provided services (via the Internet) and their technical components, including infrastructure, websites, web applications, smartphone and tablet applications, email, and remote access. 2.11.3.2 Conducting penetration tests periodically.',
                     'يجب أن تتضمن متطلبات اختبار الاختراق كحد أدنى: نطاق يشمل جميع الخدمات المقدمة خارجياً عبر الإنترنت ومكوناتها التقنية، وإجراء اختبارات الاختراق بشكل دوري.',
                     'high'),
                    ('2-11-4',
                     'Penetration Testing Periodic Review',
                     'المراجعة الدورية لاختبار الاختراق',
                     'The implementation of cybersecurity requirements for penetration testing shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات اختبار الاختراق بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-12 ─────────────────────────────────────────────────────
            {
                'code': '2-12',
                'name_en': 'Cybersecurity Event Logs and Monitoring',
                'name_ar': 'سجلات أحداث الأمن السيبراني والمراقبة',
                'order': 12,
                'controls': [
                    ('2-12-1',
                     'Event Logs Requirements Definition',
                     'تحديد متطلبات سجلات الأحداث',
                     'Cybersecurity requirements for cybersecurity event logs and monitoring management within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة سجلات أحداث الأمن السيبراني والمراقبة داخل الجهة.',
                     'high'),
                    ('2-12-2',
                     'Event Logs Implementation',
                     'تطبيق سجلات الأحداث',
                     'Cybersecurity requirements for cybersecurity event logs and monitoring management within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة سجلات أحداث الأمن السيبراني والمراقبة داخل الجهة.',
                     'high'),
                    ('2-12-3',
                     'Event Logs Minimum Requirements',
                     'الحد الأدنى لمتطلبات سجلات الأحداث',
                     'Cybersecurity requirements for event logs and monitoring shall include the following as a minimum: 2.12.3.1 Activation of cybersecurity event logs for critical information assets. 2.12.3.2 Activation for critical and privileged accounts and remote access events. 2.12.3.3 Identification of SIEM techniques. 2.12.3.4 Continuous monitoring. 2.12.3.5 Retention period of at least 12 months.',
                     'يجب أن تتضمن متطلبات سجلات الأحداث والمراقبة كحد أدنى: تفعيل السجلات لأصول المعلومات الحرجة، وتفعيلها للحسابات الحرجة والمميزة وأحداث الوصول عن بعد، وتحديد تقنيات SIEM، والمراقبة المستمرة، وفترة احتفاظ لا تقل عن 12 شهراً.',
                     'high'),
                    ('2-12-4',
                     'Event Logs Periodic Review',
                     'المراجعة الدورية لسجلات الأحداث',
                     'The implementation of cybersecurity requirements for event logs and monitoring shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات سجلات الأحداث والمراقبة بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-13 ─────────────────────────────────────────────────────
            {
                'code': '2-13',
                'name_en': 'Cybersecurity Incident and Threat Management',
                'name_ar': 'إدارة حوادث وتهديدات الأمن السيبراني',
                'order': 13,
                'controls': [
                    ('2-13-1',
                     'Incident Management Requirements Definition',
                     'تحديد متطلبات إدارة الحوادث',
                     'Requirements for cybersecurity incident and threat management within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات إدارة حوادث وتهديدات الأمن السيبراني داخل الجهة.',
                     'high'),
                    ('2-13-2',
                     'Incident Management Implementation',
                     'تطبيق إدارة الحوادث',
                     'Requirements for cybersecurity incident and threat management within the entity shall be implemented.',
                     'يجب تطبيق متطلبات إدارة حوادث وتهديدات الأمن السيبراني داخل الجهة.',
                     'high'),
                    ('2-13-3',
                     'Incident Management Minimum Requirements',
                     'الحد الأدنى لمتطلبات إدارة الحوادث',
                     'Requirements for incident and threat management shall include the following as a minimum: 2.13.3.1 Cybersecurity incident response plans and escalation procedures. 2.13.3.2 Cybersecurity incident classification. 2.13.3.3 Reporting cybersecurity incidents to the NCA. 2.13.3.4 Sharing threat intelligence with the NCA. 2.13.3.5 Collecting and handling threat intelligence feeds.',
                     'يجب أن تتضمن متطلبات إدارة الحوادث والتهديدات كحد أدنى: خطط الاستجابة لحوادث الأمن السيبراني وإجراءات التصعيد، وتصنيف الحوادث، والإبلاغ عن الحوادث للهيئة الوطنية للأمن السيبراني، ومشاركة معلومات التهديدات مع الهيئة، وجمع ومعالجة تغذيات معلومات التهديدات.',
                     'high'),
                    ('2-13-4',
                     'Incident Management Periodic Review',
                     'المراجعة الدورية لإدارة الحوادث',
                     'The implementation of cybersecurity requirements for incident and threat management shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات إدارة الحوادث والتهديدات بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-14 ─────────────────────────────────────────────────────
            {
                'code': '2-14',
                'name_en': 'Physical Security',
                'name_ar': 'الأمن المادي',
                'order': 14,
                'controls': [
                    ('2-14-1',
                     'Physical Security Requirements Definition',
                     'تحديد متطلبات الأمن المادي',
                     'Cybersecurity requirements for protection of information and technology assets of the entity against unauthorized physical access, loss, theft, and damage shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لحماية أصول المعلومات والتقنية بالجهة من الوصول المادي غير المصرح به والفقدان والسرقة والضرر.',
                     'high'),
                    ('2-14-2',
                     'Physical Security Implementation',
                     'تطبيق الأمن المادي',
                     'Cybersecurity requirements for protection against unauthorized physical access, loss, theft, and damage shall be implemented.',
                     'يجب تطبيق متطلبات حماية أصول المعلومات والتقنية من الوصول المادي غير المصرح به والفقدان والسرقة والضرر.',
                     'high'),
                    ('2-14-3',
                     'Physical Security Minimum Requirements',
                     'الحد الأدنى لمتطلبات الأمن المادي',
                     'Physical security requirements shall include the following as a minimum: 2.14.3.1 Authorized access to critical areas (data center, disaster recovery center, etc.). 2.14.3.2 Access and monitoring logs (CCTV). 2.14.3.3 Protection of access and monitoring log information. 2.14.3.4 Security of destruction and re-use of physical assets. 2.14.3.5 Security of devices and equipment inside and outside the entity.',
                     'يجب أن تتضمن متطلبات الأمن المادي كحد أدنى: الوصول المصرح به للمناطق الحرجة (مركز البيانات ومركز التعافي من الكوارث وغيرها)، وسجلات الوصول والمراقبة (CCTV)، وحماية معلومات السجلات، وأمن إتلاف وإعادة استخدام الأصول المادية، وأمن الأجهزة والمعدات داخل وخارج مرافق الجهة.',
                     'high'),
                    ('2-14-4',
                     'Physical Security Periodic Review',
                     'المراجعة الدورية للأمن المادي',
                     'Physical security requirements shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات الأمن المادي بشكل دوري.',
                     'medium'),
                ],
            },
            # ── 2-15 ─────────────────────────────────────────────────────
            {
                'code': '2-15',
                'name_en': 'Web Application Security',
                'name_ar': 'أمن تطبيقات الويب',
                'order': 15,
                'controls': [
                    ('2-15-1',
                     'Web App Security Requirements Definition',
                     'تحديد متطلبات أمن تطبيقات الويب',
                     'Cybersecurity requirements for protection of external web applications of the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لحماية تطبيقات الويب الخارجية بالجهة.',
                     'high'),
                    ('2-15-2',
                     'Web App Security Implementation',
                     'تطبيق أمن تطبيقات الويب',
                     'Cybersecurity requirements for protection of external web applications of the entity shall be implemented.',
                     'يجب تطبيق متطلبات حماية تطبيقات الويب الخارجية بالجهة.',
                     'high'),
                    ('2-15-3',
                     'Web App Security Minimum Requirements',
                     'الحد الأدنى لمتطلبات أمن تطبيقات الويب',
                     'Cybersecurity requirements for web applications shall include the following as a minimum: 2.15.3.1 Use of web application firewall. 2.15.3.2 Adoption of the multi-tier architecture principle. 2.15.3.3 Use of secure protocols (e.g. HTTPS). 2.15.3.4 Clarification of the secure usage policy for users. 2.15.3.5 User authentication with suitable factors defined based on impact assessment.',
                     'يجب أن تتضمن متطلبات حماية تطبيقات الويب كحد أدنى: استخدام جدار حماية تطبيقات الويب (WAF)، واعتماد مبدأ البنية متعددة الطبقات، واستخدام البروتوكولات الآمنة (HTTPS)، وتوضيح سياسة الاستخدام الآمن، ومصادقة المستخدمين مع تحديد عوامل المصادقة المناسبة.',
                     'high'),
                    ('2-15-4',
                     'Web App Security Periodic Review',
                     'المراجعة الدورية لأمن تطبيقات الويب',
                     'Cybersecurity requirements for protection of web applications shall be periodically reviewed.',
                     'يجب مراجعة تطبيق متطلبات حماية تطبيقات الويب بشكل دوري.',
                     'medium'),
                ],
            },
        ],
    },

    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 3 — Cybersecurity Resilience  |  صمود الأمن السيبراني
    # ══════════════════════════════════════════════════════════════════════
    # Phase 4 (Option A): 3-1-1 carried forward from the original seeder;
    # 3-1-2 / 3-1-3 / 3-1-4 descriptions are spec-verbatim from ECC_VERBATIM
    # (the auto-generated official ECC-2:2024 text). Short titles follow the
    # seeder's Def / Impl / Minimum / Review naming pattern.
    {
        'code': '3',
        'name_en': 'Cybersecurity Resilience',
        'name_ar': 'صمود الأمن السيبراني',
        'order': 3,
        'subdomains': [
            {
                'code': '3-1',
                'name_en': 'Business Continuity Management',
                'name_ar': 'إدارة استمرارية الأعمال',
                'order': 1,
                'controls': [
                    ('3-1-1',
                     'Business Continuity Requirements Definition',
                     'تحديد متطلبات استمرارية الأعمال',
                     'Cybersecurity requirements for business continuity management within the entity shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لإدارة استمرارية الأعمال داخل الجهة.',
                     'high'),
                    ('3-1-2',
                     'Business Continuity Requirements Implementation',
                     'تطبيق متطلبات استمرارية الأعمال',
                     'Cybersecurity requirements for business continuity management within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة استمرارية الأعمال في الجهة.',
                     'high'),
                    ('3-1-3',
                     'Business Continuity Minimum Requirements',
                     'الحد الأدنى لمتطلبات استمرارية الأعمال',
                     'Cybersecurity requirements for business continuity management within the entity shall include the following as a minimum:',
                     'يجب أن تتضمن متطلبات الأمن السيبراني لإدارة استمرارية الأعمال في الجهة ما يلي كحد أدنى:',
                     'high'),
                    ('3-1-4',
                     'Business Continuity Periodic Review',
                     'المراجعة الدورية لاستمرارية الأعمال',
                     'Cybersecurity requirements for business continuity management within the entity shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة استمرارية الأعمال في الجهة دورياً.',
                     'high'),
                ],
            },
        ],
    },

    # ══════════════════════════════════════════════════════════════════════
    # DOMAIN 4 — Third-Party & Cloud  |  أمن الأطراف الثالثة والحوسبة السحابية
    # ══════════════════════════════════════════════════════════════════════
    # Phase 4 (Option A): all 8 controls' EN + AR descriptions are
    # spec-verbatim from ECC_VERBATIM. Subdomain codes + names taken from
    # the frontend mock (ECC_DOMAINS); short titles derived to match the
    # seeder's existing Def / Impl / Minimum / Review naming pattern.
    {
        'code': '4',
        'name_en': 'Third-Party and Cloud Computing Cybersecurity',
        'name_ar': 'الأمن السيبراني للأطراف الثالثة والحوسبة السحابية',
        'order': 4,
        'subdomains': [
            {
                'code': '4-1',
                'name_en': 'Third-Party Cybersecurity',
                'name_ar': 'الأمن السيبراني للأطراف الثالثة',
                'order': 1,
                'controls': [
                    ('4-1-1',
                     'Third-Party Cybersecurity Requirements Definition',
                     'تحديد متطلبات الأمن السيبراني للأطراف الخارجية',
                     "Cybersecurity requirements for the entity's contracts and agreements with third parties shall be identified, documented, and approved.",
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لعقود الجهة واتفاقياتها مع الأطراف الخارجية.',
                     'high'),
                    ('4-1-2',
                     'Third-Party Contract Cybersecurity Minimum Requirements',
                     'الحد الأدنى لمتطلبات الأمن السيبراني لعقود الأطراف الخارجية',
                     "Cybersecurity requirements for contracts and agreements with third parties, e.g. Service Level Agreement (SLA), which, if impaired, may affect the entity's data or services shall include the following as a minimum:",
                     'يجب أن تتضمن متطلبات الأمن السيبراني لعقود الجهة واتفاقياتها مع الأطراف الخارجية، مثل اتفاقيات مستوى الخدمة (SLA)، التي قد يؤثر إخلالها على بيانات الجهة أو خدماتها، ما يلي كحد أدنى:',
                     'high'),
                    ('4-1-3',
                     'Third-Party Outsourcing Cybersecurity Minimum Requirements',
                     'الحد الأدنى لمتطلبات الأمن السيبراني لعقود الاستعانة بمصادر خارجية',
                     'Cybersecurity requirements for contracts and agreements with third parties providing IT or cybersecurity outsourcing or managed services shall include the following as a minimum:',
                     'يجب أن تتضمن متطلبات الأمن السيبراني لعقود الجهة واتفاقياتها مع الأطراف الخارجية المزودة لخدمات تقنية المعلومات أو الأمن السيبراني المُدارة أو المُستعان بمصادر خارجية، ما يلي كحد أدنى:',
                     'high'),
                    ('4-1-4',
                     'Third-Party Cybersecurity Periodic Review',
                     'المراجعة الدورية لمتطلبات الأمن السيبراني للأطراف الخارجية',
                     'Cybersecurity requirements for third parties shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني للأطراف الخارجية دورياً.',
                     'high'),
                ],
            },
            {
                'code': '4-2',
                'name_en': 'Cloud Computing and Hosting Cybersecurity',
                'name_ar': 'الأمن السيبراني للحوسبة السحابية والاستضافة',
                'order': 2,
                'controls': [
                    ('4-2-1',
                     'Cloud Computing Cybersecurity Requirements Definition',
                     'تحديد متطلبات الأمن السيبراني للحوسبة السحابية',
                     'Cybersecurity requirements for use of cloud computing and hosting services shall be identified, documented, and approved.',
                     'يجب تحديد وتوثيق واعتماد متطلبات الأمن السيبراني لاستخدام خدمات الحوسبة السحابية والاستضافة.',
                     'high'),
                    ('4-2-2',
                     'Cloud Computing Cybersecurity Requirements Implementation',
                     'تطبيق متطلبات الأمن السيبراني للحوسبة السحابية',
                     'Cybersecurity requirements for the cloud computing and hosting services within the entity shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لخدمات الحوسبة السحابية والاستضافة في الجهة.',
                     'high'),
                    ('4-2-3',
                     'Cloud Computing Cybersecurity Minimum Requirements',
                     'الحد الأدنى لمتطلبات الأمن السيبراني للحوسبة السحابية',
                     "In accordance with the relevant legislative and regulatory requirements, and in addition to the applicable controls in the Main Domains (1), (2), and (3) and Subdomain (4.1) that are necessary to protect the entity's data or services provided thereto, cybersecurity requirements for use of cloud computing and hosting services shall include the following as a minimum:",
                     'وفقاً للمتطلبات التشريعية والتنظيمية ذات العلاقة، وبالإضافة إلى الضوابط المنطبقة في المجالات الرئيسية (1) و(2) و(3) والمجال الفرعي (4-1) اللازمة لحماية بيانات الجهة أو الخدمات المقدمة لها، يجب أن تتضمن متطلبات الأمن السيبراني لاستخدام خدمات الحوسبة السحابية والاستضافة ما يلي كحد أدنى:',
                     'high'),
                    ('4-2-4',
                     'Cloud Computing Cybersecurity Periodic Review',
                     'المراجعة الدورية لمتطلبات الأمن السيبراني للحوسبة السحابية',
                     'Cybersecurity requirements for cloud computing and hosting services shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لخدمات الحوسبة السحابية والاستضافة دورياً.',
                     'high'),
                ],
            },
        ],
    },
]


# The placeholder marker is retained for tooling that wants to detect
# partial entries. After Phase 4 Option A, no entry in DOMAINS carries
# this prefix — the seeder is at 108 / 108 coverage. Kept exported in
# case future ECC seeders introduce placeholders again.
PLACEHOLDER_PREFIX = '[TODO: ECC-2024 control'


class Command(BaseCommand):
    help = 'Seed ECC-2:2024 compliance hierarchy (108 controls) into ComplianceControl model'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Plan only — print the seed plan + placeholder list, do not write to the DB.',
        )

    def handle(self, *args, **options):
        dry_run = options.get('dry_run', False)

        # ── Walk the in-memory DOMAINS structure to build the plan ──────────
        domains_with_data = 0
        total_subdomains = 0
        total_controls = 0
        placeholders = []
        for d in DOMAINS:
            if not d.get('subdomains'):
                continue
            domains_with_data += 1
            for sd in d['subdomains']:
                total_subdomains += 1
                for ctrl in sd['controls']:
                    code, name_en, *_ = ctrl
                    total_controls += 1
                    if name_en.startswith(PLACEHOLDER_PREFIX):
                        placeholders.append(code)

        # ── Print plan ──────────────────────────────────────────────────────
        mode = 'DRY-RUN' if dry_run else 'COMMIT'
        bar = '=' * 60
        self.stdout.write(bar)
        self.stdout.write(f'ECC-2:2024 seeder plan — mode: {mode}')
        self.stdout.write(bar)
        self.stdout.write(f'  Domains to create     : {domains_with_data}')
        self.stdout.write(f'  Subdomains to create  : {total_subdomains}')
        self.stdout.write(f'  Controls to create    : {total_controls}')
        self.stdout.write(f'  Placeholders included : {len(placeholders)}')
        if placeholders:
            self.stdout.write('  Placeholder codes:')
            for code in placeholders:
                self.stdout.write(f'    - {code}')

        if dry_run:
            self.stdout.write('')
            self.stdout.write('-' * 60)
            self.stdout.write('DRY-RUN: no DB writes performed.')
            self.stdout.write(
                'Re-run without --dry-run to delete the existing ECC '
                'ComplianceControl rows (if any) and write the plan above.'
            )
            return

        # ── COMMIT path ─────────────────────────────────────────────────────
        with transaction.atomic():
            # 1. Find or create the ECC framework
            fw, created = ComplianceFramework.objects.get_or_create(
                framework_type='NCA_ECC',
                defaults={
                    'name': 'ECC-2:2024',
                    'version': '2024',
                    'description': 'Essential Cybersecurity Controls — National Cybersecurity Authority (NCA) — Saudi Arabia',
                },
            )
            if created:
                self.stdout.write(f'  Created framework: {fw.name}')
            else:
                self.stdout.write(f'  Using framework: {fw.name} (id={fw.pk})')

            # 2. Delete existing data in correct order
            deleted_controls, _ = ComplianceControl.objects.filter(framework=fw).delete()
            self.stdout.write(f'  Deleted {deleted_controls} existing ComplianceControl records')
            deleted_subs, _ = ComplianceSubdomain.objects.filter(domain__framework=fw).delete()
            deleted_domains, _ = ComplianceDomain.objects.filter(framework=fw).delete()
            self.stdout.write(f'  Deleted {deleted_domains} domains / {deleted_subs} subdomains')

            # 3. Rebuild
            written_controls = 0
            written_subdomains = 0
            for domain_data in DOMAINS:
                if not domain_data.get('subdomains'):
                    continue

                domain = ComplianceDomain.objects.create(
                    framework=fw,
                    code=domain_data['code'],
                    name_en=domain_data['name_en'],
                    name_ar=domain_data['name_ar'],
                    order=domain_data['order'],
                )

                for sd_data in domain_data['subdomains']:
                    subdomain = ComplianceSubdomain.objects.create(
                        domain=domain,
                        code=sd_data['code'],
                        name_en=sd_data['name_en'],
                        name_ar=sd_data['name_ar'],
                        order=sd_data['order'],
                    )
                    written_subdomains += 1

                    for ctrl in sd_data['controls']:
                        code, name_en, name_ar, desc_en, desc_ar, priority = ctrl
                        ComplianceControl.objects.create(
                            subdomain=subdomain,
                            framework=fw,
                            code=code,
                            name_en=name_en,
                            name_ar=name_ar,
                            description_en=desc_en,
                            description_ar=desc_ar,
                            priority=priority,
                            compliance_status='not_compliant',
                        )
                        written_controls += 1

        self.stdout.write(self.style.SUCCESS(
            f'Done: {written_subdomains} subdomains, {written_controls} controls seeded.'
        ))
        if placeholders:
            self.stdout.write(self.style.WARNING(
                f'  {len(placeholders)} of {written_controls} controls are placeholders '
                f'awaiting Phase 5 spec lookup.'
            ))
