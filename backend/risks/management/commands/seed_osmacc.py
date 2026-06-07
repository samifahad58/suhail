"""
Management command: seed_osmacc

Seeds the NCA Organization's Social Media Accounts Cybersecurity Controls
(OSMACC v1.0) framework. Coexists with all other NCA frameworks — never
modifies them.

OSMACC has no Tier A/B classification — all controls are mandatory by default.
The classification_applicability JSONField is left null on every control.

English text is verbatim from the source, including any typographical
quirks ("Requirments", "activiation/activiate", "infromation", "associcated"
"repeate"). Do not "correct" them — preserve the source as written.

Usage:
    python manage.py seed_osmacc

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


# Each control tuple: (code, name_en, name_ar)

DOMAINS = [
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 1 — Cybersecurity Governance | حوكمة الأمن السيبراني
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '1', 'name_en': 'Cybersecurity Governance', 'name_ar': 'حوكمة الأمن السيبراني', 'order': 1,
        'subdomains': [
            {
                'code': '1-1', 'name_en': 'Cybersecurity Policies and Procedures',
                'name_ar': 'سياسات وإجراءات الأمن السيبراني', 'order': 1,
                'controls': [
                    ('1-1-1',
                     'Referring to control 1-3-1 in the ECC, cybersecurity policies and procedures must include the following:',
                     'بالرجوع إلى الضابط 1-3-1 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن سياسات وإجراءات الأمن السيبراني ما يلي:'),
                    ('1-1-1-1',
                     "Defining and documenting the cybersecurity requirements for organizations' social media accounts as part of the organization's cybersecurity policies.",
                     'تحديد وتوثيق متطلبات الأمن السيبراني الخاصة بحسابات التواصل الاجتماعي للجهة كجزء من سياسات الأمن السيبراني للجهة.'),
                ],
            },
            {
                'code': '1-2', 'name_en': 'Cybersecurity Risk Management',
                'name_ar': 'إدارة مخاطر الأمن السيبراني', 'order': 2,
                'controls': [
                    ('1-2-1',
                     'In addition to the controls within subdomain 1-5 in the ECC, requirements for cybersecurity risk management should include at least the following:',
                     'بالإضافة إلى الضوابط ضمن المكون الفرعي 1-5 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات إدارة مخاطر الأمن السيبراني كحد أدنى ما يلي:'),
                    ('1-2-1-1',
                     "Assessing cybersecurity risks for organization's social media accounts, once per year at least.",
                     'تقييم مخاطر الأمن السيبراني لحسابات التواصل الاجتماعي للجهة، مرة واحدة على الأقل في السنة.'),
                    ('1-2-1-2',
                     "Assessing cybersecurity risks during planning and before permitting use of organization's social media accounts.",
                     'تقييم مخاطر الأمن السيبراني أثناء التخطيط وقبل السماح باستخدام حسابات التواصل الاجتماعي للجهة.'),
                    ('1-2-1-3',
                     "Including cybersecurity risks related to organization's social media accounts in the organization's cybersecurity risk register, and monitoring it at least once a year.",
                     'تضمين مخاطر الأمن السيبراني المتعلقة بحسابات التواصل الاجتماعي للجهة في سجل مخاطر الأمن السيبراني للجهة، ورصدها مرة واحدة على الأقل في السنة.'),
                ],
            },
            {
                'code': '1-3', 'name_en': 'Cybersecurity in Human Resources',
                'name_ar': 'الأمن السيبراني المتعلق بالموارد البشرية', 'order': 3,
                'controls': [
                    ('1-3-1',
                     "In addition to the subcontrols within control 1-9-4 in the ECC, the cybersecurity requirements for personnel responsible for managing the organization's social media accounts should include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-9-4 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني للعاملين المسؤولين عن إدارة حسابات التواصل الاجتماعي للجهة كحد أدنى ما يلي:'),
                    ('1-3-1-1',
                     'Cybersecurity awareness about social media accounts.',
                     'التوعية بالأمن السيبراني فيما يخص حسابات التواصل الاجتماعي.'),
                    ('1-3-1-2',
                     "Implementation of and compliance with the cybersecurity requirements as per the organizational cybersecurity policies and procedures for the organization's social media accounts.",
                     'تطبيق متطلبات الأمن السيبراني والالتزام بها وفقاً لسياسات وإجراءات الأمن السيبراني التنظيمية الخاصة بحسابات التواصل الاجتماعي للجهة.'),
                ],
            },
            {
                'code': '1-4', 'name_en': 'Cybersecurity Awareness and Training Program',
                'name_ar': 'برنامج التوعية والتدريب بالأمن السيبراني', 'order': 4,
                'controls': [
                    ('1-4-1',
                     "In addition to the subcontrols within control 1-10-3 in the ECC, the cybersecurity awareness program must cover the awareness about the potential cyber risks and threats related to the organization's social media accounts and the secure use to minimize these risks and threats, including the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-10-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن يغطي برنامج التوعية بالأمن السيبراني التوعية بالمخاطر والتهديدات السيبرانية المحتملة المتعلقة بحسابات التواصل الاجتماعي للجهة، والاستخدام الآمن للتقليل من هذه المخاطر والتهديدات، بما يشمل ما يلي:'),
                    ('1-4-1-1',
                     "Secure use and protection of devices dedicated to the organization's social media accounts and ensuring that they do not contain classified data or used for personal purposes.",
                     'الاستخدام الآمن والحماية للأجهزة المخصصة لحسابات التواصل الاجتماعي للجهة، وضمان عدم احتوائها على بيانات مصنفة وعدم استخدامها لأغراض شخصية.'),
                    ('1-4-1-2',
                     'Secure handling of identities, passwords and security questions.',
                     'التعامل الآمن مع هويات الدخول، وكلمات المرور، وأسئلة الأمان.'),
                    ('1-4-1-3',
                     "Organization's social media accounts restoration plan and dealing with cybersecurity incidents.",
                     'خطة استرجاع حسابات التواصل الاجتماعي للجهة والتعامل مع حوادث الأمن السيبراني.'),
                    ('1-4-1-4',
                     "Secure handling of applications and solutions used for the organization's social media accounts.",
                     'التعامل الآمن مع التطبيقات والحلول المستخدمة لحسابات التواصل الاجتماعي للجهة.'),
                    ('1-4-1-5',
                     "Not to use the organization's social media accounts for personal purposes such as browsing.",
                     'عدم استخدام حسابات التواصل الاجتماعي للجهة لأغراض شخصية كالتصفح.'),
                    ('1-4-1-6',
                     "Avoiding accessing the organization's social media accounts using untrusted public devices or networks.",
                     'تجنب الوصول إلى حسابات التواصل الاجتماعي للجهة باستخدام أجهزة أو شبكات عامة غير موثوقة.'),
                    ('1-4-1-7',
                     'Communicating directly with the cybersecurity department if a cybersecurity threat is suspected.',
                     'التواصل المباشر مع إدارة الأمن السيبراني عند الاشتباه بوجود تهديد سيبراني.'),
                    ('1-4-2',
                     "In addition to the subcontrols within control 1-10-4 in the ECC, personnel responsible for managing the organization's social media accounts must be trained on the required technical skills, plans and procedures necessary to ensure the implementation of the cybersecurity requirements and practices when using the organization's social media accounts.",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-10-4 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب تدريب العاملين المسؤولين عن إدارة حسابات التواصل الاجتماعي للجهة على المهارات الفنية والخطط والإجراءات اللازمة لضمان تطبيق متطلبات وممارسات الأمن السيبراني عند استخدام حسابات التواصل الاجتماعي للجهة.'),
                ],
            },
        ],
    },
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 2 — Cybersecurity Defense | تعزيز الأمن السيبراني
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '2', 'name_en': 'Cybersecurity Defense', 'name_ar': 'تعزيز الأمن السيبراني', 'order': 2,
        'subdomains': [
            {
                'code': '2-1', 'name_en': 'Asset Management', 'name_ar': 'إدارة الأصول', 'order': 1,
                'controls': [
                    ('2-1-1',
                     'In addition to the controls within subdomain 2-1 in the ECC, cybersecurity requirements for managing infromation and technology assets must include at least the following:',
                     'بالإضافة إلى الضوابط ضمن المكون الفرعي 2-1 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لإدارة الأصول المعلوماتية والتقنية كحد أدنى ما يلي:'),
                    ('2-1-1-1',
                     "Identifying and inventorying organization's social media accounts, and information and technology assets related to them, and updating them at least once, every year.",
                     'تحديد وحصر حسابات التواصل الاجتماعي للجهة، والأصول المعلوماتية والتقنية المرتبطة بها، وتحديثها مرة واحدة على الأقل في السنة.'),
                ],
            },
            {
                'code': '2-2', 'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة هويات الدخول والصلاحيات', 'order': 2,
                'controls': [
                    ('2-2-1',
                     "In addition to the subcontrols within control 2-2-3 in the ECC, cybersecurity requirements for identity and access management related to organization's social media accounts shall include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-2-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لإدارة هويات الدخول والصلاحيات المتعلقة بحسابات التواصل الاجتماعي للجهة كحد أدنى ما يلي:'),
                    ('2-2-1-1',
                     'Using social media accounts designated for organizations, not individuals.',
                     'استخدام حسابات تواصل اجتماعي مخصصة للجهات لا للأفراد.'),
                    ('2-2-1-2',
                     'Registering using official information (official specific social media email and official mobile number), and do not use personal information.',
                     'التسجيل باستخدام المعلومات الرسمية (بريد إلكتروني رسمي مخصص لحسابات التواصل الاجتماعي ورقم جوال رسمي)، وعدم استخدام المعلومات الشخصية.'),
                    ('2-2-1-3',
                     "Verifying organization's social media accounts whenever possible and maintaining a consistent identity across all organization's social media accounts used; to facilitate knowledge of official accounts, and to discover fraud or unofficial accounts.",
                     'توثيق حسابات التواصل الاجتماعي للجهة كلما أمكن ذلك، والمحافظة على هوية موحدة عبر جميع حسابات التواصل الاجتماعي المستخدمة للجهة؛ لتسهيل التعرف على الحسابات الرسمية، واكتشاف الاحتيال أو الحسابات غير الرسمية.'),
                    ('2-2-1-4',
                     "Using a secure and specific password for each organization's social media account, changing the password regularly, and not to repeate use of passwords.",
                     'استخدام كلمة مرور آمنة ومخصصة لكل حساب تواصل اجتماعي للجهة، وتغييرها بشكل دوري، وعدم تكرار استخدام كلمات المرور.'),
                    ('2-2-1-5',
                     "Using multi-factor authentication for organization's social media accounts logins.",
                     'استخدام التحقق من الهوية متعدد العناصر (Multi-Factor Authentication) لعمليات الدخول إلى حسابات التواصل الاجتماعي للجهة.'),
                    ('2-2-1-6',
                     'Activating and updating security questions and documenting them in a safe place.',
                     'تفعيل وتحديث أسئلة الأمان وتوثيقها في مكان آمن.'),
                    ('2-2-1-7',
                     "Managing organization's social media accounts access rights based on business need, considering the sensitivity of the accounts, the level of access rights and the type of devices and systems used.",
                     'إدارة صلاحيات الوصول إلى حسابات التواصل الاجتماعي للجهة بناءً على متطلبات العمل، مع مراعاة حساسية الحسابات، ومستوى الصلاحيات، ونوع الأجهزة والأنظمة المستخدمة.'),
                    ('2-2-1-8',
                     'Restricting access rights of service providers of social media management, social media monitoring or brand protection.',
                     'تقييد صلاحيات الوصول لمقدمي خدمات إدارة حسابات التواصل الاجتماعي، أو رصد التواصل الاجتماعي، أو حماية العلامة التجارية.'),
                    ('2-2-1-9',
                     "Restricting access to organization's social media accounts to specific devices.",
                     'تقييد الوصول إلى حسابات التواصل الاجتماعي للجهة على أجهزة محددة.'),
                    ('2-2-2',
                     "With reference to ECC subcontrol 2-2-3-5, user identities and access rights used for organization's social media accounts must be reviewed at least once every year.",
                     'بالإشارة إلى الضابط الفرعي 2-2-3-5 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب مراجعة هويات المستخدمين وصلاحيات الوصول المستخدمة لحسابات التواصل الاجتماعي للجهة مرة واحدة على الأقل في السنة.'),
                ],
            },
            {
                'code': '2-3', 'name_en': 'Information System and Processing Facilities Protection',
                'name_ar': 'حماية الأنظمة وأجهزة معالجة المعلومات', 'order': 3,
                'controls': [
                    ('2-3-1',
                     "In addition to the subcontrols in ECC control 2-3-3, cybersecurity requirements for protecting organization's social media accounts and technology assets related to them must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-3-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لحماية حسابات التواصل الاجتماعي للجهة والأصول التقنية المرتبطة بها كحد أدنى ما يلي:'),
                    ('2-3-1-1',
                     'Applying updates and security patches for social media applications at least once a month.',
                     'تطبيق التحديثات والإصلاحات الأمنية لتطبيقات التواصل الاجتماعي مرة واحدة على الأقل في الشهر.'),
                    ('2-3-1-2',
                     "Reviewing configurations and hardening of organization's social media accounts and technology assets related to them at least once a year.",
                     'مراجعة إعدادات وتحصين حسابات التواصل الاجتماعي للجهة والأصول التقنية المرتبطة بها مرة واحدة على الأقل في السنة.'),
                    ('2-3-1-3',
                     "Reviewing and hardening default configurations, such as default passwords, pre-login, and lockout, for organization's social media accounts and technology assets related to them.",
                     'مراجعة وتحصين الإعدادات الافتراضية، مثل كلمات المرور الافتراضية، وما قبل تسجيل الدخول، وقفل الحساب، لحسابات التواصل الاجتماعي للجهة والأصول التقنية المرتبطة بها.'),
                    ('2-3-1-4',
                     'Restricting activiation of features and services in social media accounts on need basis and carrying out risk assessment if there is a need to activiate it.',
                     'تقييد تفعيل الميزات والخدمات في حسابات التواصل الاجتماعي بناءً على الحاجة، وإجراء تقييم للمخاطر في حال الحاجة إلى تفعيلها.'),
                ],
            },
            {
                'code': '2-4', 'name_en': 'Mobile Device Security',
                'name_ar': 'أمن الأجهزة المحمولة', 'order': 4,
                'controls': [
                    ('2-4-1',
                     "In addition to the subcontrols within control 2-6-3 in the ECC, cybersecurity requirements for mobile device security related to organization's social media accounts must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-6-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لأمن الأجهزة المحمولة المتعلقة بحسابات التواصل الاجتماعي للجهة كحد أدنى ما يلي:'),
                    ('2-4-1-1',
                     "Centrally manage mobile devices for organization's social media accounts using a Mobile Device Management system (MDM).",
                     'الإدارة المركزية للأجهزة المحمولة الخاصة بحسابات التواصل الاجتماعي للجهة باستخدام نظام إدارة الأجهزة المحمولة (MDM).'),
                    ('2-4-1-2',
                     'Applying updates and security patches on mobile devices, at least once every month.',
                     'تطبيق التحديثات والإصلاحات الأمنية على الأجهزة المحمولة، مرة واحدة على الأقل في الشهر.'),
                ],
            },
            {
                'code': '2-5', 'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات', 'order': 5,
                'controls': [
                    ('2-5-1',
                     "In addition to the subcontrols in ECC control 2-7-3, cybersecurity requirements for protecting and handling data and information for organization's social media accounts must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-7-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لحماية ومعالجة البيانات والمعلومات الخاصة بحسابات التواصل الاجتماعي للجهة كحد أدنى ما يلي:'),
                    ('2-5-1-1',
                     "Technology assets for management of organization's social media accounts must not contain classified data, per relevant regulations.",
                     'يجب ألا تحتوي الأصول التقنية المخصصة لإدارة حسابات التواصل الاجتماعي للجهة على بيانات مصنفة، وفقاً للتنظيمات ذات العلاقة.'),
                ],
            },
            {
                'code': '2-6', 'name_en': 'Cybersecurity Events Logs and Monitoring Management',
                'name_ar': 'إدارة سجلات الأحداث ومراقبة الأمن السيبراني', 'order': 6,
                'controls': [
                    ('2-6-1',
                     "In addition to the subcontrols in ECC control 2-12-3, cybersecurity requirements for event logs and monitoring management for organization's social media accounts and technology assets related to them must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-12-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لإدارة سجلات الأحداث والمراقبة لحسابات التواصل الاجتماعي للجهة والأصول التقنية المرتبطة بها كحد أدنى ما يلي:'),
                    ('2-6-1-1',
                     "Activating all notifications and cybersecurity alerts for organization's social media accounts and cybersecurity events logs on related technology assets.",
                     'تفعيل جميع الإشعارات وتنبيهات الأمن السيبراني لحسابات التواصل الاجتماعي للجهة، وسجلات أحداث الأمن السيبراني على الأصول التقنية المرتبطة بها.'),
                    ('2-6-1-2',
                     "Following organization's social media accounts and monitoring them to ensure that they do not post any unauthorized content, or login any unauthorized access.",
                     'متابعة حسابات التواصل الاجتماعي للجهة ومراقبتها للتأكد من عدم نشر أي محتوى غير مصرح به، أو تسجيل أي دخول غير مصرح به.'),
                    ('2-6-1-3',
                     'Monitoring social media networks to ensure the organization is not being impersonated.',
                     'مراقبة شبكات التواصل الاجتماعي للتأكد من عدم انتحال صفة الجهة.'),
                    ('2-6-1-4',
                     'Automated monitoring for any change in the accounts pattern, indicators of compromise, or the publication of any unauthorized content or impersonation of the organization.',
                     'المراقبة الآلية لأي تغيير في نمط الحسابات، أو مؤشرات الاختراق، أو نشر أي محتوى غير مصرح به أو انتحال صفة الجهة.'),
                ],
            },
            {
                'code': '2-7', 'name_en': 'Cybersecurity Incident and Threat Management',
                'name_ar': 'إدارة حوادث وتهديدات الأمن السيبراني', 'order': 7,
                'controls': [
                    ('2-7-1',
                     'In addition to the subcontrols within control 2-13-3 in ECC, cybersecurity requirements for incident and threat management in the organization must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-13-3 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لإدارة الحوادث والتهديدات في الجهة كحد أدنى ما يلي:'),
                    ('2-7-1-1',
                     "Developing a plan to recover the organization's social media accounts and to deal with cyber incidents.",
                     'وضع خطة لاستعادة حسابات التواصل الاجتماعي للجهة والتعامل مع الحوادث السيبرانية.'),
                ],
            },
        ],
    },
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 3 — Third-Party and Cloud Computing Cybersecurity
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '3',
        'name_en': 'Third-Party and Cloud Computing Cybersecurity',
        'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية والحوسبة السحابية',
        'order': 3,
        'subdomains': [
            {
                'code': '3-1', 'name_en': 'Third-Party Cybersecurity',
                'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية', 'order': 1,
                'controls': [
                    ('3-1-1',
                     'A need assessment for the use of social media management, automated monitoring or brand protection services along with associcated cybersecurity risks must be conducted.',
                     'يجب إجراء تقييم للحاجة إلى استخدام خدمات إدارة حسابات التواصل الاجتماعي، أو الرصد الآلي، أو حماية العلامة التجارية، إلى جانب المخاطر السيبرانية المرتبطة بها.'),
                    ('3-1-2',
                     'In addition to the subcontrols within control 4-1-2 in ECC, cybersecurity requirements for use of social media management, automated monitoring or brand protection services in the organization must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 4-1-2 في الضوابط الأساسية للأمن السيبراني (ECC)، يجب أن تتضمن متطلبات الأمن السيبراني لاستخدام خدمات إدارة حسابات التواصل الاجتماعي، أو الرصد الآلي، أو حماية العلامة التجارية في الجهة كحد أدنى ما يلي:'),
                    ('3-1-2-1',
                     "Non-disclosure clauses and secure removal of organization's data by the third-party upon service termination.",
                     'بنود عدم الإفصاح والإزالة الآمنة لبيانات الجهة من قِبل الطرف الخارجي عند انتهاء الخدمة.'),
                    ('3-1-2-2',
                     'Communication procedures to report vulnerabilities and cyber incidents.',
                     'إجراءات التواصل للإبلاغ عن الثغرات والحوادث السيبرانية.'),
                    ('3-1-2-3',
                     "Requirments for the third-party to comply with cybersecurity requirements and policies to protect organizations' social media accounts, and related laws and regulation.",
                     'متطلبات التزام الطرف الخارجي بمتطلبات وسياسات الأمن السيبراني لحماية حسابات التواصل الاجتماعي للجهة، والقوانين والتنظيمات ذات العلاقة.'),
                ],
            },
        ],
    },
]


# Subdomain objectives (stored in framework metadata since the model has no
# native objective field — same pattern used by NCMICC and SAMA)
SUBDOMAIN_OBJECTIVES = {
    '1-1': {
        'objective_en': 'To ensure that cybersecurity requirements are documented, communicated and complied with by the organization as per related laws and regulations, and organizational requirements.',
        'objective_ar': 'ضمان توثيق متطلبات الأمن السيبراني ونشرها والتزام الجهة بها وفقاً للقوانين والتنظيمات ذات العلاقة، والمتطلبات التنظيمية للجهة.',
    },
    '1-2': {
        'objective_en': "To ensure managing cybersecurity risks in a methodological approach in order to protect the organization's information and technology assets as per organizational policies and procedures, and related laws and regulations.",
        'objective_ar': 'ضمان إدارة مخاطر الأمن السيبراني وفق منهجية ممنهجة لحماية الأصول المعلوماتية والتقنية للجهة وفقاً للسياسات والإجراءات التنظيمية للجهة، والقوانين والتنظيمات ذات العلاقة.',
    },
    '1-3': {
        'objective_en': 'To ensure that cybersecurity risks and requirements related to personnel (employees and contractors) are managed efficiently prior to employment, during employment and after termination/separation as per organizational policies and procedures, and related laws and regulations.',
        'objective_ar': 'ضمان إدارة مخاطر ومتطلبات الأمن السيبراني المتعلقة بالعاملين (الموظفين والمتعاقدين) بكفاءة قبل التوظيف، وأثناء العمل، وبعد إنهاء/انتهاء العلاقة الوظيفية وفقاً للسياسات والإجراءات التنظيمية للجهة، والقوانين والتنظيمات ذات العلاقة.',
    },
    '1-4': {
        'objective_en': "To ensure that personnel are aware of their cybersecurity responsibilities and have the essential cybersecurity awareness. It is also to ensure that personnel are provided with the required cybersecurity training, skills and credentials needed to accomplish their cybersecurity responsibilities and to protect the organization's information and technology assets.",
        'objective_ar': 'ضمان توعية العاملين بمسؤولياتهم في مجال الأمن السيبراني وامتلاكهم للوعي الأساسي بالأمن السيبراني. كما يهدف إلى ضمان تزويد العاملين بالتدريب والمهارات والمؤهلات اللازمة للأمن السيبراني لإنجاز مسؤولياتهم في مجال الأمن السيبراني وحماية الأصول المعلوماتية والتقنية للجهة.',
    },
    '2-1': {
        'objective_en': "To ensure that the organization has an accurate and detailed inventory of information and technology assets in order to support the organization's cybersecurity and operational requirements to maintain the confidentiality, integrity and availability of information and technology assets.",
        'objective_ar': 'ضمان أن يكون لدى الجهة قائمة جرد دقيقة ومفصّلة للأصول المعلوماتية والتقنية، لدعم متطلبات الأمن السيبراني والمتطلبات التشغيلية للجهة بهدف الحفاظ على سرية وسلامة وتوافر الأصول المعلوماتية والتقنية.',
    },
    '2-2': {
        'objective_en': 'To ensure the secure and restricted logical access to information and technology assets in order to prevent unauthorized access and allow only authorized access for users which are necessary to accomplish assigned tasks.',
        'objective_ar': 'ضمان الوصول المنطقي الآمن والمقيّد إلى الأصول المعلوماتية والتقنية لمنع الوصول غير المصرح به والسماح فقط بالوصول المصرح به للمستخدمين بما يتوافق مع متطلبات إنجاز المهام الموكلة إليهم.',
    },
    '2-3': {
        'objective_en': 'To ensure the protection of information systems and information processing facilities (including workstations and infrastructures) against cyber risks.',
        'objective_ar': 'ضمان حماية أنظمة المعلومات وأجهزة معالجة المعلومات (بما في ذلك محطات العمل والبنى التحتية) من المخاطر السيبرانية.',
    },
    '2-4': {
        'objective_en': "To ensure the protection of mobile devices (including laptops, smartphones, tablets) from cyber risks and to ensure the secure handling of the organization's information (including sensitive information) while utilizing Bring Your Own Device (BYOD) policy.",
        'objective_ar': 'ضمان حماية الأجهزة المحمولة (بما في ذلك أجهزة الحاسب المحمول والهواتف الذكية والأجهزة اللوحية) من المخاطر السيبرانية، وضمان التعامل الآمن مع معلومات الجهة (بما في ذلك المعلومات الحساسة) عند استخدام سياسة الأجهزة الشخصية (BYOD).',
    },
    '2-5': {
        'objective_en': "To ensure the confidentiality, integrity and availability of organization's data and information as per organizational policies and procedures, and related laws and regulations.",
        'objective_ar': 'ضمان سرية وسلامة وتوافر بيانات ومعلومات الجهة وفقاً للسياسات والإجراءات التنظيمية للجهة، والقوانين والتنظيمات ذات العلاقة.',
    },
    '2-6': {
        'objective_en': "To ensure timely collection, analysis and monitoring of cybersecurity events for early detection of potential cyber-attacks in order to prevent or minimize the negative impacts on the organization's operations.",
        'objective_ar': 'ضمان التجميع والتحليل والمراقبة في الوقت المناسب لأحداث الأمن السيبراني للاكتشاف المبكر للهجمات السيبرانية المحتملة من أجل منع أو تقليل الآثار السلبية على عمليات الجهة.',
    },
    '2-7': {
        'objective_en': "To ensure timely identification, detection, effective management and handling of cybersecurity incidents and threats to prevent or minimize negative impacts on organization's operation taking into consideration the Royal Decree number 37140, dated 14/8/1438H.",
        'objective_ar': 'ضمان التحديد والاكتشاف في الوقت المناسب والإدارة والمعالجة الفعالة لحوادث وتهديدات الأمن السيبراني لمنع أو تقليل الآثار السلبية على عمليات الجهة، مع مراعاة المرسوم الملكي رقم 37140 وتاريخ 14/8/1438هـ.',
    },
    '3-1': {
        'objective_en': 'To ensure the protection of assets against the cybersecurity risks related to third-parties including outsourcing and managed services as per organizational policies and procedures, and related laws and regulations.',
        'objective_ar': 'ضمان حماية الأصول من المخاطر السيبرانية المتعلقة بالأطراف الخارجية بما في ذلك خدمات الإسناد والخدمات المدارة وفقاً للسياسات والإجراءات التنظيمية للجهة، والقوانين والتنظيمات ذات العلاقة.',
    },
}


class Command(BaseCommand):
    help = "Seed the NCA Organization's Social Media Accounts Cybersecurity Controls (OSMACC v1.0). Idempotent."

    @transaction.atomic
    def handle(self, *args, **options):
        nca, _ = Legislator.objects.get_or_create(
            name='NCA',
            defaults={
                'full_name': 'National Cybersecurity Authority',
                'country': 'Saudi Arabia',
                'description': 'Saudi National Cybersecurity Authority',
            },
        )

        framework, fw_created = ComplianceFramework.objects.update_or_create(
            framework_type='NCA_OSMACC',
            version='1.0',
            defaults={
                'name': "NCA Organization's Social Media Accounts Cybersecurity Controls (OSMACC)",
                'description': "NCA-issued cybersecurity controls extending the Essential Cybersecurity Controls (ECC) for the protection of organizations' social media accounts. Organized into three main components — Cybersecurity Governance, Cybersecurity Defense, and Third-Party & Cloud Computing Cybersecurity — covering 12 subdomains and 53 controls. Each control references and extends a corresponding ECC control or subdomain.",
                'issuer': 'National Cybersecurity Authority (NCA)',
                'legislator': nca,
                'is_active': True,
                'metadata': {
                    'full_id': 'OSMACC-1.0',
                    'short_code': 'OSMACC',
                    'description_ar': 'ضوابط الأمن السيبراني الصادرة عن الهيئة الوطنية للأمن السيبراني، توسّع الضوابط الأساسية للأمن السيبراني (ECC) لحماية حسابات التواصل الاجتماعي للجهات.',
                    'subdomain_objectives': SUBDOMAIN_OBJECTIVES,
                },
            },
        )

        d_count = sd_count = c_count = 0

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

                for code, name_en, name_ar in s['controls']:
                    ComplianceControl.objects.update_or_create(
                        framework=framework,
                        code=code,
                        defaults={
                            'subdomain': subdomain,
                            'name_en': name_en,
                            'name_ar': name_ar,
                            # OSMACC has no Tier A/B classification — leave null.
                            'classification_applicability': None,
                        },
                    )
                    c_count += 1

        self.stdout.write(self.style.SUCCESS(
            f"OSMACC seeded: framework={'created' if fw_created else 'updated'} "
            f"domains={d_count} subdomains={sd_count} controls={c_count}"
        ))
