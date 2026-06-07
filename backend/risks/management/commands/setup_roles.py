from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group

class Command(BaseCommand):
    help = 'إنشاء أدوار ومجموعات نظام CRMS تلقائياً'

    def handle(self, *args, **kwargs):
        # الأدوار المعتمدة في وثيقة المشروع [cite: 193, 229, 314-331]
        roles = [
            'Admin',
            'GRC Manager',
            'Governance Specialist',
            'Risk Analyst',
            'Risk Owner',
            'Compliance Specialist',
            'Auditor',
            'Control Owner'
        ]

        for role in roles:
            group, created = Group.objects.get_or_create(name=role)
            if created:
                self.stdout.write(self.style.SUCCESS(f'✅ تم إنشاء مجموعة: {role}'))
            else:
                self.stdout.write(self.style.WARNING(f'⚠️ المجموعة موجودة مسبقاً: {role}'))

        self.stdout.write(self.style.SUCCESS('\n--- اكتمل إعداد كافة الأدوار بنجاح ---'))