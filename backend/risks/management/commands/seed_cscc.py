"""
Management command: seed_cscc

Seeds the NCA Critical Systems Cybersecurity Controls (CSCC-1:2019)
framework. Coexists with ECC, DCC, OTCC, CCC — never modifies them.

English text is verbatim from the NCA CSCC-1:2019 document. Arabic
translations follow the official NCA terminology established in the
DCC, OTCC, and CCC implementations. Acronyms (NCA, ECC, APT, DDoS,
OWASP, API, BYOD, DR) are kept in English in the Arabic text.

Usage:
    python manage.py seed_cscc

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
                'name_en': 'Cybersecurity Strategy',
                'name_ar': 'استراتيجية الأمن السيبراني',
                'order': 1,
                'controls': [
                    ('1-1-1',
                     "In addition to the controls in ECC subdomain 1-1, the organization's cybersecurity strategy must prioritize the support of protecting its critical systems.",
                     'بالإضافة إلى الضوابط في الضابط 1-1 من الضوابط الأساسية للأمن السيبراني، يجب أن تولي استراتيجية الأمن السيبراني للجهة الأولوية لدعم حماية أنظمتها الحساسة.'),
                ],
            },
            {
                'code': '1-2',
                'name_en': 'Cybersecurity Risk Management',
                'name_ar': 'إدارة مخاطر الأمن السيبراني',
                'order': 2,
                'controls': [
                    ('1-2-1',
                     'In addition to the controls in ECC subdomain 1-5, cybersecurity risk management methodology must include at least the following:',
                     'بالإضافة إلى الضوابط في الضابط 1-5 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل منهجية إدارة مخاطر الأمن السيبراني بحد أدنى ما يلي:'),
                    ('1-2-1-1',
                     'Conducting a cybersecurity risk assessment on critical systems at least once annually.',
                     'إجراء تقييم لمخاطر الأمن السيبراني على الأنظمة الحساسة مرة واحدة سنوياً على الأقل.'),
                    ('1-2-1-2',
                     'Creating a cybersecurity risk register for critical systems, and reviewing it at least once every month.',
                     'إعداد سجل مخاطر الأمن السيبراني للأنظمة الحساسة ومراجعته مرة واحدة كل شهر على الأقل.'),
                ],
            },
            {
                'code': '1-3',
                'name_en': 'Cybersecurity in Information Technology Project Management',
                'name_ar': 'الأمن السيبراني ضمن إدارة مشاريع تقنية المعلومات',
                'order': 3,
                'controls': [
                    ('1-3-1',
                     "In addition to the subcontrols in ECC control 1-6-2, cybersecurity requirements of project management and asset (information technology) change management of the organization's critical systems must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-6-2 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة المشاريع وإدارة التغيير في الأصول (تقنية المعلومات) للأنظمة الحساسة للجهة بحد أدنى ما يلي:'),
                    ('1-3-1-1',
                     'Conducting a stress test to ensure the capacity of the various components.',
                     'إجراء اختبار إجهاد (Stress Test) للتأكد من قدرة المكونات المختلفة على الاستيعاب.'),
                    ('1-3-1-2',
                     'Ensuring the implementation of business continuity requirements.',
                     'التأكد من تطبيق متطلبات استمرارية الأعمال.'),
                    ('1-3-2',
                     "In addition to the subcontrols in ECC control 1-6-3, cybersecurity requirements related to software and application development projects of the organization's critical systems must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-6-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني المتعلقة بمشاريع تطوير البرمجيات والتطبيقات للأنظمة الحساسة للجهة بحد أدنى ما يلي:'),
                    ('1-3-2-1',
                     'Conducting a security source code review before the critical system release.',
                     'إجراء مراجعة أمنية للشفرة المصدرية قبل إطلاق النظام الحساس.'),
                    ('1-3-2-2',
                     'Securing the access, storage, documentation and releases of source code.',
                     'تأمين الوصول إلى الشفرة المصدرية وتخزينها وتوثيقها وإصداراتها.'),
                    ('1-3-2-3',
                     'Securing the authenticated Application Programming Interface (API).',
                     'تأمين واجهات برمجة التطبيقات (API) الموثوقة.'),
                    ('1-3-2-4',
                     'Secure and trusted migration of applications from testing environments to production environments, along with deletion of any data, IDs or passwords related to the testing environment before the migration.',
                     'الترحيل الآمن والموثوق للتطبيقات من بيئات الاختبار إلى بيئات الإنتاج، مع حذف أي بيانات أو هويات أو كلمات مرور تتعلق ببيئة الاختبار قبل الترحيل.'),
                ],
            },
            {
                'code': '1-4',
                'name_en': 'Periodical Cybersecurity Review and Audit',
                'name_ar': 'المراجعة والتدقيق الدوري للأمن السيبراني',
                'order': 4,
                'controls': [
                    ('1-4-1',
                     "With reference to ECC control 1-8-1, the organization's cybersecurity function must review the implementation of CSCC at least once annually.",
                     'رجوعاً للضابط 1-8-1 من الضوابط الأساسية للأمن السيبراني، يجب على الإدارة المعنية بالأمن السيبراني في الجهة مراجعة تطبيق ضوابط (CSCC) مرة واحدة سنوياً على الأقل.'),
                    ('1-4-2',
                     'With reference to ECC control 1-8-2, the implementation of CSCC must be reviewed by independent parties within the organization, outside the cybersecurity function at least once every three years.',
                     'رجوعاً للضابط 1-8-2 من الضوابط الأساسية للأمن السيبراني، يجب مراجعة تطبيق ضوابط (CSCC) من قبل أطراف مستقلة داخل الجهة من خارج الإدارة المعنية بالأمن السيبراني، مرة واحدة كل ثلاث سنوات على الأقل.'),
                ],
            },
            {
                'code': '1-5',
                'name_en': 'Cybersecurity in Human Resources',
                'name_ar': 'الأمن السيبراني المتعلق بالموارد البشرية',
                'order': 5,
                'controls': [
                    ('1-5-1',
                     'In addition to the subcontrols in ECC control 1-9-3, personnel cybersecurity requirements prior to employment must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 1-9-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني للعاملين قبل التوظيف بحد أدنى ما يلي:'),
                    ('1-5-1-1',
                     'Screening or vetting candidates for working on critical systems.',
                     'إجراء المسح الأمني (Screening or Vetting) للمرشحين للعمل على الأنظمة الحساسة.'),
                    ('1-5-1-2',
                     'The technical support and development positions for critical systems, must be filled with experienced Saudi professionals.',
                     'يجب شغل وظائف الدعم الفني والتطوير للأنظمة الحساسة بكوادر سعودية ذات خبرة.'),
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
                     'In addition to the controls in ECC subdomain 2-1, cybersecurity requirements for managing information technology assets must include at least the following:',
                     'بالإضافة إلى الضوابط في الضابط 2-1 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة أصول تقنية المعلومات بحد أدنى ما يلي:'),
                    ('2-1-1-1',
                     "Maintaining an annually-updated inventory of critical systems' assets.",
                     'الاحتفاظ بقائمة جرد لأصول الأنظمة الحساسة محدّثة سنوياً.'),
                    ('2-1-1-2',
                     'Identifying assets owners and involving them in the asset management lifecycle for critical systems.',
                     'تحديد ملاك الأصول وإشراكهم في دورة حياة إدارة الأصول للأنظمة الحساسة.'),
                ],
            },
            {
                'code': '2-2',
                'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة هويات الدخول وصلاحيات الوصول',
                'order': 2,
                'controls': [
                    ('2-2-1',
                     'In addition to the subcontrols in ECC control 2-2-3, cybersecurity requirements for identity and access management of critical systems must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-2-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة هويات الدخول وصلاحيات الوصول للأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-2-1-1',
                     'Prohibiting remote access from outside the Kingdom of Saudi Arabia.',
                     'منع الوصول عن بعد من خارج المملكة العربية السعودية.'),
                    ('2-2-1-2',
                     "Restricting remote access from inside the Kingdom of Saudi Arabia and verifying each access attempt by the organization's security operations center, and continuously monitoring activities related to remote access.",
                     'تقييد الوصول عن بعد من داخل المملكة العربية السعودية والتحقق من كل محاولة وصول عبر مركز عمليات الأمن السيبراني التابع للجهة، والمراقبة المستمرة للأنشطة المتعلقة بالوصول عن بعد.'),
                    ('2-2-1-3',
                     'Using multi-factor authentication for all users.',
                     'استخدام التحقق متعدد العوامل (MFA) لجميع المستخدمين.'),
                    ('2-2-1-4',
                     'Using multi-factor authentication for privileged users, and on systems utilized for managing critical systems stated in control 2-3-1-4.',
                     'استخدام التحقق متعدد العوامل (MFA) للمستخدمين ذوي الصلاحيات العالية، وعلى الأنظمة المستخدمة في إدارة الأنظمة الحساسة المذكورة في الضابط 2-3-1-4.'),
                    ('2-2-1-5',
                     'Developing and implementing a high-standard and secure password policy.',
                     'تطوير وتطبيق سياسة كلمات مرور آمنة وعالية المستوى.'),
                    ('2-2-1-6',
                     'Utilizing secure methods and algorithms for storing and processing passwords, such as: Hashing functions.',
                     'استخدام طرق وخوارزميات آمنة لتخزين ومعالجة كلمات المرور، مثل: دوال (Hashing).'),
                    ('2-2-1-7',
                     'Securely managing service accounts for applications and systems, and disabling interactive login from these accounts.',
                     'الإدارة الآمنة لحسابات الخدمات (Service Accounts) للتطبيقات والأنظمة، وتعطيل الدخول التفاعلي من هذه الحسابات.'),
                    ('2-2-1-8',
                     "Prohibiting direct access and interaction with databases for all users except for database administrators. Users' access and interaction with databases must be through applications only, with consideration given to applying security solutions that limit or prohibit visibility of classified data to database administrators.",
                     'منع الوصول والتفاعل المباشر مع قواعد البيانات لجميع المستخدمين باستثناء مديري قواعد البيانات. ويجب أن يكون وصول المستخدمين وتفاعلهم مع قواعد البيانات عبر التطبيقات فقط، مع مراعاة تطبيق حلول أمنية تقيّد أو تمنع اطلاع مديري قواعد البيانات على البيانات المصنفة.'),
                    ('2-2-2',
                     'With reference to ECC subcontrol 2-2-3-5, user identities and access rights to critical systems must be reviewed at least once every three months.',
                     'رجوعاً للضابط الفرعي 2-2-3-5 من الضوابط الأساسية للأمن السيبراني، يجب مراجعة هويات المستخدمين وصلاحيات الوصول إلى الأنظمة الحساسة مرة واحدة كل ثلاثة أشهر على الأقل.'),
                ],
            },
            {
                'code': '2-3',
                'name_en': 'Information System and Information Processing Facilities Protection',
                'name_ar': 'حماية أنظمة وأجهزة معالجة المعلومات',
                'order': 3,
                'controls': [
                    ('2-3-1',
                     'In addition to the subcontrols in ECC control 2-3-3, cybersecurity requirements for protecting critical systems and information processing facilities must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-3-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لحماية الأنظمة الحساسة وأجهزة معالجة المعلومات بحد أدنى ما يلي:'),
                    ('2-3-1-1',
                     'Whitelisting of application and software operation files that are allowed to execute on servers hosting critical systems.',
                     'وضع قوائم بيضاء (Whitelisting) للتطبيقات وملفات تشغيل البرمجيات المسموح بتنفيذها على الخوادم التي تستضيف الأنظمة الحساسة.'),
                    ('2-3-1-2',
                     'Protecting servers hosting critical systems using end-point protection solutions that are approved by the organization.',
                     'حماية الخوادم التي تستضيف الأنظمة الحساسة باستخدام حلول حماية النقاط الطرفية (End-point Protection) المعتمدة لدى الجهة.'),
                    ('2-3-1-3',
                     "Applying security patches and updates at least once every month for external and internet-connected critical systems and at least once every three months for internal critical systems, in line with the organization's approved change managmenet mechanisms.",
                     'تطبيق حزم التحديثات والإصلاحات الأمنية مرة واحدة كل شهر على الأقل للأنظمة الحساسة الخارجية والمتصلة بالإنترنت، ومرة واحدة كل ثلاثة أشهر على الأقل للأنظمة الحساسة الداخلية، بما يتوافق مع آليات إدارة التغيير المعتمدة لدى الجهة.'),
                    ('2-3-1-4',
                     'Allocating specific workstations in an isolated network (Management Network), that is isolated from other networks or services (e.g., email service or internet), to be used by highly privileged accounts.',
                     'تخصيص أجهزة محددة ضمن شبكة معزولة (Management Network) معزولة عن الشبكات أو الخدمات الأخرى (مثل: خدمة البريد الإلكتروني أو الإنترنت)، لاستخدامها من قبل الحسابات ذات الصلاحيات العالية.'),
                    ('2-3-1-5',
                     'Encrypting the network traffic of non-console administrative access for all technical components of critical systems using secure encryption algorithms and protocols.',
                     'تشفير حركة الشبكة للوصول الإداري غير المباشر (Non-console Administrative Access) لجميع المكونات التقنية للأنظمة الحساسة باستخدام خوارزميات وبروتوكولات تشفير آمنة.'),
                    ('2-3-1-6',
                     "Reviewing critical systems' configurations and hardening at least once every six months.",
                     'مراجعة إعدادات الحماية والتحصين (Configurations and Hardening) للأنظمة الحساسة مرة واحدة كل ستة أشهر على الأقل.'),
                    ('2-3-1-7',
                     'Reviewing and changing default configurations, and ensuring the removal of hard-coded, backdoor and/or default passwords, where applicable.',
                     'مراجعة وتغيير الإعدادات المصنعية (Default Configurations)، والتأكد من إزالة كلمات المرور المضمّنة في الشفرة (Hard-coded) والأبواب الخلفية (Backdoor) و/أو كلمات المرور الافتراضية، حيثما ينطبق ذلك.'),
                    ('2-3-1-8',
                     "Protecting systems' logs and critical files from unauthorized access, tampering, illegitimate modification and/or deletion.",
                     'حماية سجلات الأنظمة والملفات الحساسة من الوصول غير المصرح به، أو التلاعب، أو التعديل غير المشروع، و/أو الحذف.'),
                ],
            },
            {
                'code': '2-4',
                'name_en': 'Networks Security Management',
                'name_ar': 'إدارة أمن الشبكات',
                'order': 4,
                'controls': [
                    ('2-4-1',
                     "In addition to the subcontrols in ECC control 2-5-3, cybersecurity requirements of critical systems' network security management must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-5-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة أمن شبكات الأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-4-1-1',
                     "Logically and/or physically segregating and isolating critical systems' networks.",
                     'تقسيم وعزل شبكات الأنظمة الحساسة منطقياً و/أو مادياً.'),
                    ('2-4-1-2',
                     'Reviewing firewall rules and access lists, at least once every six months.',
                     'مراجعة قواعد جدران الحماية وقوائم الوصول مرة واحدة كل ستة أشهر على الأقل.'),
                    ('2-4-1-3',
                     'Prohibiting direct connection between local network devices and critical systems, unless those devices are scanned to ensure they have security controls that meet the acceptable security levels for critical systems.',
                     'منع الاتصال المباشر بين أجهزة الشبكة المحلية والأنظمة الحساسة، ما لم يتم فحص تلك الأجهزة للتأكد من امتلاكها ضوابط أمنية تستوفي المستويات الأمنية المقبولة للأنظمة الحساسة.'),
                    ('2-4-1-4',
                     'Prohibiting critical systems from connecting to a wireless network.',
                     'منع اتصال الأنظمة الحساسة بالشبكات اللاسلكية.'),
                    ('2-4-1-5',
                     'Protecting against Advanced Persistent Threats (APT) at the network layer.',
                     'الحماية من التهديدات المتقدمة المستمرة (APT) على طبقة الشبكة.'),
                    ('2-4-1-6',
                     'Prohibiting connection to the internet for critical systems that provide internal services to the organization and have no strong need to be accessed from outside the organization.',
                     'منع اتصال الأنظمة الحساسة التي تقدم خدمات داخلية للجهة ولا توجد حاجة قوية للوصول إليها من خارج الجهة بالإنترنت.'),
                    ('2-4-1-7',
                     'Critical systems that provide services to a limited number of organizations (not individuals), shall use networks isolated from the Internet.',
                     'يجب على الأنظمة الحساسة التي تقدم خدمات لعدد محدود من الجهات (وليس الأفراد) استخدام شبكات معزولة عن الإنترنت.'),
                    ('2-4-1-8',
                     'Protecting against Distributed Denial of Service (DDoS) attacks to limit risks arising from these attacks.',
                     'الحماية من هجمات حجب الخدمة الموزعة (DDoS) للحد من المخاطر الناتجة عن هذه الهجمات.'),
                    ('2-4-1-9',
                     "Allowing only whitelisting for critical systems' firewall access lists.",
                     'السماح فقط بالقوائم البيضاء (Whitelisting) في قوائم الوصول لجدران حماية الأنظمة الحساسة.'),
                ],
            },
            {
                'code': '2-5',
                'name_en': 'Mobile Devices Security',
                'name_ar': 'أمن الأجهزة المحمولة',
                'order': 5,
                'controls': [
                    ('2-5-1',
                     'In addition to the subcontrols in ECC control 2-6-3, cybersecurity requirements for mobile devices security and BYOD in the organization must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-6-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني للأجهزة المحمولة والأجهزة الشخصية (BYOD) في الجهة بحد أدنى ما يلي:'),
                    ('2-5-1-1',
                     'Prohibting access to critical systems from mobile devices except for a temporary period only, after assessing the risks and obtaining the necessary approvals from the cybersecurity function in the organization.',
                     'منع الوصول إلى الأنظمة الحساسة من الأجهزة المحمولة إلا لفترة مؤقتة فقط، بعد تقييم المخاطر والحصول على الموافقات اللازمة من الإدارة المعنية بالأمن السيبراني في الجهة.'),
                    ('2-5-1-2',
                     'Implementing full disk encryption for mobile devices with access to critical systems.',
                     'تطبيق التشفير الكامل للقرص (Full Disk Encryption) للأجهزة المحمولة التي لديها صلاحية الوصول إلى الأنظمة الحساسة.'),
                ],
            },
            {
                'code': '2-6',
                'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات',
                'order': 6,
                'controls': [
                    ('2-6-1',
                     'In addition to the subcontrols in ECC control 2-7-3, cybersecurity requirements for protecting and handling data and information must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-7-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لحماية البيانات والمعلومات والتعامل معها بحد أدنى ما يلي:'),
                    ('2-6-1-1',
                     "Prohibting the use of critical systems' data in any environment other than production environment, except after applying strict controls for protecting that data, such as: data masking or data scrambling techniques.",
                     'حظر استخدام بيانات الأنظمة الحساسة في أي بيئة غير بيئة الإنتاج، إلا بعد تطبيق ضوابط صارمة لحماية تلك البيانات، مثل: تقنيات إخفاء البيانات (Data Masking) أو تشويش البيانات (Data Scrambling).'),
                    ('2-6-1-2',
                     'Classifying all data within critical systems.',
                     'تصنيف جميع البيانات داخل الأنظمة الحساسة.'),
                    ('2-6-1-3',
                     'Protecting classified data of critical systems using data leakage prevention techniques.',
                     'حماية البيانات المصنفة للأنظمة الحساسة باستخدام تقنيات منع تسرب البيانات (Data Leakage Prevention).'),
                    ('2-6-1-4',
                     'Identifying retention period for critical systems-associated data, in accordance with relevant legislations. Only required data must be retained in critical systems production environments.',
                     'تحديد فترة الاحتفاظ بالبيانات المرتبطة بالأنظمة الحساسة وفقاً للتشريعات ذات العلاقة. ويجب الاحتفاظ بالبيانات اللازمة فقط في بيئات إنتاج الأنظمة الحساسة.'),
                    ('2-6-1-5',
                     "Prohibting the transfer of any critical systems' data from production environment to any other environment.",
                     'حظر نقل أي بيانات للأنظمة الحساسة من بيئة الإنتاج إلى أي بيئة أخرى.'),
                ],
            },
            {
                'code': '2-7',
                'name_en': 'Cryptography',
                'name_ar': 'التشفير',
                'order': 7,
                'controls': [
                    ('2-7-1',
                     'In addition to the subcontrols in ECC control 2-8-3, cybersecurity requirements for cryptography must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-8-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني للتشفير بحد أدنى ما يلي:'),
                    ('2-7-1-1',
                     "Encrypting all critical systems' data-in-transit.",
                     'تشفير جميع بيانات الأنظمة الحساسة أثناء انتقالها (Data-in-Transit).'),
                    ('2-7-1-2',
                     'Encrypting all critical systems data-at-rest at the level of files, database or certain columns within database.',
                     'تشفير جميع بيانات الأنظمة الحساسة أثناء تخزينها (Data-at-Rest) على مستوى الملفات أو قواعد البيانات أو أعمدة معينة داخل قواعد البيانات.'),
                    ('2-7-1-3',
                     'Using secure and up-to-date methods, algorithms, keys and devices in accordance with what NCA issues in this regard.',
                     'استخدام طرق وخوارزميات ومفاتيح وأجهزة آمنة ومحدّثة وفقاً لما تصدره الهيئة الوطنية للأمن السيبراني (NCA) بهذا الشأن.'),
                ],
            },
            {
                'code': '2-8',
                'name_en': 'Backup and Recovery Management',
                'name_ar': 'إدارة النسخ الاحتياطية',
                'order': 8,
                'controls': [
                    ('2-8-1',
                     'In addition to the subcontrols in ECC control 2-9-3, cybersecurity requirements for backup and recovery management must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-9-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة النسخ الاحتياطية والاستعادة بحد أدنى ما يلي:'),
                    ('2-8-1-1',
                     'Scope and coverage of online and offline backups shall cover all critical systems.',
                     'يجب أن يغطي نطاق وتغطية النسخ الاحتياطية المتصلة (Online) وغير المتصلة (Offline) جميع الأنظمة الحساسة.'),
                    ('2-8-1-2',
                     "Performing backup within planned intervals, according to the organization's risk assessment. NCA recommends performing backup for critical systems on a daily basis.",
                     'تنفيذ النسخ الاحتياطي ضمن فترات مخططة وفقاً لتقييم المخاطر في الجهة. وتوصي الهيئة الوطنية للأمن السيبراني (NCA) بإجراء النسخ الاحتياطي للأنظمة الحساسة بشكل يومي.'),
                    ('2-8-1-3',
                     "Securing access, storage and transfer of critical systems' backups and storage media, and protecting it from destruction, unauthorized access or modification.",
                     'تأمين الوصول والتخزين والنقل للنسخ الاحتياطية للأنظمة الحساسة ووسائط التخزين الخاصة بها، وحمايتها من الإتلاف أو الوصول غير المصرح به أو التعديل.'),
                    ('2-8-2',
                     'With reference to ECC subcontrol 2-9-3-3, a periodical test must be conducted at least once every three months in order to determine the efficiency of recovering critical systems backups.',
                     'رجوعاً للضابط الفرعي 2-9-3-3 من الضوابط الأساسية للأمن السيبراني، يجب إجراء اختبار دوري مرة واحدة كل ثلاثة أشهر على الأقل لتحديد كفاءة استعادة النسخ الاحتياطية للأنظمة الحساسة.'),
                ],
            },
            {
                'code': '2-9',
                'name_en': 'Vulnerabilities Management',
                'name_ar': 'إدارة الثغرات',
                'order': 9,
                'controls': [
                    ('2-9-1',
                     'In addition to the subcontrols in ECC control 2-10-3, cybersecurity requirements for technical vulnerabilities management of critical systems must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-10-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة الثغرات التقنية للأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-9-1-1',
                     'Utilizing trusted methods and tools for vulnerabilities assessments.',
                     'استخدام طرق وأدوات موثوقة لتقييم الثغرات.'),
                    ('2-9-1-2',
                     'Assessing and remediating vulnerabilities (by installing security updates and patches) on technical components of critical systems at least once every month for external and internet-connected critical systems, and at least once every three months for internal critical systems.',
                     'تقييم ومعالجة الثغرات (عن طريق تثبيت التحديثات والإصلاحات الأمنية) في المكونات التقنية للأنظمة الحساسة مرة واحدة كل شهر على الأقل للأنظمة الحساسة الخارجية والمتصلة بالإنترنت، ومرة واحدة كل ثلاثة أشهر على الأقل للأنظمة الحساسة الداخلية.'),
                    ('2-9-1-3',
                     'Immediately remediating for critical vulnerabilities, in line with change management processes approved by the organization.',
                     'المعالجة الفورية للثغرات الحرجة، بما يتوافق مع عمليات إدارة التغيير المعتمدة لدى الجهة.'),
                    ('2-9-2',
                     "With reference to ECC subcontrol 2-10-3-1, vulnerabilities assessments must be conducted on critical systems' technical components at least once every month.",
                     'رجوعاً للضابط الفرعي 2-10-3-1 من الضوابط الأساسية للأمن السيبراني، يجب إجراء تقييمات الثغرات على المكونات التقنية للأنظمة الحساسة مرة واحدة كل شهر على الأقل.'),
                ],
            },
            {
                'code': '2-10',
                'name_en': 'Penetration Testing',
                'name_ar': 'اختبار الاختراق',
                'order': 10,
                'controls': [
                    ('2-10-1',
                     'In addition to the subcontrols in ECC control 2-11-3, cybersecurity requirements for penetration testing on critical systems must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-11-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لاختبار الاختراق على الأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-10-1-1',
                     "Scope of penetration tests must cover all of the critical systems' technical components and all its internal and external services.",
                     'يجب أن يغطي نطاق اختبارات الاختراق جميع المكونات التقنية للأنظمة الحساسة وجميع خدماتها الداخلية والخارجية.'),
                    ('2-10-1-2',
                     'Conducting penetration tests by a qualified team.',
                     'إجراء اختبارات الاختراق من قبل فريق مؤهل.'),
                    ('2-10-2',
                     'With reference to ECC subcontrol 2-11-3-2, penetration tests must be conducted on critical systems at least once every six months.',
                     'رجوعاً للضابط الفرعي 2-11-3-2 من الضوابط الأساسية للأمن السيبراني، يجب إجراء اختبارات الاختراق على الأنظمة الحساسة مرة واحدة كل ستة أشهر على الأقل.'),
                ],
            },
            {
                'code': '2-11',
                'name_en': 'Cybersecurity Event Logs and Monitoring Management',
                'name_ar': 'إدارة سجلات الأحداث ومراقبة الأمن السيبراني',
                'order': 11,
                'controls': [
                    ('2-11-1',
                     'In addition to the subcontrols in ECC control 2-12-3, cybersecurity requirements for event logs and monitoring management for critical systems must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-12-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة سجلات الأحداث والمراقبة للأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-11-1-1',
                     'Activating cybersecurity event logs on all technical components of critical systems.',
                     'تفعيل سجلات أحداث الأمن السيبراني على جميع المكونات التقنية للأنظمة الحساسة.'),
                    ('2-11-1-2',
                     'Activating and monitoring of alerts and event logs related to file integrity management.',
                     'تفعيل ومراقبة التنبيهات وسجلات الأحداث المتعلقة بإدارة سلامة الملفات (File Integrity Management).'),
                    ('2-11-1-3',
                     'Monitoring and analyzing user behavior.',
                     'مراقبة وتحليل سلوك المستخدم.'),
                    ('2-11-1-4',
                     'Monitoring critical systems security events around the clock.',
                     'مراقبة أحداث الأمن السيبراني للأنظمة الحساسة على مدار الساعة.'),
                    ('2-11-1-5',
                     'Maintaining and protecting critical systems security events logs. The log shall include all details (e.g., time, date, ID and affected system).',
                     'الاحتفاظ بسجلات أحداث الأمن السيبراني للأنظمة الحساسة وحمايتها. ويجب أن يتضمن السجل جميع التفاصيل (مثل: الوقت، والتاريخ، والهوية، والنظام المتأثر).'),
                    ('2-11-2',
                     "With reference to ECC subcontrol 2-12-3-5, retention period of cybersecurity's critical systems event logs must be 18 months minimum, in accordance with relevant legislative and regulatory requirements.",
                     'رجوعاً للضابط الفرعي 2-12-3-5 من الضوابط الأساسية للأمن السيبراني، يجب أن تكون فترة الاحتفاظ بسجلات أحداث الأمن السيبراني للأنظمة الحساسة 18 شهراً على الأقل، وفقاً للمتطلبات التشريعية والتنظيمية ذات العلاقة.'),
                ],
            },
            {
                'code': '2-12',
                'name_en': 'Web Application Security',
                'name_ar': 'أمن تطبيقات الويب',
                'order': 12,
                'controls': [
                    ('2-12-1',
                     "In addition to the subcontrols in ECC control 2-15-3, cybersecurity requirements for external web applications for the organization's critical systems must include at least the following:",
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 2-15-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لتطبيقات الويب الخارجية للأنظمة الحساسة للجهة بحد أدنى ما يلي:'),
                    ('2-12-1-1',
                     'Secure session management, including session authenticity, session lockout and session timeout.',
                     'الإدارة الآمنة لجلسات الاتصال، ويشمل ذلك موثوقية الجلسات (Authenticity) وإقفالها (Lockout) وإنهاء مهلتها (Timeout).'),
                    ('2-12-1-2',
                     'Applying the minimum standards of Open Web Application Security Project (OWASP) Top Ten.',
                     'تطبيق الحد الأدنى من معايير قائمة أعلى عشرة مخاطر لمشروع OWASP (OWASP Top Ten).'),
                    ('2-12-2',
                     'With reference to ECC subcontrol 2-15-3-2, multi-tier architecture principle, with minimum 3 tiers, must be used.',
                     'رجوعاً للضابط الفرعي 2-15-3-2 من الضوابط الأساسية للأمن السيبراني، يجب استخدام مبدأ المعمارية متعددة الطبقات (Multi-tier Architecture) بحد أدنى 3 طبقات.'),
                ],
            },
            {
                'code': '2-13',
                'name_en': 'Application Security',
                'name_ar': 'أمن التطبيقات',
                'order': 13,
                'controls': [
                    ('2-13-1',
                     "Cybersecurity requirements for critical systems' internal applications must be defined, documented, and approved.",
                     'يجب تحديد متطلبات الأمن السيبراني للتطبيقات الداخلية للأنظمة الحساسة وتوثيقها واعتمادها.'),
                    ('2-13-2',
                     "The cybersecurity requirements for critical systems' internal applications must be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني للتطبيقات الداخلية للأنظمة الحساسة.'),
                    ('2-13-3',
                     "The cybersecurity requirements for critical systems' internal applications must include at least the following:",
                     'يجب أن تشمل متطلبات الأمن السيبراني للتطبيقات الداخلية للأنظمة الحساسة بحد أدنى ما يلي:'),
                    ('2-13-3-1',
                     'Adopting multi-tier architecture principle, provided that number of tiers is not less than three.',
                     'اعتماد مبدأ المعمارية متعددة الطبقات (Multi-tier Architecture) على ألا يقل عدد الطبقات عن ثلاث.'),
                    ('2-13-3-2',
                     'Using secure protocols (e.g., HTTPS).',
                     'استخدام بروتوكولات آمنة (مثل: HTTPS).'),
                    ('2-13-3-3',
                     'Outlining the acceptable use policy for users.',
                     'وضع سياسة الاستخدام المقبول للمستخدمين.'),
                    ('2-13-3-4',
                     'Secure session management, including session authenticity, session lockout and session timeout.',
                     'الإدارة الآمنة لجلسات الاتصال، ويشمل ذلك موثوقية الجلسات (Authenticity) وإقفالها (Lockout) وإنهاء مهلتها (Timeout).'),
                    ('2-13-4',
                     'The cybersecurity requirements for critical systems internal applications must be reviewed periodically.',
                     'يجب مراجعة متطلبات الأمن السيبراني للتطبيقات الداخلية للأنظمة الحساسة دورياً.'),
                ],
            },
        ],
    },
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 3 — Cybersecurity Resilience | صمود الأمن السيبراني
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '3',
        'name_en': 'Cybersecurity Resilience',
        'name_ar': 'صمود الأمن السيبراني',
        'order': 3,
        'subdomains': [
            {
                'code': '3-1',
                'name_en': 'Cybersecurity Resilience Aspects of Business Continuity Management (BCM)',
                'name_ar': 'جوانب صمود الأمن السيبراني في إدارة استمرارية الأعمال',
                'order': 1,
                'controls': [
                    ('3-1-1',
                     'In addition to the subcontrols in ECC control 3-1-3, cybersecurity requirements for business continuity management must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 3-1-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني لإدارة استمرارية الأعمال بحد أدنى ما يلي:'),
                    ('3-1-1-1',
                     'Establishing a disaster recovery center for critical systems.',
                     'إنشاء مركز تعافٍ من الكوارث للأنظمة الحساسة.'),
                    ('3-1-1-2',
                     'Incorporating critical systems within disaster recovery plans.',
                     'تضمين الأنظمة الحساسة ضمن خطط التعافي من الكوارث.'),
                    ('3-1-1-3',
                     'Conducting periodical tests to ensure the efficiency of disaster recovery plans for critical systems, at least once annually.',
                     'إجراء اختبارات دورية للتأكد من كفاءة خطط التعافي من الكوارث للأنظمة الحساسة، مرة واحدة سنوياً على الأقل.'),
                    ('3-1-1-4',
                     'NCA recommends conducting periodical live Disaster Recovery (DR) test for critical systems.',
                     'توصي الهيئة الوطنية للأمن السيبراني (NCA) بإجراء اختبارات حية دورية للتعافي من الكوارث (DR) للأنظمة الحساسة.'),
                ],
            },
        ],
    },
    # ════════════════════════════════════════════════════════════════════
    # DOMAIN 4 — Third-Party and Cloud Computing Cybersecurity
    # ════════════════════════════════════════════════════════════════════
    {
        'code': '4',
        'name_en': 'Third-Party and Cloud Computing Cybersecurity',
        'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية والحوسبة السحابية',
        'order': 4,
        'subdomains': [
            {
                'code': '4-1',
                'name_en': 'Third-Party Cybersecurity',
                'name_ar': 'الأمن السيبراني المتعلق بالأطراف الخارجية',
                'order': 1,
                'controls': [
                    ('4-1-1',
                     'In addition to the controls in ECC subdomain 4-1, cybersecurity requirements for contracts and agreements with third-parties must include at least the following:',
                     'بالإضافة إلى الضوابط في الضابط 4-1 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني للعقود والاتفاقيات مع الأطراف الخارجية بحد أدنى ما يلي:'),
                    ('4-1-1-1',
                     'Screening or vetting of outsourcing and managed services companies and personnel who work on critical systems.',
                     'إجراء المسح الأمني (Screening or Vetting) لشركات الإسناد والخدمات المُدارة وموظفيها الذين يعملون على الأنظمة الحساسة.'),
                    ('4-1-1-2',
                     'Outsourcing and managed services of critical systems must rely on Saudi companies and organizations, in accordance with the relevant legislative and regulatory requirements.',
                     'يجب أن تعتمد خدمات الإسناد والخدمات المُدارة للأنظمة الحساسة على شركات وجهات سعودية، وفقاً للمتطلبات التشريعية والتنظيمية ذات العلاقة.'),
                ],
            },
            {
                'code': '4-2',
                'name_en': 'Cloud Computing and Hosting Cybersecurity',
                'name_ar': 'الأمن السيبراني للحوسبة السحابية والاستضافة',
                'order': 2,
                'controls': [
                    ('4-2-1',
                     'In addition to the subcontrols in ECC control 4-2-3, cybersecurity requirements related to the use of hosting and cloud computing services must include at least the following:',
                     'بالإضافة إلى الضوابط الفرعية ضمن الضابط 4-2-3 من الضوابط الأساسية للأمن السيبراني، يجب أن تشمل متطلبات الأمن السيبراني المتعلقة باستخدام خدمات الاستضافة والحوسبة السحابية بحد أدنى ما يلي:'),
                    ('4-2-1-1',
                     "Hosting of critical systems and any part of their technical components must be inside the organization or within cloud computing services provided by government organizations or Saudi companies that are in compliance with NCA's Cloud Cybersecurity Controls (CCC), taking into account the classification of the hosted data.",
                     'يجب أن تكون استضافة الأنظمة الحساسة وأي جزء من مكوناتها التقنية داخل الجهة أو ضمن خدمات الحوسبة السحابية المقدمة من جهات حكومية أو شركات سعودية ملتزمة بضوابط الأمن السيبراني للحوسبة السحابية (CCC) الصادرة عن الهيئة الوطنية للأمن السيبراني (NCA)، مع مراعاة تصنيف البيانات المستضافة.'),
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = "Seed the NCA Critical Systems Cybersecurity Controls (CSCC-1:2019) framework. Idempotent."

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
            framework_type='NCA_CSCC',
            version='1',
            defaults={
                'name': 'NCA Critical Systems Cybersecurity Controls (CSCC-1:2019)',
                'description': 'Cybersecurity controls for critical systems in Saudi Arabian organizations.',
                'issuer': 'National Cybersecurity Authority (NCA)',
                'legislator': nca,
                'is_active': True,
                'metadata': {
                    'full_id': 'CSCC-1:2019',
                    'year': 2019,
                    'description_ar': 'ضوابط الأمن السيبراني للأنظمة الحساسة في الجهات داخل المملكة العربية السعودية.',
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
            f"CSCC seeded: framework={'created' if fw_created else 'updated'} "
            f"domains={d_count} subdomains={sd_count} controls={c_count}"
        ))
