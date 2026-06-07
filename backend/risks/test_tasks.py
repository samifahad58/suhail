"""
Tests for risks/tasks.py — Celery tasks.
Tasks are tested by calling the underlying function directly (no broker needed).
"""
from datetime import date, timedelta
from unittest.mock import patch

from django.test import TestCase

from risks.models import CRMSUser, RiskRegister, TreatmentPlan, Notification


def _make_user(username='taskuser', role='risk_analyst'):
    return CRMSUser.objects.create_user(
        username=username,
        email=f'{username}@test.local',
        password='Test1234!',
        full_name='Task User',
        role=role,
    )


def _make_risk(owner):
    return RiskRegister.objects.create(
        risk_title='Test Risk for Task',
        description='desc',
        owner_primary=owner,
    )


def _make_plan(risk, assignee, days_overdue=2, plan_status='Pending'):
    return TreatmentPlan.objects.create(
        risk=risk,
        action_item='Fix the issue',
        strategy='Mitigate',
        priority='medium',
        deadline=date.today() - timedelta(days=days_overdue),
        assigned_to=assignee,
        status=plan_status,
    )


class CheckOverdueNotificationsTests(TestCase):
    def setUp(self):
        self.user = _make_user()
        self.risk = _make_risk(self.user)

    def test_creates_notification_for_overdue_plan(self):
        from risks.tasks import check_overdue_notifications
        _make_plan(self.risk, self.user, days_overdue=3)

        result = check_overdue_notifications()

        self.assertEqual(result['created'], 1)
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.user,
                notification_type='treatment',
            ).count(),
            1,
        )

    def test_skips_completed_plans(self):
        from risks.tasks import check_overdue_notifications
        _make_plan(self.risk, self.user, days_overdue=3, plan_status='Completed')
        result = check_overdue_notifications()
        self.assertEqual(result['created'], 0)

    def test_skips_cancelled_plans(self):
        from risks.tasks import check_overdue_notifications
        _make_plan(self.risk, self.user, days_overdue=3, plan_status='Cancelled')
        result = check_overdue_notifications()
        self.assertEqual(result['created'], 0)

    def test_skips_plan_without_assignee(self):
        from risks.tasks import check_overdue_notifications
        TreatmentPlan.objects.create(
            risk=self.risk,
            action_item='Unassigned plan',
            strategy='Mitigate',
            priority='medium',
            deadline=date.today() - timedelta(days=2),
            status='Pending',
        )
        result = check_overdue_notifications()
        self.assertEqual(result['created'], 0)

    def test_no_duplicate_notification_same_day(self):
        from risks.tasks import check_overdue_notifications
        _make_plan(self.risk, self.user, days_overdue=3)

        check_overdue_notifications()
        result = check_overdue_notifications()

        self.assertEqual(result['created'], 0)
        self.assertEqual(
            Notification.objects.filter(recipient=self.user, notification_type='treatment').count(),
            1,
        )

    def test_future_deadline_not_overdue(self):
        from risks.tasks import check_overdue_notifications
        TreatmentPlan.objects.create(
            risk=self.risk,
            action_item='Future plan',
            strategy='Mitigate',
            priority='medium',
            deadline=date.today() + timedelta(days=5),
            assigned_to=self.user,
            status='Pending',
        )
        result = check_overdue_notifications()
        self.assertEqual(result['created'], 0)


class TakeRiskSnapshotTaskTests(TestCase):
    def test_calls_management_command(self):
        from risks.tasks import take_risk_snapshot
        with patch('django.core.management.call_command') as mock_cmd:
            result = take_risk_snapshot()
        mock_cmd.assert_called_once_with('take_snapshot')
        self.assertEqual(result['status'], 'ok')


class GenerateExecutiveReportTaskTests(TestCase):
    def setUp(self):
        self.user = _make_user('execuser')
        _make_risk(self.user)

    def test_returns_summary(self):
        from risks.tasks import generate_executive_report_async
        result = generate_executive_report_async({'period': 'Q1-2026'})
        self.assertEqual(result['period'], 'Q1-2026')
        self.assertIn('total_risks', result)
        self.assertIn('open_risks', result)
        self.assertGreaterEqual(result['total_risks'], 1)

    def test_default_period(self):
        from risks.tasks import generate_executive_report_async
        result = generate_executive_report_async({})
        self.assertEqual(result['period'], 'N/A')
