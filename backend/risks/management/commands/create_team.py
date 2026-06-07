from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model

class Command(BaseCommand):
    help = 'إنشاء حسابات الفريق كأدمن وكافة أدوار الـ GRC والأقسام'

    def handle(self, *args, **kwargs):
        # 1. فريق العمل (Superusers - الصلاحية الكاملة للتطوير) [cite: 28-32]
        team_members = [
            {'username': 'Sami_Fahad', 'role': 'Admin'},
            {'username': 'Rashid_Abdullah', 'role': 'Admin'},
            {'username': 'Salman_Humod', 'role': 'Admin'},
            {'username': 'Faisal_Abdulaziz', 'role': 'Admin'},
            {'username': 'Hussam_Fahad', 'role': 'Admin'},
        ]

        # 2. حسابات الأخصائيين (لاختبار صلاحيات RBAC وفصل المهام) [cite: 193, 314-331]
        specialists = [
            {'username': 'Risk_Analyst_User', 'role': 'Risk Analyst'},
            {'username': 'Gov_Specialist_User', 'role': 'Governance Specialist'},
            {'username': 'Compliance_Officer', 'role': 'Compliance Specialist'},
            {'username': 'Internal_Auditor', 'role': 'Auditor'},
            {'username': 'CISO_Manager', 'role': 'GRC Manager'},
        ]

        # 3. حسابات الأقسام (مالكي المخاطر والضوابط) [cite: 319-321]
        department_owners = [
            {'username': 'IT_Manager', 'role': 'Risk Owner'},
            {'username': 'HR_Director', 'role': 'Risk Owner'},
            {'username': 'Finance_Head', 'role': 'Risk Owner'},
            {'username': 'Ops_Director', 'role': 'Risk Owner'},
            {'username': 'Network_Admin', 'role': 'Control Owner'},
        ]

        default_password = "Crms@2026"

        # Role name → CRMSUser role field mapping
        role_map = {
            'Admin': 'admin',
            'GRC Manager': 'grc_manager',
            'Governance Specialist': 'governance_specialist',
            'Risk Analyst': 'risk_analyst',
            'Risk Owner': 'risk_owner',
            'Compliance Specialist': 'compliance_specialist',
            'Auditor': 'auditor',
            'Control Owner': 'risk_owner',
        }

        User = get_user_model()

        def create_and_assign(user_list):
            for data in user_list:
                username = data['username']
                email = f"{username.lower()}@crms.sa"
                crms_role = role_map.get(data['role'], 'risk_owner')
                user, created = User.objects.get_or_create(
                    username=username,
                    defaults={
                        'email': email,
                        'full_name': username.replace('_', ' '),
                        'role': crms_role,
                        'is_active': True,
                    }
                )
                user.set_password(default_password)
                
                # تفعيل دخول لوحة تحكم Django للفريق فقط
                if data['role'] == 'Admin':
                    user.is_staff = True
                    user.is_superuser = True
                else:
                    user.is_staff = False
                    user.is_superuser = False
                    
                user.save()

                try:
                    # ربط المستخدم بالمجموعة (Role) المقابلة
                    group = Group.objects.get(name=data['role'])
                    user.groups.add(group)
                    status = "✅ تم إنشاء" if created else "🔄 تم تحديث"
                    self.stdout.write(self.style.SUCCESS(f"{status} {data['username']} بدور {data['role']}"))
                except Group.DoesNotExist:
                    self.stdout.write(self.style.ERROR(f"❌ خطأ: المجموعة {data['role']} غير موجودة. تأكد من تشغيل setup_roles أولاً."))

        # بدء التنفيذ
        self.stdout.write(self.style.NOTICE("\n--- إعداد حسابات الفريق (Admins) ---"))
        create_and_assign(team_members)

        self.stdout.write(self.style.NOTICE("\n--- إعداد حسابات الأخصائيين (Specialists) ---"))
        create_and_assign(specialists)

        self.stdout.write(self.style.NOTICE("\n--- إعداد حسابات الأقسام (Owners) ---"))
        create_and_assign(department_owners)

        self.stdout.write(self.style.SUCCESS('\n🚀 اكتملت العملية! البيئة جاهزة الآن للاختبار.'))