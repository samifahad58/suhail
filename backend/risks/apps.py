"""
Risks app configuration with auto-seed of compliance frameworks on migrate.

Tier-1 seeders (always run, idempotent per-framework):
    - Foundational reference data (criteria + departments)
    - Base ComplianceFramework + Legislator rows
    - 11 per-framework CC seeders (NCA family + ISO/NIST/SAMA)
    - Policy template library

Tier-2 seeders (opt-in via SUHAIL_SEED_DEMO_DATA env var):
    - Sample users, assets, risk library
    - Full demo data (extra risks / treatments / snapshots)
    - TPRM demo vendors
    - Evidence demo

Failure of any single seeder is logged with full traceback and swallowed —
never blocks migrate or other seeders. Replaces the silent `except: pass`
that hid errors in the previous implementation.
"""
import logging
import os

from django.apps import AppConfig
from django.core.management import call_command
from django.db.models.signals import post_migrate


logger = logging.getLogger(__name__)


# (command_name, framework_type) — framework_type=None means no gate,
# the seeder is expected to be internally idempotent.
#
# Order matters: `seed_frameworks_base` must run BEFORE every per-framework
# CC seeder. seed_iso_27001_2022 / seed_nist_csf_2 / seed_sama_csf each call
# `ComplianceFramework.objects.get(framework_type=...)` and crash if the row
# is missing. seed_frameworks_base creates those four base rows (ECC / SAMA
# / ISO / NIST) + Legislators. The NCA-family seeders (ECC / TCC / OTCC /
# CCC / CSCC / DCC / NCMICC / OSMACC) use get_or_create so they are
# order-independent.
TIER_1_SEEDS = [
    # Foundational reference — app cannot function without these.
    ('seed_foundational', None),

    # Base ComplianceFramework + Legislator rows (creates the 4 framework
    # parents that every per-framework seeder below depends on).
    ('seed_frameworks_base', None),

    # NCA framework family (order-independent — use get_or_create internally)
    ('seed_ecc_2024', 'NCA_ECC'),
    ('seed_tcc',      'NCA_TCC'),
    ('seed_otcc',     'NCA_OTCC'),
    ('seed_ccc',      'NCA_CCC'),
    ('seed_cscc',     'NCA_CSCC'),
    ('seed_dcc',      'NCA_DCC'),
    ('seed_ncmicc',   'NCA_NCMICC'),
    ('seed_osmacc',   'NCA_OSMACC'),

    # International frameworks — depend on seed_frameworks_base having
    # created their ComplianceFramework row. NIST CSF 2.0 stores under
    # framework_type='NIST_800_53' in this codebase (see seed_nist_csf_2.py
    # and ComplianceFramework.FRAMEWORK_TYPES).
    ('seed_iso_27001_2022', 'ISO_27001'),
    ('seed_nist_csf_2',     'NIST_800_53'),
    ('seed_sama_csf',       'SAMA_CSF'),

    # Policy template library (reference content, uses update_or_create)
    ('seed_policy_templates', None),
]


# Demo data seeders — only run when SUHAIL_SEED_DEMO_DATA=true.
# Order matters: seed_presentation_demo runs LAST because it composes on top of
# what the first four seeders create (users, assets, risks, framework controls,
# evidence files) — it adds the gaps needed to fill every dashboard for a live
# presentation (audits, acknowledgments, exceptions, KRIs, monthly snapshots,
# control implementation status, governance).
TIER_2_SEEDS = [
    'seed_demo_data',
    'seed_full_demo',
    'seed_tprm',
    'seed_evidence_demo',
    'seed_presentation_demo',
]


def _seed_if_missing(command_name, framework_type=None):
    """Run a seeder if its framework data is not already present.

    Per-framework gate: when `framework_type` is given, skip if at least one
    ComplianceControl exists for that framework. Otherwise the seeder is
    invoked unconditionally and is expected to be internally idempotent.

    Any exception during the gate check or the seeder itself is logged with
    full traceback and swallowed — never blocks subsequent seeders.
    """
    try:
        if framework_type:
            from risks.models import ComplianceControl
            if ComplianceControl.objects.filter(
                framework__framework_type=framework_type
            ).exists():
                logger.info(
                    '[auto-seed] %s already seeded — skipping %s',
                    framework_type, command_name,
                )
                return

        logger.info('[auto-seed] running %s ...', command_name)
        call_command(command_name)
        logger.info('[auto-seed] OK %s', command_name)
    except Exception:
        logger.exception('[auto-seed] FAILED %s (continuing)', command_name)


def _auto_seed_compliance(sender, **kwargs):
    """post_migrate handler — Tier-1 always, Tier-2 on env opt-in."""
    for command_name, framework_type in TIER_1_SEEDS:
        _seed_if_missing(command_name, framework_type)

    seed_demo = os.environ.get('SUHAIL_SEED_DEMO_DATA', 'false').lower() == 'true'
    if seed_demo:
        logger.warning(
            '[auto-seed] SUHAIL_SEED_DEMO_DATA=true — seeding demo data'
        )
        for command_name in TIER_2_SEEDS:
            _seed_if_missing(command_name)
    else:
        logger.info(
            '[auto-seed] demo seeds skipped '
            '(set SUHAIL_SEED_DEMO_DATA=true to enable)'
        )


class RisksConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'risks'

    def ready(self):
        import risks.signals  # noqa: F401 — registers signal handlers
        # `sender=self` already restricts the signal to the risks app, but
        # `ready()` can run more than once under some startup paths (legacy
        # `default_app_config` + INSTALLED_APPS auto-discovery, gunicorn
        # worker boot, test reloads). `dispatch_uid` makes the connection
        # idempotent so the auto-seed routine runs exactly once per migrate.
        post_migrate.connect(
            _auto_seed_compliance,
            sender=self,
            dispatch_uid='risks.auto_seed_compliance',
        )
