from django.core.management.base import BaseCommand
from django.contrib.auth.hashers import make_password
from risks.models import CRMSUser


class Command(BaseCommand):
    help = 'Ensure default admin user exists on production'

    def _ensure_user(self, username, email, full_name, password):
        pw_hash = make_password(password)
        if CRMSUser.objects.filter(username=username).exists():
            CRMSUser.objects.filter(username=username).update(
                email=email,
                full_name=full_name,
                role='admin',
                is_staff=True,
                is_superuser=True,
                is_active=True,
                password=pw_hash,
            )
            self.stdout.write(self.style.SUCCESS(f'Admin user updated: {username} / {password}'))
        else:
            CRMSUser.objects.create(
                username=username,
                email=email,
                full_name=full_name,
                role='admin',
                is_staff=True,
                is_superuser=True,
                is_active=True,
                password=pw_hash,
            )
            self.stdout.write(self.style.SUCCESS(f'Admin user created: {username} / {password}'))

    def handle(self, *args, **kwargs):
        self._ensure_user('admin',  'admin@crms.local',  'System Administrator',   'Admin@1234')
        self._ensure_user('admin2', 'admin2@crms.local', 'System Administrator 2', 'Admin@5678')
