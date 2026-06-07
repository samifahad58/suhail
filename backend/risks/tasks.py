"""
Celery tasks for Suhail GRC Platform.

Run worker:   celery -A config worker -l info
Run beat:     celery -A config beat   -l info
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def check_overdue_notifications(self):
    """
    Check all active treatment plans for overdue deadlines and create
    Notification records for owners/assignees.
    Runs every hour via Celery Beat.
    """
    try:
        from django.utils import timezone
        from risks.models import TreatmentPlan, Notification

        today = timezone.now().date()
        overdue = TreatmentPlan.objects.filter(
            deadline__lt=today,
        ).exclude(
            status__in=['Completed', 'Cancelled', 'Rejected'],
        ).select_related('assigned_to', 'risk')

        created = 0
        for plan in overdue:
            if not plan.assigned_to_id:
                continue
            # Avoid duplicate notifications for the same plan on the same day
            already_notified = Notification.objects.filter(
                recipient=plan.assigned_to,
                notification_type='treatment',
                title='خطة معالجة متأخرة',
                created_at__date=today,
            ).exists()
            if already_notified:
                continue

            Notification.objects.create(
                recipient=plan.assigned_to,
                notification_type='treatment',
                title='خطة معالجة متأخرة',
                message=f'الخطة "{plan.action_item}" تجاوزت موعدها النهائي {plan.deadline}.',
                priority='high',
            )
            created += 1

        logger.info('check_overdue_notifications: created %d notifications', created)
        return {'created': created}

    except Exception as exc:
        logger.error('check_overdue_notifications failed: %s', exc)
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True, max_retries=2)
def take_risk_snapshot(self):
    """
    Take a weekly snapshot of all open risks.
    Delegates to the existing management command.
    Runs every Sunday at midnight via Celery Beat.
    """
    try:
        from django.core.management import call_command
        call_command('take_snapshot')
        logger.info('take_risk_snapshot: snapshot created successfully')
        return {'status': 'ok'}
    except Exception as exc:
        logger.error('take_risk_snapshot failed: %s', exc)
        raise self.retry(exc=exc, countdown=300)


@shared_task(bind=True, max_retries=3)
def check_overdue_vendor_findings(self):
    """
    Create Notification records for vendor assessment findings past their
    due_date that are still open/in_progress. Runs daily via Celery Beat.
    """
    try:
        from django.utils import timezone
        from risks.models import VendorAssessmentFinding, Notification, CRMSUser

        today = timezone.now().date()
        overdue = VendorAssessmentFinding.objects.filter(
            due_date__lt=today,
            status__in=('open', 'in_progress'),
        ).select_related('assessment__vendor', 'assessment__vendor__owner')

        admins = list(CRMSUser.objects.filter(role='admin', is_active=True)[:3])

        created = 0
        for finding in overdue:
            vendor = finding.assessment.vendor
            recipient = vendor.owner or (admins[0] if admins else None)
            if not recipient:
                continue
            already = Notification.objects.filter(
                recipient=recipient,
                notification_type='vendor_finding',
                title__contains=finding.title[:50],
                created_at__date=today,
            ).exists()
            if already:
                continue
            Notification.objects.create(
                recipient=recipient,
                notification_type='vendor_finding',
                title=f'Overdue vendor finding: {finding.title[:80]}',
                message=(
                    f'Finding "{finding.title}" for vendor "{vendor.name}" '
                    f'was due on {finding.due_date} and is still {finding.status}.'
                ),
                link=f'/vendors/{vendor.id}',
            )
            created += 1

        logger.info('check_overdue_vendor_findings: created %d notifications', created)
        return {'created': created}

    except Exception as exc:
        logger.error('check_overdue_vendor_findings failed: %s', exc)
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True, max_retries=2)
def generate_executive_report_async(self, report_config: dict):
    """
    Generate an executive report in the background.
    report_config: dict with keys like {'period': 'Q1-2026', 'format': 'pdf'}
    """
    try:
        from risks.models import RiskRegister, TreatmentPlan, RiskException

        period = report_config.get('period', 'N/A')
        summary = {
            'period': period,
            'total_risks': RiskRegister.objects.count(),
            'open_risks': RiskRegister.objects.exclude(
                residual_evaluation_status__in=['Closed', 'Accepted']
            ).count(),
            'treatment_plans': TreatmentPlan.objects.count(),
            'exceptions': RiskException.objects.count(),
        }
        logger.info('generate_executive_report_async completed for period %s: %s', period, summary)
        return summary
    except Exception as exc:
        logger.error('generate_executive_report_async failed: %s', exc)
        raise self.retry(exc=exc, countdown=120)
