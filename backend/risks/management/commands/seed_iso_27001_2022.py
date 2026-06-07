"""
Management command: seed_iso_27001_2022

Seeds the official ISO/IEC 27001:2022 Annex A controls into ComplianceControl
under the ISO framework, organised into the 4 Annex A themes:

  A.5  Organizational  (37 controls)
  A.6  People           (8 controls)
  A.7  Physical        (14 controls)
  A.8  Technological   (34 controls)

Creates the 4 ComplianceDomain rows + 4 ComplianceSubdomain rows ("A.5.x"
through "A.8.x") + 93 ComplianceControl rows. All operations use
update_or_create / get_or_create — idempotent and safe to re-run.

Served via /api/ecc-controls/?framework=<iso_id> through the unified
ComplianceControl viewset (shared with NCA-ECC, NIST, SAMA, and the 7
NCA-modern frameworks).

Usage:
    python manage.py seed_iso_27001_2022
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from risks.models import (
    ComplianceFramework,
    ComplianceDomain,
    ComplianceSubdomain,
    ComplianceControl,
)


# Theme map: A.5 / A.6 / A.7 / A.8 → display labels (en, ar, order).
THEMES = {
    'A.5': {'name_en': 'Organizational controls', 'name_ar': 'الضوابط التنظيمية', 'order': 1},
    'A.6': {'name_en': 'People controls',          'name_ar': 'ضوابط الأفراد',     'order': 2},
    'A.7': {'name_en': 'Physical controls',        'name_ar': 'الضوابط المادية',    'order': 3},
    'A.8': {'name_en': 'Technological controls',   'name_ar': 'الضوابط التقنية',    'order': 4},
}


def _theme_for(code):
    """'A.5.1' → 'A.5'. Returns None when the code does not fit the pattern."""
    if not code or '.' not in code:
        return None
    parts = code.split('.')
    if len(parts) < 2:
        return None
    return f'{parts[0]}.{parts[1]}'


# (code, title_en, name_ar, description_en, description_ar)
CONTROLS = [
    # ── Theme 5 — Organizational controls (37) ────────────────────────────
    ('A.5.1', 'Policies for information security', 'سياسات أمن المعلومات',
     'Information security policy and topic-specific policies shall be defined, approved by management, published, communicated to and acknowledged by relevant personnel and relevant interested parties, and reviewed at planned intervals and if significant changes occur.',
     'يجب تعريف سياسة أمن المعلومات والسياسات المختصة بمواضيع محددة، واعتمادها من قِبل الإدارة، ونشرها، وتوصيلها إلى العاملين والأطراف المعنية ذات العلاقة وإقرارها منهم، ومراجعتها على فترات مخططة وعند حدوث تغييرات جوهرية.'),
    ('A.5.2', 'Information security roles and responsibilities', 'أدوار ومسؤوليات أمن المعلومات',
     'Information security roles and responsibilities shall be defined and allocated according to the organization needs.',
     'يجب تعريف وتخصيص أدوار ومسؤوليات أمن المعلومات وفقاً لاحتياجات المنظمة.'),
    ('A.5.3', 'Segregation of duties', 'الفصل بين الواجبات',
     'Conflicting duties and conflicting areas of responsibility shall be segregated.',
     'يجب الفصل بين الواجبات المتعارضة ومجالات المسؤولية المتعارضة.'),
    ('A.5.4', 'Management responsibilities', 'مسؤوليات الإدارة',
     'Management shall require all personnel to apply information security in accordance with the established information security policy, topic-specific policies and procedures of the organization.',
     'يجب على الإدارة أن تُلزم جميع العاملين بتطبيق أمن المعلومات وفقاً لسياسة أمن المعلومات المعتمدة والسياسات المختصة بمواضيع محددة وإجراءات المنظمة.'),
    ('A.5.5', 'Contact with authorities', 'التواصل مع الجهات المختصة',
     'The organization shall establish and maintain contact with relevant authorities.',
     'يجب على المنظمة إنشاء قنوات اتصال مع الجهات المختصة ذات العلاقة والحفاظ عليها.'),
    ('A.5.6', 'Contact with special interest groups', 'التواصل مع مجموعات الاهتمام الخاص',
     'The organization shall establish and maintain contact with special interest groups or other specialist security forums and professional associations.',
     'يجب على المنظمة إنشاء قنوات اتصال مع مجموعات الاهتمام الخاص أو منتديات الأمن المتخصصة الأخرى والجمعيات المهنية والحفاظ عليها.'),
    ('A.5.7', 'Threat intelligence', 'استخبارات التهديدات',
     'Information relating to information security threats shall be collected and analysed to produce threat intelligence.',
     'يجب جمع المعلومات المتعلقة بتهديدات أمن المعلومات وتحليلها لإنتاج معلومات استخباراتية عن التهديدات.'),
    ('A.5.8', 'Information security in project management', 'أمن المعلومات في إدارة المشاريع',
     'Information security shall be integrated into project management.',
     'يجب دمج أمن المعلومات في إدارة المشاريع.'),
    ('A.5.9', 'Inventory of information and other associated assets', 'جرد المعلومات والأصول الأخرى المرتبطة بها',
     'An inventory of information and other associated assets, including owners, shall be developed and maintained.',
     'يجب إعداد قائمة جرد للمعلومات والأصول الأخرى المرتبطة بها، بما في ذلك مُلّاكها، والمحافظة عليها.'),
    ('A.5.10', 'Acceptable use of information and other associated assets', 'الاستخدام المقبول للمعلومات والأصول الأخرى المرتبطة بها',
     'Rules for the acceptable use and procedures for handling information and other associated assets shall be identified, documented and implemented.',
     'يجب تحديد قواعد الاستخدام المقبول وإجراءات التعامل مع المعلومات والأصول الأخرى المرتبطة بها وتوثيقها وتطبيقها.'),
    ('A.5.11', 'Return of assets', 'إعادة الأصول',
     "Personnel and other interested parties as appropriate shall return all the organization's assets in their possession upon change or termination of their employment, contract or agreement.",
     'يجب على العاملين والأطراف المعنية الأخرى حسب الاقتضاء إعادة جميع أصول المنظمة التي بحوزتهم عند تغيير أو إنهاء عملهم أو عقدهم أو اتفاقياتهم.'),
    ('A.5.12', 'Classification of information', 'تصنيف المعلومات',
     'Information shall be classified according to the information security needs of the organization based on confidentiality, integrity, availability and relevant interested party requirements.',
     'يجب تصنيف المعلومات وفقاً لاحتياجات أمن المعلومات للمنظمة بناءً على السرية والسلامة والتوافر ومتطلبات الأطراف المعنية ذات العلاقة.'),
    ('A.5.13', 'Labelling of information', 'توسيم المعلومات',
     'An appropriate set of procedures for information labelling shall be developed and implemented in accordance with the information classification scheme adopted by the organization.',
     'يجب وضع مجموعة مناسبة من الإجراءات لتوسيم المعلومات وتطبيقها وفقاً لمخطط تصنيف المعلومات الذي تتبناه المنظمة.'),
    ('A.5.14', 'Information transfer', 'نقل المعلومات',
     'Information transfer rules, procedures, or agreements shall be in place for all types of transfer facilities within the organization and between the organization and other parties.',
     'يجب وضع قواعد أو إجراءات أو اتفاقيات لنقل المعلومات لجميع أنواع وسائل النقل داخل المنظمة وبين المنظمة والأطراف الأخرى.'),
    ('A.5.15', 'Access control', 'التحكم في الوصول',
     'Rules to control physical and logical access to information and other associated assets shall be established and implemented based on business and information security requirements.',
     'يجب وضع وتطبيق قواعد للتحكم في الوصول المادي والمنطقي إلى المعلومات والأصول الأخرى المرتبطة بها بناءً على متطلبات الأعمال وأمن المعلومات.'),
    ('A.5.16', 'Identity management', 'إدارة الهوية',
     'The full life cycle of identities shall be managed.',
     'يجب إدارة دورة الحياة الكاملة للهويات.'),
    ('A.5.17', 'Authentication information', 'معلومات المصادقة',
     'Allocation and management of authentication information shall be controlled by a management process, including advising personnel on appropriate handling of authentication information.',
     'يجب التحكم في تخصيص وإدارة معلومات المصادقة من خلال عملية إدارية، بما في ذلك إرشاد العاملين بشأن التعامل المناسب مع معلومات المصادقة.'),
    ('A.5.18', 'Access rights', 'صلاحيات الوصول',
     "Access rights to information and other associated assets shall be provisioned, reviewed, modified and removed in accordance with the organization's topic-specific policy on and rules for access control.",
     'يجب تزويد ومراجعة وتعديل وإزالة صلاحيات الوصول إلى المعلومات والأصول الأخرى المرتبطة بها وفقاً لسياسة المنظمة المختصة بالتحكم في الوصول وقواعده.'),
    ('A.5.19', 'Information security in supplier relationships', 'أمن المعلومات في العلاقات مع المورّدين',
     "Processes and procedures shall be defined and implemented to manage the information security risks associated with the use of supplier's products or services.",
     'يجب تعريف وتطبيق العمليات والإجراءات لإدارة مخاطر أمن المعلومات المرتبطة باستخدام منتجات أو خدمات المورّدين.'),
    ('A.5.20', 'Addressing information security within supplier agreements', 'معالجة أمن المعلومات ضمن اتفاقيات المورّدين',
     'Relevant information security requirements shall be established and agreed with each supplier based on the type of supplier relationship.',
     'يجب وضع متطلبات أمن المعلومات ذات العلاقة والاتفاق عليها مع كل مورّد بناءً على نوع العلاقة مع المورّد.'),
    ('A.5.21', 'Managing information security in the information and communication technology (ICT) supply chain',
     'إدارة أمن المعلومات في سلسلة توريد تقنية المعلومات والاتصالات (ICT)',
     'Processes and procedures shall be defined and implemented to manage the information security risks associated with the ICT products and services supply chain.',
     'يجب تعريف وتطبيق العمليات والإجراءات لإدارة مخاطر أمن المعلومات المرتبطة بسلسلة توريد منتجات وخدمات تقنية المعلومات والاتصالات (ICT).'),
    ('A.5.22', 'Monitoring, review and change management of supplier services',
     'مراقبة ومراجعة وإدارة التغيير لخدمات المورّدين',
     'The organization shall regularly monitor, review, evaluate and manage change in supplier information security practices and service delivery.',
     'يجب على المنظمة المراقبة والمراجعة والتقييم وإدارة التغيير في ممارسات أمن المعلومات لدى المورّدين وفي تقديم الخدمات بشكل منتظم.'),
    ('A.5.23', 'Information security for use of cloud services', 'أمن المعلومات لاستخدام الخدمات السحابية',
     "Processes for acquisition, use, management and exit from cloud services shall be established in accordance with the organization's information security requirements.",
     'يجب وضع العمليات الخاصة باقتناء واستخدام وإدارة الخروج من الخدمات السحابية وفقاً لمتطلبات أمن المعلومات للمنظمة.'),
    ('A.5.24', 'Information security incident management planning and preparation',
     'تخطيط واستعداد إدارة حوادث أمن المعلومات',
     'The organization shall plan and prepare for managing information security incidents by defining, establishing and communicating information security incident management processes, roles and responsibilities.',
     'يجب على المنظمة التخطيط والاستعداد لإدارة حوادث أمن المعلومات من خلال تعريف ووضع وتوصيل عمليات إدارة حوادث أمن المعلومات وأدوارها ومسؤولياتها.'),
    ('A.5.25', 'Assessment and decision on information security events', 'تقييم أحداث أمن المعلومات واتخاذ القرار بشأنها',
     'The organization shall assess information security events and decide if they are to be categorized as information security incidents.',
     'يجب على المنظمة تقييم أحداث أمن المعلومات وتقرير ما إذا كان ينبغي تصنيفها كحوادث أمن معلومات.'),
    ('A.5.26', 'Response to information security incidents', 'الاستجابة لحوادث أمن المعلومات',
     'Information security incidents shall be responded to in accordance with the documented procedures.',
     'يجب الاستجابة لحوادث أمن المعلومات وفقاً للإجراءات الموثقة.'),
    ('A.5.27', 'Learning from information security incidents', 'التعلم من حوادث أمن المعلومات',
     'Knowledge gained from information security incidents shall be used to strengthen and improve the information security controls.',
     'يجب استخدام المعرفة المكتسبة من حوادث أمن المعلومات لتعزيز ضوابط أمن المعلومات وتحسينها.'),
    ('A.5.28', 'Collection of evidence', 'جمع الأدلة',
     'The organization shall establish and implement procedures for the identification, collection, acquisition and preservation of evidence related to information security events.',
     'يجب على المنظمة وضع وتطبيق إجراءات لتحديد وجمع واقتناء والمحافظة على الأدلة المتعلقة بأحداث أمن المعلومات.'),
    ('A.5.29', 'Information security during disruption', 'أمن المعلومات أثناء الاضطرابات',
     'The organization shall plan how to maintain information security at an appropriate level during disruption.',
     'يجب على المنظمة التخطيط لكيفية المحافظة على أمن المعلومات بمستوى مناسب أثناء الاضطرابات.'),
    ('A.5.30', 'ICT readiness for business continuity', 'جاهزية تقنية المعلومات والاتصالات لاستمرارية الأعمال',
     'ICT readiness shall be planned, implemented, maintained and tested based on business continuity objectives and ICT continuity requirements.',
     'يجب التخطيط لجاهزية تقنية المعلومات والاتصالات (ICT) وتطبيقها والمحافظة عليها واختبارها بناءً على أهداف استمرارية الأعمال ومتطلبات استمراريتها.'),
    ('A.5.31', 'Legal, statutory, regulatory and contractual requirements',
     'المتطلبات القانونية والتشريعية والتنظيمية والتعاقدية',
     "Legal, statutory, regulatory and contractual requirements relevant to information security and the organization's approach to meet these requirements shall be identified, documented and kept up to date.",
     'يجب تحديد المتطلبات القانونية والتشريعية والتنظيمية والتعاقدية ذات العلاقة بأمن المعلومات ومنهجية المنظمة في تلبية هذه المتطلبات وتوثيقها وتحديثها باستمرار.'),
    ('A.5.32', 'Intellectual property rights', 'حقوق الملكية الفكرية',
     'The organization shall implement appropriate procedures to protect intellectual property rights.',
     'يجب على المنظمة تطبيق إجراءات مناسبة لحماية حقوق الملكية الفكرية.'),
    ('A.5.33', 'Protection of records', 'حماية السجلات',
     'Records shall be protected from loss, destruction, falsification, unauthorized access and unauthorized release.',
     'يجب حماية السجلات من الفقدان والإتلاف والتزوير والوصول غير المصرح به والإفصاح غير المصرح به.'),
    ('A.5.34', 'Privacy and protection of personal identifiable information (PII)',
     'الخصوصية وحماية معلومات التعريف الشخصية (PII)',
     'The organization shall identify and meet the requirements regarding the preservation of privacy and protection of PII according to applicable laws and regulations and contractual requirements.',
     'يجب على المنظمة تحديد وتلبية المتطلبات المتعلقة بصون الخصوصية وحماية معلومات التعريف الشخصية (PII) وفقاً للقوانين واللوائح المعمول بها والمتطلبات التعاقدية.'),
    ('A.5.35', 'Independent review of information security', 'المراجعة المستقلة لأمن المعلومات',
     "The organization's approach to managing information security and its implementation including people, processes and technologies shall be reviewed independently at planned intervals, or when significant changes occur.",
     'يجب مراجعة منهجية المنظمة في إدارة أمن المعلومات وتطبيقها بما في ذلك الأفراد والعمليات والتقنيات بشكل مستقل على فترات مخططة، أو عند حدوث تغييرات جوهرية.'),
    ('A.5.36', 'Compliance with policies, rules and standards for information security',
     'الامتثال لسياسات وقواعد ومعايير أمن المعلومات',
     "Compliance with the organization's information security policy, topic-specific policies, rules and standards shall be regularly reviewed.",
     'يجب مراجعة الامتثال لسياسة أمن المعلومات للمنظمة والسياسات المختصة بمواضيع محددة والقواعد والمعايير بشكل منتظم.'),
    ('A.5.37', 'Documented operating procedures', 'إجراءات التشغيل الموثقة',
     'Operating procedures for information processing facilities shall be documented and made available to personnel who need them.',
     'يجب توثيق إجراءات التشغيل الخاصة بمرافق معالجة المعلومات وإتاحتها للعاملين الذين يحتاجون إليها.'),

    # ── Theme 6 — People controls (8) ─────────────────────────────────────
    ('A.6.1', 'Screening', 'التحقق من الخلفية',
     'Background verification checks on all candidates to become personnel shall be carried out prior to joining the organization and on an ongoing basis taking into consideration applicable laws, regulations and ethics and be proportional to the business requirements, the classification of the information to be accessed and the perceived risks.',
     'يجب إجراء عمليات التحقق من خلفية جميع المرشحين للانضمام كعاملين قبل الالتحاق بالمنظمة وبشكل مستمر، مع مراعاة القوانين واللوائح والأخلاقيات المعمول بها، وأن تكون متناسبة مع متطلبات الأعمال وتصنيف المعلومات التي سيتم الوصول إليها والمخاطر المتصورة.'),
    ('A.6.2', 'Terms and conditions of employment', 'شروط وأحكام التوظيف',
     "The employment contractual agreements shall state the personnel's and the organization's responsibilities for information security.",
     'يجب أن تنص الاتفاقيات التعاقدية للتوظيف على مسؤوليات العاملين والمنظمة في مجال أمن المعلومات.'),
    ('A.6.3', 'Information security awareness, education and training', 'التوعية والتعليم والتدريب في مجال أمن المعلومات',
     "Personnel of the organization and relevant interested parties shall receive appropriate information security awareness, education and training and regular updates of the organization's information security policy, topic-specific policies and procedures, as relevant for their job function.",
     'يجب أن يحصل العاملون في المنظمة والأطراف المعنية ذات العلاقة على التوعية والتعليم والتدريب المناسبة في مجال أمن المعلومات والتحديثات المنتظمة لسياسة أمن المعلومات للمنظمة والسياسات المختصة بمواضيع محددة والإجراءات، حسبما يتعلق بوظائفهم.'),
    ('A.6.4', 'Disciplinary process', 'الإجراء التأديبي',
     'A disciplinary process shall be formalized and communicated to take actions against personnel and other relevant interested parties who have committed an information security policy violation.',
     'يجب إضفاء الطابع الرسمي على إجراء تأديبي وتوصيله لاتخاذ إجراءات ضد العاملين والأطراف المعنية الأخرى ذات العلاقة الذين ارتكبوا انتهاكاً لسياسة أمن المعلومات.'),
    ('A.6.5', 'Responsibilities after termination or change of employment',
     'المسؤوليات بعد إنهاء أو تغيير العمل',
     'Information security responsibilities and duties that remain valid after termination or change of employment shall be defined, enforced and communicated to relevant personnel and other interested parties.',
     'يجب تعريف مسؤوليات وواجبات أمن المعلومات التي تبقى سارية بعد إنهاء أو تغيير العمل وإنفاذها وتوصيلها إلى العاملين المعنيين والأطراف المعنية الأخرى.'),
    ('A.6.6', 'Confidentiality or non-disclosure agreements', 'اتفاقيات السرية أو عدم الإفصاح',
     "Confidentiality or non-disclosure agreements reflecting the organization's needs for the protection of information shall be identified, documented, regularly reviewed and signed by personnel and other relevant interested parties.",
     'يجب تحديد اتفاقيات السرية أو عدم الإفصاح التي تعكس احتياجات المنظمة لحماية المعلومات وتوثيقها ومراجعتها بشكل منتظم وتوقيعها من قِبل العاملين والأطراف المعنية الأخرى ذات العلاقة.'),
    ('A.6.7', 'Remote working', 'العمل عن بُعد',
     "Security measures shall be implemented when personnel are working remotely to protect information accessed, processed or stored outside the organization's premises.",
     'يجب تطبيق التدابير الأمنية عندما يعمل العاملون عن بُعد لحماية المعلومات التي يتم الوصول إليها أو معالجتها أو تخزينها خارج مقار المنظمة.'),
    ('A.6.8', 'Information security event reporting', 'الإبلاغ عن أحداث أمن المعلومات',
     'The organization shall provide a mechanism for personnel to report observed or suspected information security events through appropriate channels in a timely manner.',
     'يجب على المنظمة توفير آلية للعاملين للإبلاغ عن أحداث أمن المعلومات المُلاحَظة أو المشتبه بها عبر القنوات المناسبة في الوقت المناسب.'),

    # ── Theme 7 — Physical controls (14) ──────────────────────────────────
    ('A.7.1', 'Physical security perimeters', 'محيطات الأمن المادي',
     'Security perimeters shall be defined and used to protect areas that contain information and other associated assets.',
     'يجب تحديد محيطات أمنية واستخدامها لحماية المناطق التي تحتوي على المعلومات والأصول الأخرى المرتبطة بها.'),
    ('A.7.2', 'Physical entry', 'الدخول المادي',
     'Secure areas shall be protected by appropriate entry controls and access points.',
     'يجب حماية المناطق الآمنة بضوابط دخول مناسبة ونقاط وصول.'),
    ('A.7.3', 'Securing offices, rooms and facilities', 'تأمين المكاتب والغرف والمرافق',
     'Physical security for offices, rooms and facilities shall be designed and implemented.',
     'يجب تصميم وتطبيق الأمن المادي للمكاتب والغرف والمرافق.'),
    ('A.7.4', 'Physical security monitoring', 'مراقبة الأمن المادي',
     'Premises shall be continuously monitored for unauthorized physical access.',
     'يجب مراقبة المباني بشكل مستمر للكشف عن الوصول المادي غير المصرح به.'),
    ('A.7.5', 'Protecting against physical and environmental threats',
     'الحماية من التهديدات المادية والبيئية',
     'Protection against physical and environmental threats, such as natural disasters and other intentional or unintentional physical threats to infrastructure shall be designed and implemented.',
     'يجب تصميم وتطبيق الحماية ضد التهديدات المادية والبيئية، مثل الكوارث الطبيعية والتهديدات المادية المتعمدة أو غير المتعمدة الأخرى للبنية التحتية.'),
    ('A.7.6', 'Working in secure areas', 'العمل في المناطق الآمنة',
     'Security measures for working in secure areas shall be designed and implemented.',
     'يجب تصميم وتطبيق التدابير الأمنية للعمل في المناطق الآمنة.'),
    ('A.7.7', 'Clear desk and clear screen', 'المكتب الخالي والشاشة الخالية',
     'Clear desk rules for papers and removable storage media and clear screen rules for information processing facilities shall be defined and appropriately enforced.',
     'يجب تعريف قواعد المكتب الخالي للأوراق ووسائط التخزين القابلة للإزالة وقواعد الشاشة الخالية لمرافق معالجة المعلومات وإنفاذها بشكل مناسب.'),
    ('A.7.8', 'Equipment siting and protection', 'موقع المعدات وحمايتها',
     'Equipment shall be sited securely and protected.',
     'يجب وضع المعدات في مواقع آمنة وحمايتها.'),
    ('A.7.9', 'Security of assets off-premises', 'أمن الأصول خارج المقار',
     'Off-site assets shall be protected.',
     'يجب حماية الأصول الموجودة خارج الموقع.'),
    ('A.7.10', 'Storage media', 'وسائط التخزين',
     "Storage media shall be managed through their life cycle of acquisition, use, transportation and disposal in accordance with the organization's classification scheme and handling requirements.",
     'يجب إدارة وسائط التخزين خلال دورة حياتها من الاقتناء والاستخدام والنقل والتخلص منها وفقاً لمخطط التصنيف ومتطلبات التعامل الخاصة بالمنظمة.'),
    ('A.7.11', 'Supporting utilities', 'المرافق الداعمة',
     'Information processing facilities shall be protected from power failures and other disruptions caused by failures in supporting utilities.',
     'يجب حماية مرافق معالجة المعلومات من انقطاع التيار الكهربائي وغيره من الاضطرابات الناتجة عن أعطال في المرافق الداعمة.'),
    ('A.7.12', 'Cabling security', 'أمن الكابلات',
     'Cables carrying power, data or supporting information services shall be protected from interception, interference or damage.',
     'يجب حماية الكابلات التي تنقل الطاقة أو البيانات أو تدعم خدمات المعلومات من الاعتراض أو التشويش أو التلف.'),
    ('A.7.13', 'Equipment maintenance', 'صيانة المعدات',
     'Equipment shall be maintained correctly to ensure availability, integrity and confidentiality of information.',
     'يجب صيانة المعدات بشكل صحيح لضمان توافر وسلامة وسرية المعلومات.'),
    ('A.7.14', 'Secure disposal or re-use of equipment', 'التخلص الآمن من المعدات أو إعادة استخدامها',
     'Items of equipment containing storage media shall be verified to ensure that any sensitive data and licensed software has been removed or securely overwritten prior to disposal or re-use.',
     'يجب التحقق من المعدات التي تحتوي على وسائط تخزين لضمان إزالة أي بيانات حساسة وبرامج مرخصة أو الكتابة فوقها بشكل آمن قبل التخلص منها أو إعادة استخدامها.'),

    # ── Theme 8 — Technological controls (34) ─────────────────────────────
    ('A.8.1', 'User end point devices', 'أجهزة المستخدم النهائي',
     'Information stored on, processed by or accessible via user end point devices shall be protected.',
     'يجب حماية المعلومات المخزنة على أجهزة المستخدم النهائي أو المعالجة بواسطتها أو التي يمكن الوصول إليها عبرها.'),
    ('A.8.2', 'Privileged access rights', 'صلاحيات الوصول المتميز',
     'The allocation and use of privileged access rights shall be restricted and managed.',
     'يجب تقييد وإدارة تخصيص واستخدام صلاحيات الوصول المتميز.'),
    ('A.8.3', 'Information access restriction', 'تقييد الوصول إلى المعلومات',
     'Access to information and other associated assets shall be restricted in accordance with the established topic-specific policy on access control.',
     'يجب تقييد الوصول إلى المعلومات والأصول الأخرى المرتبطة بها وفقاً للسياسة المعتمدة المختصة بالتحكم في الوصول.'),
    ('A.8.4', 'Access to source code', 'الوصول إلى الكود المصدري',
     'Read and write access to source code, development tools and software libraries shall be appropriately managed.',
     'يجب إدارة صلاحيات القراءة والكتابة على الكود المصدري وأدوات التطوير ومكتبات البرمجيات بشكل مناسب.'),
    ('A.8.5', 'Secure authentication', 'المصادقة الآمنة',
     'Secure authentication technologies and procedures shall be implemented based on information access restrictions and the topic-specific policy on access control.',
     'يجب تطبيق تقنيات وإجراءات المصادقة الآمنة بناءً على قيود الوصول إلى المعلومات والسياسة المختصة بالتحكم في الوصول.'),
    ('A.8.6', 'Capacity management', 'إدارة السعة',
     'The use of resources shall be monitored and adjusted in line with current and expected capacity requirements.',
     'يجب مراقبة استخدام الموارد وتعديلها بما يتماشى مع متطلبات السعة الحالية والمتوقعة.'),
    ('A.8.7', 'Protection against malware', 'الحماية من البرمجيات الخبيثة',
     'Protection against malware shall be implemented and supported by appropriate user awareness.',
     'يجب تطبيق الحماية ضد البرمجيات الخبيثة ودعمها بتوعية مناسبة للمستخدمين.'),
    ('A.8.8', 'Management of technical vulnerabilities', 'إدارة الثغرات التقنية',
     "Information about technical vulnerabilities of information systems in use shall be obtained, the organization's exposure to such vulnerabilities shall be evaluated and appropriate measures shall be taken.",
     'يجب الحصول على معلومات عن الثغرات التقنية لأنظمة المعلومات المستخدمة، وتقييم تعرض المنظمة لهذه الثغرات، واتخاذ التدابير المناسبة.'),
    ('A.8.9', 'Configuration management', 'إدارة التكوينات',
     'Configurations, including security configurations, of hardware, software, services and networks shall be established, documented, implemented, monitored and reviewed.',
     'يجب وضع وتوثيق وتطبيق ومراقبة ومراجعة التكوينات، بما في ذلك التكوينات الأمنية، للأجهزة والبرامج والخدمات والشبكات.'),
    ('A.8.10', 'Information deletion', 'حذف المعلومات',
     'Information stored in information systems, devices or in any other storage media shall be deleted when no longer required.',
     'يجب حذف المعلومات المخزنة في أنظمة المعلومات أو الأجهزة أو أي وسائط تخزين أخرى عند انتفاء الحاجة إليها.'),
    ('A.8.11', 'Data masking', 'إخفاء البيانات',
     "Data masking shall be used in accordance with the organization's topic-specific policy on access control and other related topic-specific policies, and business requirements, taking applicable legislation into consideration.",
     'يجب استخدام إخفاء البيانات وفقاً لسياسة المنظمة المختصة بالتحكم في الوصول والسياسات المختصة بمواضيع محددة الأخرى ذات العلاقة، ومتطلبات الأعمال، مع مراعاة التشريعات المعمول بها.'),
    ('A.8.12', 'Data leakage prevention', 'منع تسرب البيانات',
     'Data leakage prevention measures shall be applied to systems, networks and any other devices that process, store or transmit sensitive information.',
     'يجب تطبيق تدابير منع تسرب البيانات على الأنظمة والشبكات وأي أجهزة أخرى تعالج أو تخزن أو تنقل معلومات حساسة.'),
    ('A.8.13', 'Information backup', 'النسخ الاحتياطي للمعلومات',
     'Backup copies of information, software and systems shall be maintained and regularly tested in accordance with the agreed topic-specific policy on backup.',
     'يجب الحفاظ على نسخ احتياطية للمعلومات والبرامج والأنظمة واختبارها بشكل منتظم وفقاً للسياسة المتفق عليها المختصة بالنسخ الاحتياطي.'),
    ('A.8.14', 'Redundancy of information processing facilities', 'التكرار في مرافق معالجة المعلومات',
     'Information processing facilities shall be implemented with redundancy sufficient to meet availability requirements.',
     'يجب تنفيذ مرافق معالجة المعلومات بقدر كافٍ من التكرار لتلبية متطلبات التوافر.'),
    ('A.8.15', 'Logging', 'تسجيل الأحداث',
     'Logs that record activities, exceptions, faults and other relevant events shall be produced, stored, protected and analysed.',
     'يجب إنتاج السجلات التي تُسجِّل الأنشطة والاستثناءات والأعطال والأحداث الأخرى ذات العلاقة وتخزينها وحمايتها وتحليلها.'),
    ('A.8.16', 'Monitoring activities', 'أنشطة المراقبة',
     'Networks, systems and applications shall be monitored for anomalous behaviour and appropriate actions taken to evaluate potential information security incidents.',
     'يجب مراقبة الشبكات والأنظمة والتطبيقات للكشف عن السلوك الشاذ واتخاذ الإجراءات المناسبة لتقييم حوادث أمن المعلومات المحتملة.'),
    ('A.8.17', 'Clock synchronization', 'مزامنة الساعة',
     'The clocks of information processing systems used by the organization shall be synchronized to approved time sources.',
     'يجب مزامنة ساعات أنظمة معالجة المعلومات التي تستخدمها المنظمة مع مصادر زمنية معتمدة.'),
    ('A.8.18', 'Use of privileged utility programs', 'استخدام البرامج المساعدة المتميزة',
     'The use of utility programs that can be capable of overriding system and application controls shall be restricted and tightly controlled.',
     'يجب تقييد استخدام البرامج المساعدة التي يمكنها تجاوز ضوابط الأنظمة والتطبيقات والتحكم فيها بإحكام.'),
    ('A.8.19', 'Installation of software on operational systems', 'تثبيت البرامج على الأنظمة التشغيلية',
     'Procedures and measures shall be implemented to securely manage software installation on operational systems.',
     'يجب تطبيق الإجراءات والتدابير لإدارة تثبيت البرامج على الأنظمة التشغيلية بشكل آمن.'),
    ('A.8.20', 'Networks security', 'أمن الشبكات',
     'Networks and network devices shall be secured, managed and controlled to protect information in systems and applications.',
     'يجب تأمين الشبكات وأجهزة الشبكات وإدارتها والتحكم فيها لحماية المعلومات في الأنظمة والتطبيقات.'),
    ('A.8.21', 'Security of network services', 'أمن خدمات الشبكة',
     'Security mechanisms, service levels and service requirements of network services shall be identified, implemented and monitored.',
     'يجب تحديد آليات الأمن ومستويات الخدمة ومتطلبات الخدمة لخدمات الشبكة وتطبيقها ومراقبتها.'),
    ('A.8.22', 'Segregation of networks', 'فصل الشبكات',
     "Groups of information services, users and information systems shall be segregated in the organization's networks.",
     'يجب الفصل بين مجموعات خدمات المعلومات والمستخدمين وأنظمة المعلومات في شبكات المنظمة.'),
    ('A.8.23', 'Web filtering', 'ترشيح الويب',
     'Access to external websites shall be managed to reduce exposure to malicious content.',
     'يجب إدارة الوصول إلى المواقع الإلكترونية الخارجية للحد من التعرض للمحتوى الخبيث.'),
    ('A.8.24', 'Use of cryptography', 'استخدام التشفير',
     'Rules for the effective use of cryptography, including cryptographic key management, shall be defined and implemented.',
     'يجب تعريف وتطبيق قواعد الاستخدام الفعّال للتشفير، بما في ذلك إدارة مفاتيح التشفير.'),
    ('A.8.25', 'Secure development life cycle', 'دورة حياة التطوير الآمن',
     'Rules for the secure development of software and systems shall be established and applied.',
     'يجب وضع وتطبيق قواعد للتطوير الآمن للبرمجيات والأنظمة.'),
    ('A.8.26', 'Application security requirements', 'متطلبات أمن التطبيقات',
     'Information security requirements shall be identified, specified and approved when developing or acquiring applications.',
     'يجب تحديد ومواصفة واعتماد متطلبات أمن المعلومات عند تطوير التطبيقات أو اقتنائها.'),
    ('A.8.27', 'Secure system architecture and engineering principles', 'مبادئ معمارية وهندسة الأنظمة الآمنة',
     'Principles for engineering secure systems shall be established, documented, maintained and applied to any information system development activities.',
     'يجب وضع وتوثيق والمحافظة على مبادئ هندسة الأنظمة الآمنة وتطبيقها على أي أنشطة تطوير لأنظمة المعلومات.'),
    ('A.8.28', 'Secure coding', 'البرمجة الآمنة',
     'Secure coding principles shall be applied to software development.',
     'يجب تطبيق مبادئ البرمجة الآمنة في تطوير البرمجيات.'),
    ('A.8.29', 'Security testing in development and acceptance', 'اختبار الأمن في التطوير والقبول',
     'Security testing processes shall be defined and implemented in the development life cycle.',
     'يجب تعريف وتطبيق عمليات اختبار الأمن في دورة حياة التطوير.'),
    ('A.8.30', 'Outsourced development', 'التطوير المُسند خارجياً',
     'The organization shall direct, monitor and review the activities related to outsourced system development.',
     'يجب على المنظمة توجيه ومراقبة ومراجعة الأنشطة المتعلقة بتطوير الأنظمة المُسند خارجياً.'),
    ('A.8.31', 'Separation of development, test and production environments',
     'الفصل بين بيئات التطوير والاختبار والإنتاج',
     'Development, testing and production environments shall be separated and secured.',
     'يجب فصل بيئات التطوير والاختبار والإنتاج وتأمينها.'),
    ('A.8.32', 'Change management', 'إدارة التغيير',
     'Changes to information processing facilities and information systems shall be subject to change management procedures.',
     'يجب أن تخضع التغييرات على مرافق معالجة المعلومات وأنظمة المعلومات لإجراءات إدارة التغيير.'),
    ('A.8.33', 'Test information', 'معلومات الاختبار',
     'Test information shall be appropriately selected, protected and managed.',
     'يجب اختيار معلومات الاختبار وحمايتها وإدارتها بشكل مناسب.'),
    ('A.8.34', 'Protection of information systems during audit testing',
     'حماية أنظمة المعلومات أثناء اختبارات التدقيق',
     'Audit tests and other assurance activities involving assessment of operational systems shall be planned and agreed between the tester and appropriate management.',
     'يجب التخطيط لاختبارات التدقيق وأنشطة التأكيد الأخرى التي تتضمن تقييم الأنظمة التشغيلية والاتفاق عليها بين المختبِر والإدارة المعنية.'),
]


class Command(BaseCommand):
    help = (
        "Seed ISO/IEC 27001:2022 Annex A (93 controls across 4 themes) "
        "into ComplianceControl. Idempotent."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        iso = ComplianceFramework.objects.get(framework_type='ISO_27001')

        # Update framework metadata (idempotent)
        iso.name = 'ISO/IEC 27001:2022 — Information Security Management'
        iso.description = (
            'International standard for information security management systems (ISMS). '
            'Annex A defines 93 reference controls organized into four themes — '
            'Organizational, People, Physical, and Technological controls — to address '
            'information security risks.'
        )
        iso.metadata = {
            'full_id': 'ISO/IEC 27001:2022',
            'year': 2022,
            'name_ar': 'المواصفة ISO/IEC 27001:2022 — إدارة أمن المعلومات',
            'description_ar': (
                'المواصفة الدولية لأنظمة إدارة أمن المعلومات (ISMS). يحدد الملحق "أ" '
                '93 ضابطاً مرجعياً موزعة على أربعة محاور — الضوابط التنظيمية، '
                'وضوابط الأفراد، والضوابط المادية، والضوابط التقنية — لمعالجة '
                'مخاطر أمن المعلومات.'
            ),
            'themes': [
                {'code': '5', 'name_en': 'Organizational controls', 'name_ar': 'الضوابط التنظيمية', 'count': 37},
                {'code': '6', 'name_en': 'People controls',          'name_ar': 'ضوابط الأفراد',     'count': 8},
                {'code': '7', 'name_en': 'Physical controls',        'name_ar': 'الضوابط المادية',    'count': 14},
                {'code': '8', 'name_en': 'Technological controls',   'name_ar': 'الضوابط التقنية',    'count': 34},
            ],
        }
        iso.save()

        # Create Domain + Subdomain rows (one subdomain per domain — flat
        # under each theme; Annex A is two-level so the subdomain layer is
        # cosmetic. Codes A.5.x ... A.8.x match the convention used by
        # migrate_iso_to_compliance_control.)
        subdomain_for = {}
        for prefix in sorted(THEMES, key=lambda p: THEMES[p]['order']):
            info = THEMES[prefix]
            domain, _ = ComplianceDomain.objects.update_or_create(
                framework=iso, code=prefix,
                defaults={
                    'name_en': info['name_en'],
                    'name_ar': info['name_ar'],
                    'order': info['order'],
                },
            )
            subdomain, _ = ComplianceSubdomain.objects.update_or_create(
                domain=domain, code=f'{prefix}.x',
                defaults={
                    'name_en': info['name_en'],
                    'name_ar': info['name_ar'],
                    'order': 1,
                },
            )
            subdomain_for[prefix] = subdomain

        # Upsert each Annex A control under its theme's subdomain.
        upserted = created_count = updated_count = unclassified = 0
        for code, name_en, name_ar, desc_en, desc_ar in CONTROLS:
            prefix = _theme_for(code)
            subdomain = subdomain_for.get(prefix)
            if subdomain is None:
                unclassified += 1
                continue
            _, created = ComplianceControl.objects.update_or_create(
                framework=iso, code=code,
                defaults={
                    'subdomain': subdomain,
                    'name_en': name_en,
                    'name_ar': name_ar,
                    'description_en': desc_en,
                    'description_ar': desc_ar,
                },
            )
            upserted += 1
            if created:
                created_count += 1
            else:
                updated_count += 1

        total = ComplianceControl.objects.filter(framework=iso).count()
        self.stdout.write(self.style.SUCCESS(
            f"ISO/IEC 27001:2022 upsert complete: "
            f"upserted={upserted} (created={created_count} updated={updated_count}) "
            f"unclassified={unclassified} "
            f"total under framework={total}"
        ))
