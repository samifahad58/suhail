"""
Management command: seed_tcc

Seeds the NCA Telework Cybersecurity Controls (TCC-1:2021) framework.
Coexists with ECC, DCC, OTCC, CCC, CSCC — never modifies them.

Arabic text is verbatim from the NCA TCC-1:2021 document. English
translations follow the official NCA terminology established in DCC,
OTCC, CCC, and CSCC. Acronyms (NCA, ECC, DDoS, MFA, MDM, BYOD, APT,
UBA, NCS) are kept consistent with prior frameworks.

Numbering anomalies in the source are preserved exactly:
  - Subdomain 1-2 has codes in mixed order: 1-1-2-1, 2-1-2-1, 1-2-1-3
  - Subdomain 1-3 has non-sequential codes: 1-1-3-1, 2-1-3-1, 3-1-3-1,
    1-3-1-4, 1-3-1-5, 1-3-1-6, 7-1-3-1, 1-3-1-8

Usage:
    python manage.py seed_tcc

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
        'code': '1',
        'name_en': 'Cybersecurity Governance',
        'name_ar': 'حوكمة الأمن السيبراني',
        'order': 1,
        'subdomains': [
            {
                'code': '1-1',
                'name_en': 'Cybersecurity Policies and Procedures',
                'name_ar': 'سياسات وإجراءات الأمن السيبراني',
                'order': 1,
                'controls': [
                    ('1-1-1',
                     'With reference to control 1-3-1 in the Essential Cybersecurity Controls (ECC), cybersecurity policies and procedures shall cover, at a minimum, the following:',
                     'رجوعاً للضابط ١-٣-١ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي سياسات وإجراءات الأمن السيبراني بحد أدنى، ما يلي:'),
                    ('1-1-1-1',
                     "Identifying and documenting cybersecurity requirements and controls for telework within the entity's cybersecurity policies.",
                     'تحديد وتوثيق متطلبات وضوابط الأمن السيبراني للعمل عن بعد ضمن سياسات الأمن السيبراني للجهة.'),
                ],
            },
            {
                'code': '1-2',
                'name_en': 'Cybersecurity Risk Management',
                'name_ar': 'إدارة مخاطر الأمن السيبراني',
                'order': 2,
                'controls': [
                    ('1-2-1',
                     'In addition to the controls in subdomain 1-5 of the Essential Cybersecurity Controls (ECC), the cybersecurity risk management methodology shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط ضمن المكون الفرعي ١-٥ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي منهجية إدارة مخاطر الأمن السيبراني بحد أدنى ما يلي:'),
                    ('1-1-2-1',
                     'Cybersecurity risk assessment of telework systems, at least once annually.',
                     'تقييم مخاطر الأمن السيبراني لأنظمة العمل عن بعد، مرة واحدة سنوياً، على الأقل.'),
                    ('2-1-2-1',
                     'Cybersecurity risk assessment during planning and before allowing telework for any service or system.',
                     'تقييم مخاطر الأمن السيبراني عند التخطيط وقبل السماح بالعمل عن بعد لأي خدمة أو نظام.'),
                    ('1-2-1-3',
                     "Including cybersecurity risks specific to telework systems and the services and systems permitted for telework in the entity's cybersecurity risk register, and following up on it at least once annually.",
                     'تضمين مخاطر الأمن السيبراني الخاصة بأنظمة العمل عن بعد والخدمات والأنظمة المسموح لها بالعمل عن بعد في سجل مخاطر الأمن السيبراني الخاص بالجهة، ومتابعته مرة واحدة سنويا، على الأقل.'),
                ],
            },
            {
                'code': '1-3',
                'name_en': 'Cybersecurity Awareness and Training Program',
                'name_ar': 'برنامج التوعية والتدريب بالأمن السيبراني',
                'order': 3,
                'controls': [
                    ('1-3-1',
                     'In addition to the subcontrols in control 1-10-3 of the Essential Cybersecurity Controls (ECC), the cybersecurity awareness program shall cover the cybersecurity risks and threats of telework and the safe usage to limit these risks and threats, including the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ١-١٠-٣ في الضوابط الأساسية للأمن السيبراني، فإنه يجب أن يغطي برنامج التوعية بالأمن السيبراني المخاطر والتهديدات السيبرانية للعمل عن بعد والاستخدام الآمن للحد من هذه المخاطر والتهديدات، بما في ذلك:'),
                    ('1-1-3-1',
                     'Safe usage of devices dedicated to telework and maintaining and protecting them.',
                     'الاستخدام الآمن للأجهزة المخصصة للعمل عن بعد والمحافظة عليها وحمايتها.'),
                    ('2-1-3-1',
                     'Safe handling of login identities and passwords.',
                     'التعامل الآمن مع هويات الدخول وكلمات المرور.'),
                    ('3-1-3-1',
                     "Protecting data stored on devices used for telework and handling it according to its classification and the entity's procedures and policies.",
                     'حماية البيانات التي يتم حفظها على الأجهزة المستخدمة للعمل عن بعد والتعامل معها حسب تصنيفها وإجراءات وسياسات الجهة.'),
                    ('1-3-1-4',
                     'Safe handling of applications and solutions used for telework, such as virtual meetings, collaboration, and file sharing.',
                     'التعامل الآمن مع التطبيقات والحلول المستخدمة للعمل عن بعد كالاجتماعات الافتراضية، والتعاون ومشاركة الملفات.'),
                    ('1-3-1-5',
                     'Safe handling of home networks and verifying their protection settings.',
                     'التعامل الآمن مع الشبكات المنزلية والتأكد من إعدادات الحماية الخاصة بها.'),
                    ('1-3-1-6',
                     'Avoiding telework using untrusted public devices or networks or while in public places.',
                     'تجنب العمل عن بعد باستخدام أجهزة أو شبكات عامة غير موثوقة أو أثناء التواجد في أماكن عامة.'),
                    ('7-1-3-1',
                     'Unauthorized physical access, loss, theft, and sabotage of technical assets and telework systems.',
                     'الوصول المادي غير المصرح به والفقدان والسرقة والتخريب للأصول التقنية وأنظمة العمل عن بعد.'),
                    ('1-3-1-8',
                     "Communicating directly with the entity's cybersecurity function in case of suspicion of a cybersecurity threat.",
                     'التواصل مباشرة مع الإدارة المعنية بالأمن السيبراني في الجهة حال الاشتباه بتهديد أمن سيبراني.'),
                    ('1-3-2',
                     'In addition to the subcontrols in control 1-10-4 of the Essential Cybersecurity Controls (ECC), personnel shall be trained on the technical skills necessary to ensure the application of cybersecurity requirements and practices when handling telework systems.',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ١-١٠-٤ في الضوابط الأساسية للأمن السيبراني، فإنه يجب تدريب العاملين على المهارات التقنية اللازمة لضمان تطبيق متطلبات وممارسات الأمن السيبراني عند التعامل مع أنظمة العمل عن بعد.'),
                ],
            },
        ],
    },
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 2 — Cybersecurity Defense | تعزيز الأمن السيبراني
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '2',
        'name_en': 'Cybersecurity Defense',
        'name_ar': 'تعزيز الأمن السيبراني',
        'order': 2,
        'subdomains': [
            {
                'code': '2-1',
                'name_en': 'Asset Management',
                'name_ar': 'إدارة الأصول',
                'order': 1,
                'controls': [
                    ('2-1-1',
                     'In addition to the controls in subdomain 2-1 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for managing information and technology assets shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط ضمن المكون الفرعي ٢-١ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لإدارة الأصول المعلوماتية والتقنية، بحد أدنى، ما يلي:'),
                    ('2-1-1-1',
                     'Identifying and inventorying information and technology assets of telework systems and updating them at least once a year.',
                     'تحديد وحصر الأصول المعلوماتية والتقنية لأنظمة العمل عن بعد وتحديثها مرة واحدة، كل سنة على الأقل.'),
                ],
            },
            {
                'code': '2-2',
                'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة هويات الدخول والصلاحيات',
                'order': 2,
                'controls': [
                    ('2-2-1',
                     'In addition to the subcontrols in control 2-2-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for identity and access management of systems used for telework in the entity shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٢-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني المتعلقة بإدارة هويات الدخول والصلاحيات للأنظمة المستخدمة في العمل عن بعد في الجهة، بحد أدنى، ما يلي:'),
                    ('2-2-1-1',
                     'Managing user privileges for telework based on business needs, taking into account the sensitivity of systems, the level of privileges, and the type of devices used by employees for telework.',
                     'إدارة صلاحيات المستخدمين للعمل عن بعد بناءً على احتياجات العمل مع مراعاة حساسية الأنظمة ومستوى الصلاحيات، ونوعية الأجهزة المستخدمة من قبل الموظفين للعمل عن بعد.'),
                    ('2-2-1-2',
                     'Restricting the ability of remote access for the same user from multiple computers (Concurrent Logins) at the same time.',
                     'تقييد إمكانية الوصول عن بعد لنفس المستخدم من أجهزة حاسبات متعددة (Concurrent Logins) في نفس الوقت.'),
                    ('2-2-1-3',
                     'Using secure standards for managing identities and passwords used in telework systems.',
                     'استخدام معايير آمنة لإدارة الهويات وكلمات المرور المستخدمة في أنظمة العمل عن بعد.'),
                    ('2-2-2',
                     'With reference to subcontrol 2-2-3-5 of the Essential Cybersecurity Controls (ECC), login identities and access privileges used for telework shall be reviewed at least once a year.',
                     'رجوعاً للضابط الفرعي ٢-٢-٣-٥ في الضوابط الأساسية للأمن السيبراني، يجب مراجعة هويات الدخول والصلاحيات المستخدمة للعمل عن بعد، بحد أدنى مرة واحدة كل سنة.'),
                ],
            },
            {
                'code': '2-3',
                'name_en': 'Information System and Information Processing Facilities Protection',
                'name_ar': 'حماية الأنظمة وأجهزة معالجة المعلومات',
                'order': 3,
                'controls': [
                    ('2-3-1',
                     'In addition to the subcontrols in control 2-3-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for protecting telework systems and their information processing facilities shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٣-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لحماية أنظمة العمل عن بعد، وأجهزة المعلومات الخاصة بها، بحد أدنى، ما يلي:'),
                    ('2-3-1-1',
                     'Applying security patches and updates to telework systems at least once a month.',
                     'تطبيق حزم التحديثات، والإصلاحات الأمنية لأنظمة العمل عن بعد، مرة واحدة شهرياً على الأقل.'),
                    ('2-3-1-2',
                     'Reviewing the secure configuration and hardening of telework systems (Secure Configuration and Hardening), at least once a year.',
                     'مراجعة إعدادات الحماية لأنظمة العمل عن بعد والتحصين (Secure Configuration and Hardening)، مرة واحدة كل سنة على الأقل.'),
                    ('2-3-1-3',
                     'Reviewing and hardening default settings (Default Configuration) of the technical assets of telework systems, including the presence of static passwords and default backdoors.',
                     'مراجعة وتحصين الإعدادات المصنعية (Default Configuration) للأصول التقنية لأنظمة العمل عن بعد، ومنها وجود كلمات مرور ثابتة، وخلفية افتراضية.'),
                    ('2-3-1-4',
                     'Secure session management (Secure Session Management), including session authenticity (Authenticity), session lockout (Lockout), and session timeout termination (Timeout).',
                     'الإدارة الآمنة للجلسات (Secure Session Management)، ويشمل موثوقية الجلسات (Authenticity)، وإقفالها (Lockout)، وإنهاء مهلتها (Timeout).'),
                    ('2-3-1-5',
                     'Restricting the activation of features and services in telework systems as needed, with potential cybersecurity risks analyzed if their activation is required.',
                     'تقييد تفعيل الخصائص والخدمات في أنظمة العمل عن بعد حسب الحاجة على أن يتم تحليل المخاطر السيبرانية المحتملة في حال الحاجة لتفعيلها.'),
                ],
            },
            {
                'code': '2-4',
                'name_en': 'Networks Security Management',
                'name_ar': 'إدارة أمن الشبكات',
                'order': 4,
                'controls': [
                    ('2-4-1',
                     "In addition to the subcontrols in control 2-5-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for managing the security of the entity's networks for telework shall cover, at a minimum, the following:",
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٥-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لإدارة أمن شبكات الجهة للعمل عن بعد، بحد أدنى، ما يلي:'),
                    ('2-4-1-1',
                     'Restricting network ports, protocols, and services used for remote access operations, especially on internal systems, and opening them as needed.',
                     'تقييد منافذ وبروتوكولات وخدمات الشبكة المستخدمة لعمليات الدخول عن بعد، وخصوصاً على الأنظمة الداخلية، وفتحها حسب الحاجة.'),
                    ('2-4-1-2',
                     'Reviewing firewall configurations and rules (Firewall Rules) related to telework systems at least once a year.',
                     'مراجعة إعدادات وقوائم جدار الحماية (Firewall Rules) ذات العلاقة بأنظمة العمل عن بعد؛ مرة واحدة كل سنة على الأقل.'),
                    ('2-4-1-3',
                     'Protection against network disruption attacks (Distributed Denial of Service (DDoS)) on telework systems to limit the risks resulting from network disruption attacks.',
                     'الحماية من هجمات تعطيل الشبكات (Distributed Denial of Service (DDoS)) على أنظمة العمل عن بعد للحد من المخاطر الناتجة عن هجمات تعطيل الشبكات.'),
                    ('2-4-1-4',
                     'Protection against advanced persistent threats at the network layer for telework systems (Network APT).',
                     'الحماية من التهديدات المتقدمة المستمرة على مستوى الشبكة لأنظمة العمل عن بعد (Network APT).'),
                ],
            },
            {
                'code': '2-5',
                'name_en': 'Mobile Devices Security',
                'name_ar': 'أمن الأجهزة المحمولة',
                'order': 5,
                'controls': [
                    ('2-5-1',
                     'In addition to the subcontrols in control 2-6-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for mobile device security for telework in the entity shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٦-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني الخاصة بأمن الأجهزة المحمولة للعمل عن بعد في الجهة، بحد أدنى، ما يلي:'),
                    ('2-5-1-1',
                     'Centralized management of mobile devices and BYOD devices using a Mobile Device Management (MDM) system.',
                     'إدارة الأجهزة المحمولة وأجهزة (BYOD) مركزياً باستخدام نظام إدارة الأجهزة المحمولة (Mobile Device Management (MDM)).'),
                    ('2-5-1-2',
                     'Applying security patches and updates to mobile devices at least once a month.',
                     'تطبيق حزم التحديثات والإصلاحات الأمنية للأجهزة المحمولة، مرة واحدة شهرياً، على الأقل.'),
                ],
            },
            {
                'code': '2-6',
                'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات',
                'order': 6,
                'controls': [
                    ('2-6-1',
                     'In addition to the subcontrols in control 2-7-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for protecting data and information for telework in the entity shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٧-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لحماية البيانات والمعلومات للعمل عن بعد في الجهة، بحد أدنى، ما يلي:'),
                    ('2-6-1-1',
                     'Identifying classified data, in accordance with relevant legislation, that may be used, accessed, or handled through telework systems.',
                     'تحديد البيانات المصنفة حسب التشريعات ذات العلاقة التي يمكن استخدامها أو الوصول إليها أو التعامل معها من خلال أنظمة العمل عن بعد.'),
                    ('2-6-1-2',
                     "Protecting the classified data identified in control 2-6-1-1 using controls such as prohibiting the use of a type of classified data or technologies such as Data Leakage Prevention. These controls and technologies may be determined through the entity's cybersecurity risk analysis.",
                     'حماية البيانات المصنفة التي تم تحديدها في الضابط ٢-٦-١-١ باستخدام ضوابط مثل منع استخدام نوع من البيانات المصنفة أو تقنيات مثل منع تسريب البيانات (Data Leakage Prevention). ويمكن تحديد هذه الضوابط والتقنيات عن طريق تحليل المخاطر السيبرانية للجهة.'),
                ],
            },
            {
                'code': '2-7',
                'name_en': 'Cryptography',
                'name_ar': 'التشفير',
                'order': 7,
                'controls': [
                    ('2-7-1',
                     "In addition to the subcontrols in control 2-8-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for cryptography for subscribers shall cover, at a minimum, the following:",
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٨-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني الخاصة بالتشفير لدى المشتركين، بحد أدنى ما يلي:'),
                    ('2-7-1-1',
                     'Using updated and secure encryption methods and algorithms on the entire network connection used for telework, in accordance with the Advanced level within the National Cryptographic Standards (NCS-1:2020).',
                     'استخدام طرق وخوارزميات محدثة وآمنة للتشفير على كامل الاتصال الشبكي المستخدم للعمل عن بعد وفقاً للمستوى المتقدم (Advanced) ضمن المعايير الوطنية للتشفير (NCS-1:2020).'),
                ],
            },
            {
                'code': '2-8',
                'name_en': 'Backup and Recovery Management',
                'name_ar': 'إدارة النسخ الاحتياطية',
                'order': 8,
                'controls': [
                    ('2-8-1',
                     "In addition to the subcontrols in control 2-9-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for backup and recovery management of the entity's telework systems shall cover, at a minimum, the following:",
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-٩-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لإدارة النسخ الاحتياطية لأنظمة العمل عن بعد في الجهة، بحد أدنى، ما يلي:'),
                    ('2-8-1-1',
                     "Performing backups at planned intervals, based on the entity's risk assessment, for telework systems. The Authority recommends that backups for telework systems be performed once a week.",
                     'عمل النسخ الاحتياطي على فترات زمنية مخطط لها؛ بناء على تقييم المخاطر للجهة، لأنظمة العمل عن بعد. وتوصي الهيئة بأن يتم عمل النسخ الاحتياطية لأنظمة العمل عن بعد مرة واحدة كل أسبوع.'),
                    ('2-8-2',
                     'With reference to control 2-9-3-3 of the Essential Cybersecurity Controls (ECC), a periodic test must be conducted at least once every six months to determine the effectiveness of recovering backups for telework systems.',
                     'رجوعاً للضابط ٢-٩-٣-٣ في الضوابط الأساسية للأمن السيبراني، يجب إجراء فحص دوري كل ستة أشهر على الأقل، لتحديد مدى فعالية استعادة النسخ الاحتياطية الخاصة بأنظمة العمل عن بعد.'),
                ],
            },
            {
                'code': '2-9',
                'name_en': 'Vulnerabilities Management',
                'name_ar': 'إدارة الثغرات',
                'order': 9,
                'controls': [
                    ('2-9-1',
                     'In addition to the subcontrols in control 2-10-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for vulnerability management for technical assets and telework systems shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-١٠-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لإدارة الثغرات للأصول التقنية وأنظمة العمل عن بعد، بحد أدنى، ما يلي:'),
                    ('2-9-1-1',
                     'Scanning and detecting vulnerabilities on telework systems and classifying them by severity at least once every three months.',
                     'فحص الثغرات واكتشافها على أنظمة العمل عن بعد وتصنيفها حسب خطورتها مرة واحدة كل ثلاثة أشهر على الأقل.'),
                    ('2-9-1-2',
                     'Remediating vulnerabilities on telework systems at least once every three months.',
                     'معالجة الثغرات على أنظمة العمل عن بعد، مرة واحدة كل ثلاثة أشهر على الأقل.'),
                ],
            },
            {
                'code': '2-10',
                'name_en': 'Penetration Testing',
                'name_ar': 'اختبار الاختراق',
                'order': 10,
                'controls': [
                    ('2-10-1',
                     'In addition to the subcontrols in control 2-11-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for penetration testing of telework systems shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-١١-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني لاختبار الاختراق لأنظمة العمل عن بعد، بحد أدنى، ما يلي:'),
                    ('2-10-1-1',
                     'The scope of the penetration test must include all technical components of telework systems.',
                     'نطاق عمل اختبار الاختراق، ليشمل جميع المكونات التقنية لأنظمة العمل عن بعد.'),
                    ('2-10-2',
                     'With reference to control 2-11-3-2 of the Essential Cybersecurity Controls (ECC), penetration testing shall be performed on telework systems at least once a year.',
                     'رجوعاً للضابط ٢-١١-٣-٢ في الضوابط الأساسية للأمن السيبراني، يجب عمل اختبار الاختراق على أنظمة العمل عن بعد مرة واحدة كل سنة على الأقل.'),
                ],
            },
            {
                'code': '2-11',
                'name_en': 'Cybersecurity Event Logs and Monitoring Management',
                'name_ar': 'إدارة سجلات الأحداث ومراقبة الأمن السيبراني',
                'order': 11,
                'controls': [
                    ('2-11-1',
                     'In addition to the subcontrols in control 2-12-3 of the Essential Cybersecurity Controls (ECC), event logs management and cybersecurity monitoring requirements for technical assets and telework systems shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-١٢-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات إدارة سجلات الأحداث، ومراقبة الأمن السيبراني للأصول التقنية وأنظمة العمل عن بعد، بحد أدنى، ما يلي:'),
                    ('2-11-1-1',
                     'Activating cybersecurity event logs (Event Logs) on technical assets and telework systems.',
                     'تفعيل سجلات الأحداث (Event Logs) الخاصة بالأمن السيبراني على الأصول التقنية وأنظمة العمل عن بعد.'),
                    ('2-11-1-2',
                     'Monitoring and analyzing the behavior of telework systems users (User Behavior Analytics (UBA)).',
                     'مراقبة سلوك مستخدمي أنظمة العمل عن بعد وتحليله (User Behavior Analytics (UBA)).'),
                    ('2-11-1-3',
                     'Monitoring event logs of technical assets and telework systems around the clock.',
                     'مراقبة سجلات الأحداث الخاصة بالأصول التقنية وأنظمة العمل عن بعد على مدار الساعة.'),
                    ('2-11-1-4',
                     'Updating and applying cybersecurity monitoring procedures around the clock, to include monitoring of remote access operations, especially remote access operations from outside the Kingdom, and verifying their authenticity.',
                     'تحديث إجراءات مراقبة الأمن السيبراني على مدار الساعة وتطبيقها، بحيث تشمل مراقبة عمليات الدخول عن بعد ولاسيما عمليات الدخول عن بعد من خارج المملكة والتحقق من صحتها.'),
                    ('2-11-2',
                     'With reference to control 2-12-3 of the Essential Cybersecurity Controls (ECC), the retention period of cybersecurity event logs for telework systems shall not be less than 12 months, in accordance with relevant legislative and regulatory requirements.',
                     'رجوعاً للضابط ٢-١٢-٣ في الضوابط الأساسية للأمن السيبراني، يجب ألا تقل مدة الاحتفاظ بسجلات الأحداث الخاصة بالأمن السيبراني لأنظمة العمل عن بعد عن ١٢ شهراً؛ حسب المتطلبات التشريعية والتنظيمية ذات العلاقة.'),
                ],
            },
            {
                'code': '2-12',
                'name_en': 'Cybersecurity Incident and Threat Management',
                'name_ar': 'إدارة حوادث وتهديدات الأمن السيبراني',
                'order': 12,
                'controls': [
                    ('2-12-1',
                     "In addition to the subcontrols in control 2-13 of the Essential Cybersecurity Controls (ECC), cybersecurity incident and threat management requirements in the entity shall cover, at a minimum, the following:",
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٢-١٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات إدارة حوادث وتهديدات الأمن السيبراني في الجهة، بحد أدنى ما يلي:'),
                    ('2-12-1-1',
                     'Updating cybersecurity incident response plans and contact information within the entity to align with the telework situation, and to ensure the ability to communicate and the readiness of incident response teams.',
                     'تحديث خطط الاستجابة لحوادث الأمن السيبراني ومعلومات التواصل داخل الجهة بما يتوافق مع حالة العمل عن بعد، وبما يضمن القدرة على التواصل وجاهزية فرق الاستجابة للحوادث.'),
                    ('2-12-1-2',
                     'Periodically obtaining threat intelligence (Threat Intelligence) related to telework systems and handling it.',
                     'الحصول على المعلومات الاستباقية (Threat Intelligence) ذات العلاقة بأنظمة العمل عن بعد بشكل دوري والتعامل معها.'),
                    ('2-12-1-3',
                     'Implementing and applying recommendations and alerts regarding cybersecurity incidents and threats issued by the sector regulator or the National Cybersecurity Authority.',
                     'تنفيذ وتطبيق التوصيات والتنبيهات الخاصة بحوادث وتهديدات الأمن السيبراني الصادرة من مشرف القطاع أو الهيئة الوطنية للأمن السيبراني.'),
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
                'code': '3-1',
                'name_en': 'Cloud Computing and Hosting Cybersecurity',
                'name_ar': 'الأمن السيبراني المتعلق بالحوسبة السحابية والاستضافة',
                'order': 1,
                'controls': [
                    ('3-1-1',
                     'In addition to the subcontrols in control 4-2-3 of the Essential Cybersecurity Controls (ECC), cybersecurity requirements for the use of cloud computing and hosting services shall cover, at a minimum, the following:',
                     'بالإضافة للضوابط الفرعية ضمن الضابط ٤-٢-٣ في الضوابط الأساسية للأمن السيبراني، يجب أن تغطي متطلبات الأمن السيبراني الخاصة باستخدام خدمات الحوسبة السحابية والاستضافة، بحد أدنى، ما يلي:'),
                    ('3-1-1-1',
                     'The hosting location of telework systems must be inside the Kingdom.',
                     'موقع استضافة أنظمة العمل عن بعد يجب أن يكون داخل المملكة.'),
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = "Seed the NCA Telework Cybersecurity Controls (TCC-1:2021) framework. Idempotent."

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
            framework_type='NCA_TCC',
            version='1',
            defaults={
                'name': 'NCA Telework Cybersecurity Controls (TCC-1:2021)',
                'description': 'Cybersecurity controls for telework (remote work) systems and services in Saudi Arabian organizations.',
                'issuer': 'National Cybersecurity Authority (NCA)',
                'legislator': nca,
                'is_active': True,
                'metadata': {
                    'full_id': 'TCC-1:2021',
                    'year': 2021,
                    'description_ar': 'ضوابط الأمن السيبراني لأنظمة وخدمات العمل عن بعد في الجهات داخل المملكة العربية السعودية.',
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
                        },
                    )
                    c_count += 1

        self.stdout.write(self.style.SUCCESS(
            f"TCC seeded: framework={'created' if fw_created else 'updated'} "
            f"domains={d_count} subdomains={sd_count} controls={c_count}"
        ))
