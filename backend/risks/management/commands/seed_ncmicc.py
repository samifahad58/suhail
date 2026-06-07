"""
Management command: seed_ncmicc

Seeds the NCA Cybersecurity Controls for Private Sector Entities Excluding
Critical Infrastructure (NCMICC v1.0) framework. Coexists with all other
NCA frameworks — never modifies them.

Per-control Tier A and Tier B values (Mandatory / Recommended) are stored
in the `classification_applicability` JSONField as:
  {"tier_a": "mandatory"|"recommended", "tier_b": "mandatory"|"recommended"}

NOTE: Subdomain 3-2 (Cloud Computing and Hosting Cybersecurity) is created
as a structural placeholder. Its 5 controls were truncated from the source
prompt and are intentionally not seeded. Re-run this command after adding
the missing 3-2 controls to the DOMAINS list — get_or_create makes it safe.

Usage:
    python manage.py seed_ncmicc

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


def t(tier_a: str, tier_b: str) -> dict:
    """Build the {tier_a, tier_b} applicability dict."""
    return {"tier_a": tier_a, "tier_b": tier_b}


# Shorthand
MM = t("mandatory", "mandatory")
MR = t("mandatory", "recommended")


# Each control tuple: (code, name_en, name_ar, applicability_dict)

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
                'code': '1-1', 'name_en': 'Cybersecurity Management',
                'name_ar': 'إدارة الأمن السيبراني', 'order': 1,
                'controls': [
                    ('1-1-1',
                     'A dedicated Cybersecurity Function shall be established within the Organization, reporting directly to the Head of the Organization or his/her authorized delegate, and shall be independent from the IT Function.',
                     'يجب إنشاء وحدة إدارية معنية بالأمن السيبراني في الجهة، وترتبط برئيس الجهة، أو من يفوضه بذلك. وتكون مستقلة عن وحدة تقنية المعلومات.',
                     MR),
                    ('2-1-1',
                     'The leadership of the Cybersecurity Function, along with its supervisory and sensitive positions, shall be occupied by full-time, highly qualified Saudi nationals specialized in cybersecurity.',
                     'يجب أن يشغل رئاسة الإدارة المعنية بالأمن السيبراني والوظائف الإشرافية والحساسة بها مواطنون متفرغون وذو كفاءة عالية في مجال الأمن السيبراني.',
                     MR),
                    ('3-1-1',
                     'The Authorizing Official shall define, document, and approve the cybersecurity governance organizational structure, roles, and responsibilities of the Organization, assign relevant personnel, and provide the necessary support for enforcement, taking into account the avoidance of conflict of interest.',
                     'يجب على صاحب الصلاحية تحديد وتوثيق واعتماد الهيكل التنظيمي للحوكمة والأدوار والمسؤوليات الخاصة بالأمن السيبراني للجهة، وتكليف الأشخاص المعنيين بها، كما يجب تقديم الدعم اللازم لإنفاذ ذلك، مع الأخذ بالاعتبار عدم تعارض المصالح.',
                     MR),
                ],
            },
            {
                'code': '1-2', 'name_en': 'Cybersecurity Policies and Procedures',
                'name_ar': 'سياسات وإجراءات الأمن السيبراني', 'order': 2,
                'controls': [
                    ('1-2-1',
                     'Cybersecurity policies shall be defined, documented, approved, and disseminated to relevant personnel within the Organization.',
                     'يجب تحديد سياسات الأمن السيبراني وتوثيقها، واعتمادها ونشرها على العاملين المعنيين بها في الجهة.',
                     MR),
                    ('2-2-1',
                     "The Cybersecurity Function shall ensure the implementation of cybersecurity policies within the Organization.",
                     'يجب على الوحدة الإدارية المعنية بالأمن السيبراني في الجهة ضمان تطبيق سياسات الأمن السيبراني في الجهة.',
                     MR),
                    ('3-2-1',
                     "The Cybersecurity Function shall periodically review the Organization's cybersecurity policies.",
                     'يجب على الوحدة الإدارية المعنية بالأمن السيبراني في الجهة مراجعة سياسات الأمن السيبراني في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '1-3', 'name_en': 'Cybersecurity Risk Management',
                'name_ar': 'إدارة مخاطر الأمن السيبراني', 'order': 3,
                'controls': [
                    ('1-3-1',
                     'The cybersecurity risk management methodology and procedures shall be defined, documented, and approved within the Organization.',
                     'يجب تحديد منهجية إدارة مخاطر الأمن السيبراني وإجراءاتها في الجهة وتوثيقها واعتمادها.',
                     MR),
                    ('2-3-1',
                     'The cybersecurity risk management methodology and procedures shall be implemented within the Organization.',
                     'يجب تطبيق منهجية إدارة مخاطر الأمن السيبراني وإجراءاتها في الجهة.',
                     MR),
                    ('3-3-1',
                     'The cybersecurity risk management methodology and procedures shall be periodically reviewed.',
                     'يجب مراجعة منهجية إدارة مخاطر الأمن السيبراني وإجراءاتها في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '1-4', 'name_en': 'Cybersecurity Periodic Review and Audit',
                'name_ar': 'المراجعة والتدقيق الدوري للأمن السيبراني', 'order': 4,
                'controls': [
                    ('1-4-1',
                     "Cybersecurity controls shall be reviewed and audited by a party independent from the Cybersecurity Function and in accordance with the Authority's directives, to assess the Organization's compliance with the Cybersecurity Controls for Private Sector Entities Excluding Critical Infrastructure.",
                     'يجب مراجعة ضوابط الأمن السيبراني وتدقيقها، من قبل طرف مستقل عن الوحدة الإدارية المعنية بالأمن السيبراني في الجهة ووفق ما تقره الهيئة؛ لتقييم التزام الجهة بضوابط الأمن السيبراني لجهات القطاع الخاص من غير ذات البنى التحتية الحساسة.',
                     MR),
                    ('2-4-1',
                     'The Cybersecurity Function shall periodically review the implementation of cybersecurity controls.',
                     'يجب على الوحدة الإدارية المعنية بالأمن السيبراني في الجهة مراجعة تطبيق ضوابط الأمن السيبراني دوريا.',
                     MR),
                ],
            },
            {
                'code': '1-5', 'name_en': 'Cybersecurity Awareness and Training Program',
                'name_ar': 'برنامج التوعية والتدريب بالأمن السيبراني', 'order': 5,
                'controls': [
                    ('1-5-1',
                     'Cybersecurity awareness programs shall include the main topics related to cybersecurity that are essential for protecting the Organization from cyber threats (such as phishing, ransomware, strong passwords, social media best practices, and reporting incidents and suspicious behavior). They shall be tailored to the duties and needs of personnel.',
                     'يجب أن تشتمل برامج التوعية بالأمن السيبراني، على الموضوعات الرئيسية ذات الصلة بالأمن السيبراني والمهمة في حماية الجهة من التهديدات السيبرانية (مثل: التصيد الإلكتروني، وبرامج الفدية وكلمات المرور القوية واتباع أفضل الممارسات على وسائل التواصل الاجتماعي، والإبلاغ عن الحوادث والسلوكيات المشبوهة. ويجب أن تكون مخصصة، حسب مهمات الموظفين واحتياجاتهم.',
                     MR),
                    ('2-5-1',
                     "The Organization's approved cybersecurity awareness programs shall be implemented.",
                     'يجب تطبيق برامج التوعية بالأمن السيبراني المعتمدة من الجهة.',
                     MR),
                    ('3-5-1',
                     "The Organization's approved cybersecurity awareness programs shall be periodically reviewed.",
                     'يجب مراجعة برامج التوعية بالأمن السيبراني المعتمدة من الجهة دوريا.',
                     MR),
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
                'code': '2-1', 'name_en': 'Asset Management', 'name_ar': 'إدارة الأصول', 'order': 1,
                'controls': [
                    ('1-1-2',
                     "Cybersecurity requirements for managing the Organization's information and technology assets shall be defined, documented, and approved.",
                     'يجب تحديد متطلبات الأمن السيبراني لإدارة الأصول المعلوماتية والتقنية للجهة، وتوثيقها واعتمادها.',
                     MM),
                    ('2-1-2',
                     "Cybersecurity requirements for managing the Organization's information and technology assets shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة الأصول المعلوماتية والتقنية للجهة.',
                     MM),
                    ('3-1-2',
                     "Cybersecurity requirements for managing the Organization's information and technology assets shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة الأصول المعلوماتية والتقنية للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-2', 'name_en': 'Identity and Access Management',
                'name_ar': 'إدارة هويات الدخول والصلاحيات', 'order': 2,
                'controls': [
                    ('1-2-2',
                     'Cybersecurity requirements for identity and access management within the Organization shall be defined, documented, and approved. They shall cover, at minimum, the following:',
                     'يجب تحديد متطلبات الأمن السيبراني لإدارة هويات الدخول والصلاحيات في الجهة، وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-2-2',
                     'User Authentication based on secure management of usernames and passwords.',
                     'التحقق من هوية المستخدم (User Authentication) بناءً على الإدارة الآمنة لاسم المستخدم وكلمة المرور.',
                     MM),
                    ('2-1-2-2',
                     'Multi-Factor Authentication (MFA) for remote access including email and external applications.',
                     'التحقق من الهوية متعدد العناصر (Multi-Factor Authentication MFA) لعمليات الدخول عن بعد بما يشمل البريد الإلكتروني، والتطبيقات الخارجية.',
                     MM),
                    ('3-1-2-2',
                     'User authorization management based on access control principles: Need-to-Know and Need-to-Use, Least Privilege, and Segregation of Duties.',
                     'إدارة تصاريح المستخدمين وصلاحياتهم (Authorization) بناء على مبادئ التحكم بالدخول والصلاحيات: مبدأ الحاجة إلى المعرفة والاستخدام (Need-to-Know and Need-to-Use) ومبدأ الحد الأدنى من الصلاحيات والامتيازات (Least Privilege) ومبدأ فصل المهمات (Segregation of Duties).',
                     MM),
                    ('4-1-2-2',
                     'Privileged Access Management (PAM).',
                     'إدارة الصلاحيات الهامة والحساسة (Privileged Access Management).',
                     MR),
                    ('5-1-2-2',
                     'Periodic review of identities and access privileges.',
                     'المراجعة الدورية لهويات الدخول والصلاحيات.',
                     MM),
                    ('2-2-2',
                     'Cybersecurity requirements for identity and access management within the Organization shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة هويات الدخول والصلاحيات في الجهة.',
                     MM),
                    ('3-2-2',
                     'Cybersecurity requirements for identity and access management within the Organization shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة هويات الدخول والصلاحيات في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-3', 'name_en': 'Information System and Information Processing Facilities Protection',
                'name_ar': 'حماية الأنظمة وأجهزة معالجة المعلومات', 'order': 3,
                'controls': [
                    ('1-3-2',
                     "Cybersecurity requirements for protecting the Organization's information systems and information processing facilities shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لحماية الأنظمة وأجهزة معالجة المعلومات للجهة، وتوثيقها، واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-3-2',
                     'Protection against viruses, suspicious software and activities, and malware on servers, user devices, and mobile devices using modern protection technologies and mechanisms, with secure management.',
                     'الحماية من الفيروسات والبرامج والأنشطة المشبوهة، والبرمجيات الضارة (Malware) على الخوادم، وأجهزة المستخدمين والأجهزة المحمولة باستخدام تقنيات الحماية الحديثة، وآلياتها وإدارتها بشكل آمن.',
                     MM),
                    ('2-1-3-2',
                     'Changing default configurations, such as deactivating unnecessary services, changing default passwords, and restricting the use of removable media.',
                     'تغيير الإعدادات الافتراضية مثل إلغاء تنشيط الخدمات غير الضرورية، تغيير كلمات المرور الافتراضية، وتقييد استخدام الوسائط القابلة للإزالة.',
                     MM),
                    ('3-1-3-2',
                     'Centralized Clock Synchronization from an accurate and trusted source, including those provided by the Saudi Standards, Metrology and Quality Organization (SASO).',
                     'مزامنة التوقيت (Clock Synchronization) مركزياً ومن مصدر دقيق وموثوق ومن هذه المصادر ما توفره الهيئة السعودية للمواصفات والمقاييس والجودة.',
                     MM),
                    ('2-3-2',
                     "Cybersecurity requirements for protecting the Organization's information systems and information processing facilities shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية الأنظمة وأجهزة معالجة المعلومات للجهة.',
                     MM),
                    ('3-3-2',
                     "Cybersecurity requirements for protecting the Organization's information systems and information processing facilities shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لحماية الأنظمة وأجهزة معالجة المعلومات للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-4', 'name_en': 'Email Protection',
                'name_ar': 'حماية البريد الإلكتروني', 'order': 4,
                'controls': [
                    ('1-4-2',
                     "Cybersecurity requirements for protecting the Organization's email shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لحماية البريد الإلكتروني للجهة وتوثيقها، واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-4-2',
                     'Analysis and filtering of email messages, particularly phishing emails and spam emails, using modern email protection technologies and mechanisms.',
                     'تحليل رسائل البريد الإلكتروني، وتصفيتها (Filtering) وبخاصة رسائل التصيد الإلكتروني Phishing Email والرسائل الاقتحامية (Spam Emails) باستخدام تقنيات الحماية الحديثة وآلياتها للبريد الإلكتروني.',
                     MM),
                    ('2-1-4-2',
                     "Authentication of the Organization's email domain through the Haseen platform using Sender Policy Framework (SPF), Domain Keys Identified Mail (DKIM), and Domain Message Authentication, Reporting and Conformance (DMARC).",
                     'توثيق مجال البريد الإلكتروني للجهة من خلال منصة حصين باستخدام إطار سياسة المرسل (Sender Policy Framework "SPF") والبريد المعرف بمفاتيح النطاق (Domain Keys Identified Mail "DKIM") وسياسة مصادقة الرسائل والإبلاغ عنها (Domain Message Authentication Reporting and Conformance "DMARC").',
                     MM),
                    ('3-1-4-2',
                     'Protection against Advanced Persistent Threats (APT) which typically use previously unknown viruses and malware (Zero-Day Malware), with secure management.',
                     'الحماية من التهديدات المتقدمة المستمرة (APT Protection) التي تستخدم عادة الفيروسات والبرمجيات الضارة غير المعروفة مسبقاً (Zero-Day Malware)، وإدارتها بشكل آمن.',
                     MR),
                    ('2-4-2',
                     "Cybersecurity requirements for protecting the Organization's email shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية البريد الإلكتروني للجهة.',
                     MM),
                    ('3-4-2',
                     "Cybersecurity requirements for protecting the Organization's email shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لحماية البريد الإلكتروني للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-5', 'name_en': 'Networks Security Management',
                'name_ar': 'إدارة أمن الشبكات', 'order': 5,
                'controls': [
                    ('1-5-2',
                     "Cybersecurity requirements for managing the security of the Organization's networks shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لإدارة أمن شبكات الجهة، وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-5-2',
                     'Use of network firewalls and secure access gateways.',
                     'استخدام جدران الحماية للشبكة، وبوابات الوصول الآمنة.',
                     MM),
                    ('2-1-5-2',
                     'Secure physical or logical isolation and segmentation of network segments.',
                     'العزل والتقسيم المادي، أو المنطقي لأجزاء الشبكات بشكل آمن.',
                     MR),
                    ('3-1-5-2',
                     'Wireless network security and protection using secure authentication methods and encryption.',
                     'أمن الشبكات اللاسلكية، وحمايتها، باستخدام وسائل آمنة للتحقق من الهوية والتشفير.',
                     MM),
                    ('4-1-5-2',
                     'Secure browsing and Internet connection, including strict restriction of suspicious websites, file sharing and storage sites, and remote access sites.',
                     'أمن التصفح والاتصال بالإنترنت، ويشمل ذلك التقييد الحازم للمواقع الإلكترونية المشبوهة ومواقع مشاركة وتخزين الملفات ومواقع الدخول عن بعد.',
                     MR),
                    ('5-1-5-2',
                     'Restrictions and management of network ports, protocols, and services.',
                     'قيود وإدارة منافذ وبروتوكولات وخدمات الشبكة.',
                     MR),
                    ('6-1-5-2',
                     'Advanced Intrusion Prevention Systems (IPS) for intrusion detection and prevention.',
                     'أنظمة الحماية المتقدمة لاكتشاف ومنع الاختراقات (Intrusion Prevention Systems).',
                     MR),
                    ('7-1-5-2',
                     'Distributed Denial of Service (DDoS) attack protection to mitigate cyber risks arising from network disruption attacks.',
                     'الحماية من هجمات تعطيل الشبكات (Distributed Denial of Service Attack DDoS) للحد من المخاطر السيبرانية الناتجة عن هجمات تعطيل الشبكات.',
                     MR),
                    ('2-5-2',
                     "Cybersecurity requirements for managing the security of the Organization's networks shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة أمن شبكات الجهة.',
                     MM),
                    ('3-5-2',
                     "Cybersecurity requirements for managing the security of the Organization's networks shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة أمن شبكات الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-6', 'name_en': 'Mobile Devices Security',
                'name_ar': 'أمن الأجهزة المحمولة', 'order': 6,
                'controls': [
                    ('1-6-2',
                     "Cybersecurity requirements for mobile devices security and personnel's personal devices (BYOD), where they are permitted to connect to the Organization's network, shall be defined, documented, and approved.",
                     'يجب تحديد متطلبات الأمن السيبراني الخاصة بأمن الأجهزة المحمولة والأجهزة الشخصية للعاملين (BYOD) في حال السماح بارتباطها بشبكة الجهة، وتوثيقها، واعتمادها.',
                     MM),
                    ('2-6-2',
                     "Cybersecurity requirements for mobile devices security and personnel's personal devices (BYOD) shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني الخاصة بأمن الأجهزة المحمولة والأجهزة الشخصية للعاملين (BYOD).',
                     MM),
                    ('3-6-2',
                     "Cybersecurity requirements for mobile devices security and personnel's personal devices (BYOD) shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني الخاصة بأمن الأجهزة المحمولة والأجهزة الشخصية للعاملين (BYOD) دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-7', 'name_en': 'Data and Information Protection',
                'name_ar': 'حماية البيانات والمعلومات', 'order': 7,
                'controls': [
                    ('1-7-2',
                     "Cybersecurity requirements for protecting and handling the Organization's data and information, in line with relevant legislative and regulatory requirements, shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لحماية بيانات ومعلومات الجهة والتعامل معها وفقًا للمتطلبات التشريعية والتنظيمية ذات العلاقة وتوثيقها، واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-7-2',
                     'Use of Data Leakage Prevention (DLP) techniques and Rights Management technologies.',
                     'استخدام تقنيات منع تسريب البيانات (Data Leakage Prevention) وتقنيات إدارة الصلاحيات (Rights Management).',
                     MR),
                    ('2-1-7-2',
                     "Use of Brand Protection services to protect the Organization's identity from impersonation.",
                     'استخدام خدمة حماية العلامة التجارية لحماية هوية الجهة من الانتحال (Brand Protection).',
                     MR),
                    ('3-1-7-2',
                     'Security of usage for printers, scanners, and copiers.',
                     'أمن استخدام الطابعات والماسحات الضوئية وآلات التصوير.',
                     MM),
                    ('4-1-7-2',
                     'Secure asset disposal and reuse, including paper documents and storage media.',
                     'أمن إتلاف الأصول، وإعادة استخدامها وتشمل الوثائق الورقية ووسائط الحفظ والتخزين.',
                     MM),
                    ('2-7-2',
                     "Cybersecurity requirements for protecting the Organization's data and information shall be implemented in accordance with classification level.",
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية بيانات ومعلومات الجهة، حسب مستوى تصنيفها.',
                     MM),
                    ('3-7-2',
                     "Cybersecurity requirements for protecting the Organization's data and information shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لحماية بيانات ومعلومات الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-8', 'name_en': 'Cryptography', 'name_ar': 'التشفير', 'order': 8,
                'controls': [
                    ('1-8-2',
                     'Cybersecurity requirements for cryptography within the Organization shall be defined, documented, and approved. They shall cover, at minimum, the following:',
                     'يجب تحديد متطلبات الأمن السيبراني للتشفير في الجهة، وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-8-2',
                     'Use of data encryption at rest and in transit.',
                     'استخدام تشفير البيانات، أثناء التخزين والنقل.',
                     MM),
                    ('2-1-8-2',
                     'Use of secure and modern cryptographic methods and algorithms when creating, storing, and transmitting data, as well as in all network communication media, in accordance with the basic-level requirements of the National Cryptographic Standards issued by the Authority.',
                     'استخدام أساليب وخوارزميات تشفير آمنة وحديثة، عند إنشاء البيانات وتخزينها ونقلها، وكذلك الأمر مع جميع وسائط اتصالات الشبكة وحسب متطلبات المستوى الأساسي من المعايير الوطنية للتشفير الصادرة عن الهيئة.',
                     MR),
                    ('2-8-2',
                     'Cybersecurity requirements for cryptography within the Organization shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني للتشفير في الجهة.',
                     MM),
                    ('3-8-2',
                     'Cybersecurity requirements for cryptography within the Organization shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني للتشفير في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-9', 'name_en': 'Backup and Recovery Management',
                'name_ar': 'إدارة النسخ الاحتياطية', 'order': 9,
                'controls': [
                    ('1-9-2',
                     "Cybersecurity requirements for the Organization's backup and recovery management shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لإدارة النسخ الاحتياطية للجهة وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-9-2',
                     'Periodic backup of critical business systems.',
                     'إجراء النسخ الاحتياطي لأنظمة الأعمال الحساسة بشكل دوري.',
                     MM),
                    ('2-1-9-2',
                     'Periodic testing to verify the effectiveness of backup recovery.',
                     'إجراء فحص دوري للتأكد من فعالية استعادة النسخ الاحتياطية.',
                     MM),
                    ('2-9-2',
                     "Cybersecurity requirements for the Organization's backup and recovery management shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة النسخ الاحتياطية للجهة.',
                     MM),
                    ('3-9-2',
                     "Cybersecurity requirements for the Organization's backup and recovery management shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة النسخ الاحتياطية للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-10', 'name_en': 'Vulnerability Management',
                'name_ar': 'إدارة الثغرات', 'order': 10,
                'controls': [
                    ('1-10-2',
                     "Cybersecurity requirements for the Organization's technical vulnerability management shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لإدارة الثغرات التقنية للجهة، وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-10-2',
                     'Regular updating and patching of systems, software, and devices (Patch Management).',
                     'تحديث الأنظمة والبرمجيات والأجهزة وإصلاحها بانتظام (Patch Management).',
                     MM),
                    ('2-1-10-2',
                     "Periodic vulnerability scanning and detection across all of the Organization's assets.",
                     'فحص الثغرات، واكتشافها دورياً لجميع أصول الجهة.',
                     MR),
                    ('3-1-10-2',
                     'Periodic vulnerability scanning and detection for external-facing applications.',
                     'فحص الثغرات واكتشافها دورياً للتطبيقات الخارجية.',
                     MM),
                    ('4-1-10-2',
                     'Management and remediation of vulnerabilities based on classification, including testing of vulnerability fixes prior to deployment.',
                     'إدارة الثغرات ومعالجتها بناء على تصنيفها بما في ذلك اختبار إصلاحات الثغرات قبل تثبيتها.',
                     MM),
                    ('2-10-2',
                     "Cybersecurity requirements for the Organization's technical vulnerability management shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لإدارة الثغرات التقنية للجهة.',
                     MM),
                    ('3-10-2',
                     "Cybersecurity requirements for the Organization's technical vulnerability management shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لإدارة الثغرات التقنية للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-11', 'name_en': 'Penetration Testing',
                'name_ar': 'اختبار الاختراق', 'order': 11,
                'controls': [
                    ('1-11-2',
                     'Cybersecurity requirements for penetration testing operations within the Organization shall be defined, documented, and approved. At minimum, the penetration testing scope shall cover all externally exposed Internet-facing services and their technical components, including infrastructure, websites, web applications, mobile applications, email, and remote access.',
                     'يجب تحديد متطلبات الأمن السيبراني لعمليات اختبار الاختراق في الجهة وتوثيقها، واعتمادها. ويجب أن تغطي في الحد الأدنى نطاق عمل اختبار الاختراق؛ ليشمل جميع الخدمات المقدمة خارجياً عن طريق الإنترنت ومكوناتها التقنية ومنها البنية التحتية والمواقع الإلكترونية، وتطبيقات الويب، وتطبيقات الهواتف المحمولة، والبريد الإلكتروني، والدخول عن بعد.',
                     MR),
                    ('2-11-2',
                     'Cybersecurity requirements for penetration testing operations within the Organization shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني لعمليات اختبار الاختراق في الجهة.',
                     MR),
                    ('3-11-2',
                     'Cybersecurity requirements for penetration testing operations within the Organization shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني لعمليات اختبار الاختراق في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-12', 'name_en': 'Cybersecurity Event Logs and Monitoring Management',
                'name_ar': 'إدارة سجلات الأحداث ومراقبة الأمن السيبراني', 'order': 12,
                'controls': [
                    ('1-12-2',
                     'Requirements for cybersecurity event logs and monitoring management within the Organization shall be defined, documented, and approved. They shall cover, at minimum, the following:',
                     'يجب تحديد متطلبات إدارة سجلات الأحداث ومراقبة الأمن السيبراني للجهة وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-12-2',
                     "Activation of cybersecurity event logs on the Organization's sensitive information assets.",
                     'تفعيل سجلات الأحداث (Event logs) الخاصة بالأمن السيبراني على الأصول المعلوماتية الحساسة، لدى الجهة.',
                     MM),
                    ('2-1-12-2',
                     'Subscription to a Managed Security Operations Center (Managed SOC) service provider licensed by the Authority.',
                     'الاشتراك لدى مقدم خدمات مركز عمليات الأمن السيبراني المدار المرخص له من قبل الهيئة.',
                     MR),
                    ('2-12-2',
                     'Requirements for cybersecurity event logs and monitoring management within the Organization shall be implemented.',
                     'يجب تطبيق متطلبات إدارة سجلات الأحداث ومراقبة الأمن السيبراني للجهة.',
                     MM),
                    ('3-12-2',
                     'Requirements for cybersecurity event logs and monitoring management within the Organization shall be periodically reviewed.',
                     'يجب مراجعة متطلبات إدارة سجلات الأحداث ومراقبة الأمن السيبراني للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-13', 'name_en': 'Cybersecurity Incident and Threat Management',
                'name_ar': 'إدارة حوادث وتهديدات الأمن السيبراني', 'order': 13,
                'controls': [
                    ('1-13-2',
                     'Requirements for managing cybersecurity incidents and threats within the Organization shall be defined, documented, and approved. They shall cover, at minimum, the following:',
                     'يجب تحديد متطلبات إدارة حوادث وتهديدات الأمن السيبراني في الجهة وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-13-2',
                     'Development of detailed response plans for cybersecurity incidents (such as data breaches and ransomware), along with related escalation mechanisms.',
                     'وضع الخطط التفصيلية، للاستجابة لحوادث الأمن السيبراني (مثل اختراق البيانات، وفيروس الفدية)، وآليات التصعيد ذات الصلة.',
                     MR),
                    ('2-1-13-2',
                     'Reporting cybersecurity incidents to the Authority upon occurrence.',
                     'تبليغ الهيئة عند حدوث حادثة أمن سيبراني.',
                     MM),
                    ('3-1-13-2',
                     'Sharing cybersecurity information with the Authority.',
                     'مشاركة معلومات الأمن السيبراني، مع الهيئة.',
                     MM),
                    ('2-13-2',
                     'Requirements for managing cybersecurity incidents and threats within the Organization shall be implemented.',
                     'يجب تطبيق متطلبات إدارة حوادث وتهديدات الأمن السيبراني في الجهة.',
                     MM),
                    ('3-13-2',
                     'Requirements for managing cybersecurity incidents and threats within the Organization shall be periodically reviewed.',
                     'يجب مراجعة متطلبات إدارة حوادث وتهديدات الأمن السيبراني في الجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-14', 'name_en': 'Physical Security', 'name_ar': 'الأمن المادي', 'order': 14,
                'controls': [
                    ('1-14-2',
                     "Cybersecurity requirements for physical security of the Organization's information and technology assets shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني للأمن المادي للأصول المعلوماتية والتقنية للجهة، وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MM),
                    ('1-1-14-2',
                     'Protection of physical access to IT rooms and sensitive electronic equipment.',
                     'حماية الوصول المادي إلى غرف تقنية المعلومات والأجهزة الإلكترونية الحساسة.',
                     MM),
                    ('2-1-14-2',
                     "Protection of physical access to the Organization's information and technology assets (such as computers, storage media, printers, and documents).",
                     'حماية الوصول المادي للأصول المعلوماتية والتقنية للجهة (مثل أجهزة الحاسب الآلي، ووسائط التخزين والطابعات والوثائق).',
                     MM),
                    ('3-1-14-2',
                     'Protection of CCTV monitoring system records.',
                     'حماية سجلات أنظمة المراقبة (CCTV).',
                     MR),
                    ('2-14-2',
                     "Cybersecurity requirements for physical security of the Organization's information and technology assets shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني للأمن المادي للأصول المعلوماتية والتقنية للجهة.',
                     MM),
                    ('3-14-2',
                     "Cybersecurity requirements for physical security of the Organization's information and technology assets shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني للأمن المادي للأصول المعلوماتية والتقنية للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '2-15', 'name_en': 'Web Application Security',
                'name_ar': 'حماية تطبيقات الويب', 'order': 15,
                'controls': [
                    ('1-15-2',
                     "Cybersecurity requirements for protecting the Organization's external web applications from cyber risks shall be defined, documented, and approved. They shall cover, at minimum, the following:",
                     'يجب تحديد متطلبات الأمن السيبراني لحماية تطبيقات الويب الخارجية للجهة من المخاطر السيبرانية وتوثيقها واعتمادها. ويجب أن تغطي بحد أدنى ما يلي:',
                     MR),
                    ('1-1-15-2',
                     'Use of a Web Application Firewall (WAF).',
                     'استخدام جدار الحماية لتطبيقات الويب (Web Application Firewall).',
                     MR),
                    ('2-1-15-2',
                     'Use of the Multi-tier Architecture principle.',
                     'استخدام مبدأ المعمارية متعددة المستويات (Multitier Architecture).',
                     MR),
                    ('3-1-15-2',
                     'Use of secure protocols such as HTTPS.',
                     'استخدام بروتوكولات آمنة مثل بروتوكول HTTPS.',
                     MR),
                    ('4-1-15-2',
                     'Communication of the secure usage policy to users.',
                     'توضيح سياسة الاستخدام الآمن للمستخدمين.',
                     MR),
                    ('5-1-15-2',
                     'User authentication, where appropriate authentication factors, their number, and suitable verification techniques shall be determined based on the assessment of the potential impact of authentication failure and bypass for user login operations.',
                     'التحقق من الهوية على أن يتم تحديد عناصر التحقق المناسبة وعددها وكذلك تقنيات التحقق المناسبة بناء على نتائج تقييم الأثر المحتمل لفشل عملية التحقق وتخطيها، وذلك لعمليات دخول المستخدمين.',
                     MR),
                    ('2-15-2',
                     "Cybersecurity requirements for protecting the Organization's external web applications shall be implemented.",
                     'يجب تطبيق متطلبات الأمن السيبراني لحماية تطبيقات الويب الخارجية للجهة.',
                     MR),
                    ('3-15-2',
                     "Cybersecurity requirements for protecting the Organization's external web applications shall be periodically reviewed.",
                     'يجب مراجعة متطلبات الأمن السيبراني لحماية تطبيقات الويب الخارجية للجهة دوريا.',
                     MR),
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
                    ('1-1-3',
                     'Cybersecurity requirements within contracts and agreements with third parties (such as Service Level Agreements (SLA)) shall be defined, documented, and approved. They shall include, at minimum, the following:',
                     'يجب تحديد متطلبات الأمن السيبراني ضمن العقود والاتفاقيات مع الأطراف الخارجية للجهة مثل اتفاقية مستوى الخدمة (SLA)، وتوثيقها واعتمادها. ويجب أن تحتوي بحد أدنى ما يلي:',
                     MR),
                    ('1-1-1-3',
                     'A requirement for maintaining the confidentiality of information.',
                     'متطلب المحافظة على سرية المعلومات.',
                     MR),
                    ('2-1-1-3',
                     "Communication procedures in case of a cybersecurity incident with third parties whose breach may impact the Organization's data or the services provided to it.",
                     'إجراءات التواصل في حال حدوث حادثة أمن سيبراني مع الأطراف الخارجية التي قد تتأثر بإصابتها بيانات الجهة أو الخدمات المقدمة لها.',
                     MR),
                    ('2-1-3',
                     'Cybersecurity requirements within contracts and agreements with third parties shall be implemented.',
                     'يجب تطبيق متطلبات الأمن السيبراني ضمن العقود والاتفاقيات مع الأطراف الخارجية للجهة.',
                     MM),
                    ('3-1-3',
                     'Cybersecurity requirements within contracts and agreements with third parties shall be periodically reviewed.',
                     'يجب مراجعة متطلبات الأمن السيبراني ضمن العقود والاتفاقيات مع الأطراف الخارجية للجهة دوريا.',
                     MR),
                ],
            },
            {
                'code': '3-2', 'name_en': 'Cloud Computing and Hosting Cybersecurity',
                'name_ar': 'الأمن السيبراني المتعلق بالحوسبة السحابية والاستضافة', 'order': 2,
                # Structural placeholder — controls truncated from source.
                # Re-run after adding 5 missing controls (1-2-3 + sub-controls + 2-2-3 + 3-2-3).
                'controls': [],
            },
        ],
    },
]


# Subdomain objectives (kept in framework metadata since the model has no
# native objective field — this mirrors how SAMA stored description_ar there).
SUBDOMAIN_OBJECTIVES = {
    '1-1': {
        'objective_en': 'To ensure that Senior Management supports the management and implementation of cybersecurity programs within the Organization.',
        'objective_ar': 'ضمان دعم الإدارة العليا في إدارة برامج الأمن السيبراني وتطبيقها، داخل الجهة.',
    },
    '1-2': {
        'objective_en': 'To ensure that cybersecurity requirements are documented, communicated, and complied with by the Organization.',
        'objective_ar': 'ضمان توثيق متطلبات الأمن السيبراني ونشرها، والتزام الجهة بها.',
    },
    '1-3': {
        'objective_en': "To ensure cybersecurity risks are managed in a systematic manner aimed at protecting the Organization's information and technology assets.",
        'objective_ar': 'ضمان إدارة مخاطر الأمن السيبراني، على نحو ممنهج يهدف إلى حماية الأصول المعلوماتية والتقنية للجهة.',
    },
    '1-4': {
        'objective_en': "To ensure that cybersecurity controls are implemented within the Organization and operate in accordance with the Organization's policies and procedures, national legislative and regulatory requirements issued by the National Cybersecurity Authority, and applicable international requirements.",
        'objective_ar': 'ضمان التأكد من أن ضوابط الأمن السيبراني مطبقة لدى الجهة، وتعمل وفقًا للسياسات والإجراءات التنظيمية للجهة والمتطلبات التشريعية والتنظيمية الوطنية، الصادرة من الهيئة الوطنية للأمن السيبراني والمتطلبات الدولية المقرة تنظيميا على الجهة.',
    },
    '1-5': {
        'objective_en': "To ensure that the Organization's personnel have the necessary security awareness and are aware of their cybersecurity responsibilities.",
        'objective_ar': 'ضمان التأكد من أن العاملين بالجهة، لديهم التوعية الأمنية اللازمة، وعلى دراية بمسؤولياتهم في مجال الأمن السيبراني.',
    },
    '2-1': {
        'objective_en': "To ensure the Organization maintains an accurate and up-to-date asset inventory, including all relevant details for the Organization's information and technology assets, in order to support business operations and cybersecurity requirements.",
        'objective_ar': 'التأكد من أن الجهة، لديها قائمة جرد دقيقة وحديثة للأصول؛ تشمل التفاصيل ذات العلاقة، لجميع الأصول المعلوماتية والتقنية المتاحة للجهة؛ من أجل دعم العمليات التشغيلية للجهة، ومتطلبات الأمن السيبراني.',
    },
    '2-2': {
        'objective_en': "To ensure cybersecurity protection of logical access to the Organization's information and technology assets, in order to prevent unauthorized access and restrict access to what is required to perform the Organization's business.",
        'objective_ar': 'ضمان حماية الأمن السيبراني للوصول المنطقي إلى الأصول المعلوماتية والتقنية للجهة من أجل منع الوصول غير المصرح به، وتقييد الوصول إلى ما هو مطلوب لإنجاز الأعمال المتعلقة بالجهة.',
    },
    '2-3': {
        'objective_en': "To ensure the protection of the Organization's information systems and information processing facilities (including user devices, servers, and network devices) from cybersecurity risks.",
        'objective_ar': 'ضمان حماية الأنظمة وأجهزة معالجة المعلومات بما في ذلك أجهزة المستخدمين، والخوادم وأجهزة الشبكة للجهة من مخاطر الأمن السيبراني.',
    },
    '2-4': {
        'objective_en': "To ensure protection of the Organization's email from cybersecurity risks.",
        'objective_ar': 'ضمان حماية البريد الإلكتروني للجهة من مخاطر الأمن السيبراني.',
    },
    '2-5': {
        'objective_en': "To ensure protection of the Organization's networks from cybersecurity risks.",
        'objective_ar': 'ضمان حماية شبكات الجهة من مخاطر الأمن السيبراني.',
    },
    '2-6': {
        'objective_en': "To ensure protection of the Organization's mobile devices (including laptops, smartphones, and smart tablets) from cybersecurity risks, and to ensure secure handling and protection of sensitive information and the Organization's business information during transport and storage, where personal devices of personnel are permitted (BYOD principle).",
        'objective_ar': 'ضمان حماية أجهزة الجهة المحمولة (بما في ذلك أجهزة الحاسب المحمول والهواتف الذكية والأجهزة الذكية اللوحية) من مخاطر الأمن السيبراني وضمان التعامل بشكل آمن مع المعلومات الحساسة والمعلومات الخاصة بأعمال الجهة وحمايتها أثناء النقل والتخزين في حال السماح باستخدام الأجهزة الشخصية للعاملين في الجهة (مبدأ "BYOD").',
    },
    '2-7': {
        'objective_en': "To ensure protection of the confidentiality, integrity, accuracy, and availability of the Organization's data and information.",
        'objective_ar': 'ضمان حماية سرية وسلامة بيانات ومعلومات الجهة ودقتها وتوافرها، وذلك وفقاً للسياسات والإجراءات التنظيمية للجهة، والمتطلبات التشريعية والتنظيمية ذات العلاقة.',
    },
    '2-8': {
        'objective_en': "To ensure the proper and effective use of cryptography to protect the Organization's technology assets.",
        'objective_ar': 'ضمان الاستخدام السليم والفعال للتشفير؛ لحماية الأصول التقنية للجهة.',
    },
    '2-9': {
        'objective_en': "To ensure protection of the Organization's data, information, and technical configurations of the Organization's systems and applications from unforeseen damages resulting from cybersecurity risks.",
        'objective_ar': 'ضمان حماية بيانات الجهة ومعلوماتها والإعدادات التقنية للأنظمة والتطبيقات الخاصة بالجهة من الأضرار غير المتوقعة الناجمة عن مخاطر الأمن السيبراني.',
    },
    '2-10': {
        'objective_en': "To ensure timely detection and effective remediation of technical vulnerabilities, in order to prevent or reduce the likelihood of exploitation in cyberattacks and to minimize the impact on the Organization's business.",
        'objective_ar': 'ضمان اكتشاف الثغرات التقنية في الوقت المناسب، ومعالجتها بشكل فعال؛ وذلك لمنع احتمالية استغلال هذه الثغرات في الهجمات السيبرانية، أو تقليلها، وتقليل الآثار المترتبة على أعمال الجهة.',
    },
    '2-11': {
        'objective_en': "To test and assess the effectiveness of the Organization's cybersecurity defense capabilities by simulating actual cyberattack techniques and methods.",
        'objective_ar': 'اختبار مدى فعالية قدرات تعزيز الأمن السيبراني في الجهة وتقييمها؛ وذلك من خلال عمل محاكاة لتقنيات الهجوم السيبراني الفعلية وأساليبها ولاكتشاف نقاط الضعف الأمنية، غير المعروفة، في البنية التحتية الفنية التي قد تؤدي إلى الاختراق السيبراني للجهة.',
    },
    '2-12': {
        'objective_en': 'To ensure timely collection, analysis, and monitoring of cybersecurity event logs, in order to proactively detect potential cyberattacks or to analyze them after they occur.',
        'objective_ar': 'ضمان تجميع سجلات أحداث الأمن السيبراني، في الوقت المناسب، وتحليلها، ومراقبتها؛ من أجل الاكتشاف الاستباقي للهجمات السيبرانية المحتملة، أو لتحليلها بعد وقوعها.',
    },
    '2-13': {
        'objective_en': 'To ensure timely detection, identification, management, and effective handling of cybersecurity incidents.',
        'objective_ar': 'ضمان اكتشاف حوادث الأمن السيبراني وتحديدها في الوقت المناسب، وإدارتها، والتعامل معها بشكل فعال.',
    },
    '2-14': {
        'objective_en': "To ensure protection of the Organization's information and technology assets from unauthorized physical access, loss, theft, and sabotage.",
        'objective_ar': 'ضمان حماية الأصول المعلوماتية والتقنية للجهة من الوصول المادي غير المصرح به، وكذلك من الفقدان والسرقة، والتخريب.',
    },
    '2-15': {
        'objective_en': "To ensure protection of the Organization's external web applications from cybersecurity risks.",
        'objective_ar': 'ضمان حماية تطبيقات الويب الخارجية للجهة من المخاطر السيبرانية.',
    },
    '3-1': {
        'objective_en': "To ensure protection of the Organization's assets from cybersecurity risks related to third parties, including IT outsourcing and managed services.",
        'objective_ar': 'ضمان حماية أصول الجهة من مخاطر الأمن السيبراني المتعلقة بالأطراف الخارجية. بما في ذلك خدمات الإسناد لتقنية المعلومات والخدمات المدارة.',
    },
    '3-2': {
        'objective_en': "To ensure proper and effective handling of cyber risks and implementation of cybersecurity requirements for cloud computing and hosting, and to ensure protection of the Organization's information and technology assets on cloud computing services hosted, processed, or managed by third parties.",
        'objective_ar': 'ضمان معالجة المخاطر السيبرانية وتنفيذ متطلبات الأمن السيبراني للحوسبة السحابية والاستضافة بشكل ملائم وفعال وضمان حماية الأصول المعلوماتية والتقنية للجهة على خدمات الحوسبة السحابية التي تتم استضافتها أو معالجتها أو إدارتها بواسطة أطراف خارجية.',
    },
}


class Command(BaseCommand):
    help = "Seed the NCA Cybersecurity Controls for Private Sector Entities Excluding Critical Infrastructure (NCMICC v1.0). Idempotent."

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
            framework_type='NCA_NCMICC',
            version='1.0',
            defaults={
                'name': 'NCA Cybersecurity Controls for Private Sector Entities Excluding Critical Infrastructure (NCMICC)',
                'description': 'NCA-issued cybersecurity controls targeting private sector entities that do NOT operate critical national infrastructure. Organized into three main components — Cybersecurity Governance, Cybersecurity Defense, and Third-Party & Cloud Computing Cybersecurity — covering 22 subdomains and 112 controls. Each control is assigned to two compliance tiers: Tier A (broader scope) and Tier B (smaller scope), with each tier marked as either Mandatory or Recommended.',
                'issuer': 'National Cybersecurity Authority (NCA)',
                'legislator': nca,
                'is_active': True,
                'metadata': {
                    'full_id': 'NCMICC-1.0',
                    'short_code': 'NCMICC',
                    'description_ar': 'ضوابط الأمن السيبراني الصادرة عن الهيئة الوطنية للأمن السيبراني، تستهدف جهات القطاع الخاص التي لا تشغّل بنى تحتية وطنية حساسة.',
                    'tiers': [
                        {'code': 'A', 'name_en': 'Tier A (Broader Scope)', 'name_ar': 'الفئة (أ) — النطاق الأوسع'},
                        {'code': 'B', 'name_en': 'Tier B (Smaller Scope)', 'name_ar': 'الفئة (ب) — النطاق الأضيق'},
                    ],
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
            f"NCMICC seeded: framework={'created' if fw_created else 'updated'} "
            f"domains={d_count} subdomains={sd_count} controls={c_count}"
        ))
