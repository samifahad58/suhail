"""
Factory Boy factories for CRMS test suite.

Usage:
    from risks.factories import UserFactory, AdminUserFactory, RiskRegisterFactory
    user  = UserFactory()          # role='risk_owner', password='TestPass123!'
    admin = AdminUserFactory()     # is_staff=True, is_superuser=True, role='admin'
    risk  = RiskRegisterFactory()  # minimal RiskRegister with just risk_title
"""

import datetime

import factory
from django.contrib.auth import get_user_model

from risks.models import Department, RiskRegister, TreatmentPlan

User = get_user_model()


# ── Infrastructure ─────────────────────────────────────────────────────────────

class DepartmentFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Department

    name = factory.Sequence(lambda n: f'Department {n}')
    code = factory.Sequence(lambda n: f'DEPT{n:04d}')


# ── Users ──────────────────────────────────────────────────────────────────────

class UserFactory(factory.django.DjangoModelFactory):
    """Standard authenticated user — role defaults to risk_owner."""

    class Meta:
        model = User

    username  = factory.Sequence(lambda n: f'user{n}')
    email     = factory.LazyAttribute(lambda o: f'{o.username}@test.local')
    full_name = factory.LazyAttribute(lambda o: f'{o.username.capitalize()} User')
    role      = 'risk_owner'
    is_active = True

    # set_password handles hashing; raw string is the plain-text password
    password = factory.PostGenerationMethodCall('set_password', 'TestPass123!')


class AdminUserFactory(UserFactory):
    """Superuser / admin — passes IsAdminUser, CanReadRisk, CanWriteRisk."""

    username     = factory.Sequence(lambda n: f'admin{n}')
    is_staff     = True
    is_superuser = True
    role         = 'admin'


class RiskAnalystFactory(UserFactory):
    """Risk analyst — passes CanReadRisk and CanWriteRisk."""

    username = factory.Sequence(lambda n: f'analyst{n}')
    role     = 'risk_analyst'


class GRCManagerFactory(UserFactory):
    """GRC Manager — full read/write access to all risks."""

    username = factory.Sequence(lambda n: f'manager{n}')
    role     = 'grc_manager'


class AuditorFactory(UserFactory):
    """Auditor — read-only access to all risks."""

    username = factory.Sequence(lambda n: f'auditor{n}')
    role     = 'auditor'


class GovernanceSpecialistFactory(UserFactory):
    """Governance Specialist — read-only access to all risks."""

    username = factory.Sequence(lambda n: f'governance{n}')
    role     = 'governance_specialist'


# ── Risks ──────────────────────────────────────────────────────────────────────

class RiskRegisterFactory(factory.django.DjangoModelFactory):
    """Minimal RiskRegister — only risk_title is truly required."""

    class Meta:
        model = RiskRegister

    risk_title = factory.Sequence(lambda n: f'Test Risk {n}')


class TreatmentPlanFactory(factory.django.DjangoModelFactory):
    """Treatment plan linked to a RiskRegister."""

    class Meta:
        model = TreatmentPlan

    risk        = factory.SubFactory(RiskRegisterFactory)
    action_item = factory.Sequence(lambda n: f'Action {n}')
    deadline    = factory.LazyFunction(
        lambda: datetime.date.today() + datetime.timedelta(days=30)
    )
    status      = 'Pending'
