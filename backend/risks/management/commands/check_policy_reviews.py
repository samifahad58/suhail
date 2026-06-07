"""
Management command: check_policy_reviews
فحص السياسات اللي قارب أو انتهى موعد مراجعتها.

Usage:
    python manage.py check_policy_reviews              # تنفيذ كامل
    python manage.py check_policy_reviews --dry-run   # معاينة بدون تغييرات
    python manage.py check_policy_reviews --days-before 14  # تنبيه قبل 14 يوم
"""

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from risks.models import Notification, PolicyDocument

User = get_user_model()


class Command(BaseCommand):
    help = 'فحص السياسات اللي قارب أو انتهى موعد مراجعتها'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='عرض النتائج بدون تنفيذ أي تغييرات',
        )
        parser.add_argument(
            '--days-before',
            type=int,
            default=30,
            help='عدد الأيام قبل الموعد لإرسال تنبيه التذكير (افتراضي: 30)',
        )

    def handle(self, *args, **options):
        dry_run     = options['dry_run']
        days_before = options['days_before']
        today        = timezone.now().date()
        warning_date = today + timedelta(days=days_before)

        self.stdout.write(self.style.NOTICE(
            f'فحص السياسات — اليوم: {today}, تنبيه قبل: {days_before} يوم'
        ))
        if dry_run:
            self.stdout.write(self.style.WARNING('(وضع المعاينة — لا تغييرات ستُنفَّذ)\n'))

        # ── 1. سياسات انتهى موعد مراجعتها ────────────────────────────────────
        expired_qs = PolicyDocument.objects.filter(
            next_review_date__lt=today,
            status__in=['published', 'approved'],
        )
        expired_count = expired_qs.count()
        self.stdout.write(f'  سياسات منتهية الصلاحية: {expired_count}')

        if not dry_run:
            for policy in expired_qs:
                old_status    = policy.status
                policy.status = 'expired'
                policy.save(update_fields=['status', 'updated_at'])

                msg = (
                    f'انتهت صلاحية السياسة: "{policy.title}" — '
                    f'كان موعد المراجعة {policy.next_review_date}. يرجى المراجعة والتحديث.'
                )
                self._send_notification(policy, msg, title='سياسة منتهية الصلاحية')

                self.stdout.write(self.style.WARNING(
                    f'    ✗ {policy.title} ({old_status} → expired)'
                    f' — الموعد كان {policy.next_review_date}'
                ))
        else:
            for policy in expired_qs:
                self.stdout.write(
                    f'    [dry-run] {policy.title} (حالية: {policy.status})'
                    f' — الموعد {policy.next_review_date}'
                )

        # ── 2. سياسات قاربت موعد المراجعة ────────────────────────────────────
        upcoming_qs = PolicyDocument.objects.filter(
            next_review_date__gte=today,
            next_review_date__lte=warning_date,
            status__in=['published', 'approved'],
        )
        upcoming_count = upcoming_qs.count()
        self.stdout.write(
            f'  سياسات قاربت موعدها (خلال {days_before} يوم): {upcoming_count}'
        )

        if not dry_run:
            for policy in upcoming_qs:
                days_remaining = (policy.next_review_date - today).days
                msg = (
                    f'تذكير: السياسة "{policy.title}" تحتاج مراجعة خلال '
                    f'{days_remaining} يوم (الموعد: {policy.next_review_date}).'
                )
                self._send_notification(policy, msg, title='تذكير مراجعة سياسة')

                self.stdout.write(self.style.SUCCESS(
                    f'    ⚠ {policy.title} — متبقي {days_remaining} يوم'
                    f' ({policy.next_review_date})'
                ))
        else:
            for policy in upcoming_qs:
                days_remaining = (policy.next_review_date - today).days
                self.stdout.write(
                    f'    [dry-run] {policy.title} — متبقي {days_remaining} يوم'
                    f' ({policy.next_review_date})'
                )

        # ── 3. ملخص ───────────────────────────────────────────────────────────
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS(
            f'الملخص: {expired_count} منتهية، {upcoming_count} قاربت الموعد'
        ))
        if dry_run:
            self.stdout.write(self.style.NOTICE(
                '(وضع المعاينة — لم يُنفَّذ أي تغيير)'
            ))

    # ── Helpers ──────────────────────────────────────────────────────────────

    def _get_recipients(self, policy):
        """إرجاع مجموعة المستخدمين الذين يجب إشعارهم."""
        recipients = set()

        # صاحب السياسة
        if policy.owner_id:
            recipients.add(policy.owner)
        # منشئ السياسة
        if policy.created_by_id and policy.created_by != policy.owner:
            recipients.add(policy.created_by)

        # مديرو GRC والمشرفون
        for u in User.objects.filter(role__in=['admin', 'grc_manager'], is_active=True):
            recipients.add(u)

        return recipients

    def _send_notification(self, policy, message, title=''):
        """
        إنشاء Notification لكل مستلم.
        مضمون الـ idempotency: نستخدم get_or_create بالرسالة + المستلم.
        """
        for recipient in self._get_recipients(policy):
            Notification.objects.get_or_create(
                recipient=recipient,
                message=message,
                defaults={
                    'title':   title or 'تنبيه مراجعة سياسة',
                    'is_read': False,
                    'risk':    None,
                },
            )
