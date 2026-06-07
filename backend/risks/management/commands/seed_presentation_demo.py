"""
seed_presentation_demo.py
=========================

Tier-2 demo seeder #5 — runs AFTER seed_demo_data, seed_full_demo, seed_tprm,
and seed_evidence_demo. Composes the rich, cross-model dataset needed to fill
every dashboard and report for a live presentation. Picks up the gaps the
earlier four seeders left behind (audits, acknowledgments, exceptions, KRIs,
monthly snapshots, control implementation status, governance).

Idempotency contract
--------------------
Every write uses get_or_create on a stable natural key, or selects an existing
row by id + deterministic-state update. Re-running this command produces zero
duplicates. The compliance-status updates and KRI measurements are keyed off
hashable, repeatable inputs (control id / month index) so a re-run lands on
exactly the same outcome — no drift, no random noise.

Editorial tone
--------------
"Realistic well-managed environment" — primary frameworks (NCA ECC, ISO 27001)
look mature; secondary frameworks have visible gaps; the snapshot timeline
shows steady improvement quarter over quarter, ending at the current live
state in May-2026.
"""

from datetime import date, datetime, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Avg
from django.utils import timezone

from risks.models import (
    Asset,
    AuditChecklistItem,
    AuditExecution,
    AuditFinding,
    AuditPlan,
    Committee,
    CommitteeMeeting,
    ComplianceControl,
    ComplianceFramework,
    ControlEvidence,
    ControlLibraryDocument,
    ControlLibraryEntry,
    CRMSUser,
    Department,
    Evidence,
    EvidenceRequest,
    ImpactCriteria,
    KeyRiskIndicator,
    KRIMeasurement,
    LikelihoodCriteria,
    MeetingDecision,
    NonConformity,
    Notification,
    PolicyAcknowledgment,
    PolicyApproval,
    PolicyDocument,
    RiskAppetite,
    RiskException,
    RiskRegister,
    RiskSnapshot,
    StrategicObjective,
    TreatmentPlan,
)


# ───────────────────────────────────────────────────────────────────────────────
# Compliance status distribution per framework
# ───────────────────────────────────────────────────────────────────────────────
# (compliant %, partial %, not_compliant %, not_applicable %)
# Percentages must sum to 100. Picked deterministically per control via id-hash.
COMPLIANCE_PROFILE = {
    'NCA_ECC':     (50, 20, 27, 3),   # primary mandate — mature posture
    'ISO_27001':   (52, 20, 25, 3),   # primary ISMS — mature posture
    'NCA_TCC':     (35, 15, 45, 5),   # secondary — partial coverage
    'SAMA_CSF':    (30, 12, 53, 5),   # secondary — partial coverage
    'NIST_800_53': (28, 10, 57, 5),   # secondary — partial coverage
    # All other frameworks default to a "low maturity" profile
    '__default__': (8,   7, 80, 5),
}

# Justification text shown for not_applicable rows (SoA exclusions)
NA_JUSTIFICATIONS = [
    'Cloud-only environment — physical data centre control not applicable.',
    'Legacy mainframe decommissioned 2024 — control no longer in scope.',
    'Service hosted by managed provider — covered under contractual SLA + DPA.',
    'Not applicable to current organizational scope as defined in the SoA.',
]


class Command(BaseCommand):
    help = 'Seed the comprehensive presentation dataset (Tier-2, runs last).'

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write('Seeding presentation demo data...')

        ctx = self._build_context()
        if ctx is None:
            self.stdout.write(self.style.ERROR(
                '[ABORT] Required dependencies missing — earlier Tier-2 seeders must run first.'
            ))
            return

        self._seed_compliance_status(ctx)
        self._link_evidence_to_compliant_controls(ctx)
        self._seed_control_library(ctx)
        self._seed_additional_risks(ctx)
        self._seed_additional_treatment_plans(ctx)
        self._seed_monthly_snapshots(ctx)
        self._seed_audits(ctx)
        self._seed_audit_checklist_and_evidence_requests(ctx)
        self._seed_acknowledgments(ctx)
        self._seed_policy_approvals(ctx)
        self._seed_risk_exceptions(ctx)
        self._seed_kris(ctx)
        self._seed_governance(ctx)
        self._seed_risk_appetite(ctx)
        self._seed_notifications(ctx)

        self.stdout.write(self.style.SUCCESS('[OK] Presentation demo data seeded.'))

    # ── Context resolver ───────────────────────────────────────────────────────

    def _build_context(self):
        """Resolve commonly-used FKs once. Returns None if hard deps are missing."""
        ctx = {
            'today': date.today(),
            # Named demo users (seed_full_demo). Fall back to generic role-named
            # users (seed_demo_data) if the bilingual ones haven't run.
            'risk_manager': (
                CRMSUser.objects.filter(username='sami').first()
                or CRMSUser.objects.filter(role='grc_manager').first()
            ),
            'risk_analyst': (
                CRMSUser.objects.filter(username='fahad').first()
                or CRMSUser.objects.filter(role='risk_analyst').first()
            ),
            'risk_owner': (
                CRMSUser.objects.filter(username='abdullah').first()
                or CRMSUser.objects.filter(role='risk_owner').first()
            ),
            'auditor': (
                CRMSUser.objects.filter(username='salman').first()
                or CRMSUser.objects.filter(role='auditor').first()
            ),
            'compliance': CRMSUser.objects.filter(role='compliance_specialist').first(),
            'governance': CRMSUser.objects.filter(role='governance_specialist').first(),
            'admin': CRMSUser.objects.filter(is_superuser=True).first(),
            'dept_isec': Department.objects.filter(code='ISEC').first(),
            'dept_it': Department.objects.filter(code='IT-INFRA').first(),
            'dept_comp': Department.objects.filter(code='COMP').first(),
            'dept_ops': Department.objects.filter(code='OPS').first(),
        }
        # Tier-2 dependencies — if these aren't around we'd write nonsense.
        if not ctx['risk_manager'] or not ctx['risk_analyst'] or not ctx['risk_owner']:
            return None
        return ctx

    # ───────────────────────────────────────────────────────────────────────────
    # 1. ComplianceControl status (compliance_status / is_applicable / justification)
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_compliance_status(self, ctx):
        """Apply a realistic compliance posture per framework.

        Deterministic per control via index-within-framework so the resulting
        percentages match the COMPLIANCE_PROFILE exactly regardless of how the
        framework's controls are numbered. Re-runs are byte-identical (the
        ordering is stable because we order by `id`). Only writes when the
        current value differs from the target — touching the smallest possible
        set on a re-run.
        """
        total_updated = 0
        for fw in ComplianceFramework.objects.all():
            profile = COMPLIANCE_PROFILE.get(fw.framework_type, COMPLIANCE_PROFILE['__default__'])
            p_comp, p_part, p_nc, _p_na = profile
            updated = 0
            controls = list(ComplianceControl.objects.filter(framework=fw).order_by('id'))
            total = len(controls)
            if total == 0:
                continue
            # Convert percentages to exact row counts so a 22-control framework
            # still produces a representative split rather than landing in a
            # single bucket. The last bucket absorbs rounding leftovers.
            n_comp = round(total * p_comp / 100)
            n_part = round(total * p_part / 100)
            n_nc   = round(total * p_nc   / 100)
            n_na   = total - n_comp - n_part - n_nc
            if n_na < 0:                       # rounding overshoot — pull from not_compliant
                n_nc += n_na
                n_na = 0

            for idx, ctrl in enumerate(controls):
                if idx < n_comp:
                    status, applicable, justification = 'compliant', True, ''
                elif idx < n_comp + n_part:
                    status, applicable, justification = 'partial', True, ''
                elif idx < n_comp + n_part + n_nc:
                    status, applicable, justification = 'not_compliant', True, ''
                else:
                    status, applicable = 'not_compliant', False
                    justification = NA_JUSTIFICATIONS[ctrl.id % len(NA_JUSTIFICATIONS)]

                dirty = (
                    ctrl.compliance_status != status
                    or ctrl.is_applicable != applicable
                    or (ctrl.justification or '') != justification
                )
                if dirty:
                    ctrl.compliance_status = status
                    ctrl.is_applicable = applicable
                    ctrl.justification = justification
                    ctrl.updated_by = 'presentation-seeder'
                    ctrl.save(update_fields=[
                        'compliance_status', 'is_applicable', 'justification', 'updated_by',
                    ])
                    updated += 1
            self.stdout.write(
                f'  [OK] {fw.framework_type:<14} compliance status — '
                f'{total} controls, {updated} touched this run'
            )
            total_updated += updated
        self.stdout.write(f'  [OK] Total controls touched: {total_updated}')

    # ───────────────────────────────────────────────────────────────────────────
    # 2. Link existing demo Evidence to compliant controls (idempotent)
    # ───────────────────────────────────────────────────────────────────────────
    def _link_evidence_to_compliant_controls(self, ctx):
        """Round-robin link the 5 demo Evidence files to ~25 more compliant
        controls in NCA_ECC + ISO_27001. seed_evidence_demo already linked 10;
        this brings the total to ~35 control-evidence pairs."""
        evidences = list(Evidence.objects.order_by('id')[:5])
        if not evidences:
            self.stdout.write('  [SKIP] no Evidence rows — run seed_evidence_demo first')
            return
        admin = ctx['admin'] or ctx['risk_manager']
        target_controls = list(
            ComplianceControl.objects.filter(
                framework__framework_type__in=['NCA_ECC', 'ISO_27001'],
                compliance_status='compliant',
            ).order_by('id')[:25]
        )
        linked = 0
        for idx, ctrl in enumerate(target_controls):
            ev = evidences[idx % len(evidences)]
            _, was_created = ControlEvidence.objects.get_or_create(
                control=ctrl, evidence=ev,
                defaults={
                    'linked_by': admin,
                    'is_primary': False,
                    'notes': 'Presentation demo — evidence covering compliant control.',
                },
            )
            if was_created:
                linked += 1
        self.stdout.write(
            f'  [OK] Evidence linked to compliant controls '
            f'({linked} new links, {len(target_controls)} total candidates)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 3. Additional risks — CRMS-2026-021..040 (20 new rows)
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_additional_risks(self, ctx):
        """Add 20 risks to bring the heatmap to ~30 total with a varied
        severity / status distribution. Reuses seed_full_demo's pattern."""
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        risk_manager = ctx['risk_manager']
        auditor = ctx['auditor']

        def lh(v):
            return LikelihoodCriteria.objects.get(value=v)

        def im(v):
            return ImpactCriteria.objects.get(value=v)

        def asset(name):
            return Asset.objects.filter(name=name).first()

        # 20 risks spanning multiple taxonomies and status states.
        # (id, title, taxonomy, tactical, inh_i, inh_l, res_i, res_l, status,
        #  treatment, control_eff, owner, analyst, assets, start, due)
        #
        # Residual scores are tuned so a meaningful subset still falls in
        # the high (10-15) or critical (≥16) buckets — the Threat Landscape
        # endpoint counts by RESIDUAL_score, so an "all-green" residual
        # picture would zero out its KPI cards. Risks left as Planned or
        # with low control_effectiveness get higher residuals; well-
        # mitigated Completed risks drop further.
        risk_specs = [
            ('021', 'Insecure Default Credentials on Network Appliances',
             'Infrastructure Related Risk', 'Vulnerability & Patch Management Risk',
             5, 3, 2, 2, 'In Progress', 'Mitigate', 60, risk_owner, risk_analyst,
             ['Firewall Cluster', 'Network Infrastructure'], (2026, 1, 1), (2026, 4, 30)),
            ('022', 'Missing Endpoint Detection and Response (EDR) Coverage',
             'Infrastructure Related Risk', 'Technology Deficiency Risk',
             4, 4, 2, 2, 'Completed', 'Mitigate', 80, risk_owner, risk_analyst,
             ['Web Application Server', 'Database Server'], (2025, 9, 1), (2026, 2, 28)),
            ('023', 'Insufficient Network Segmentation Between Zones',
             'Infrastructure Related Risk', 'System & Integration Risk',
             5, 4, 4, 3, 'In Progress', 'Mitigate', 50, risk_owner, risk_analyst,
             ['Network Infrastructure', 'Firewall Cluster'], (2025, 11, 1), (2026, 6, 30)),
            ('024', 'Privileged Access Without Just-in-Time Controls',
             'Data Security Risk', 'Unauthorized Access',
             5, 3, 4, 3, 'Planned', 'Mitigate', 45, risk_owner, risk_analyst,
             ['Active Directory Server', 'Database Server'], (2026, 3, 1), (2026, 9, 30)),
            ('025', 'Shadow IT — Unsanctioned SaaS Adoption',
             'Data Security Risk', 'Data Leakage Risk',
             4, 4, 4, 3, 'In Progress', 'Mitigate', 40, risk_owner, risk_analyst,
             ['Cloud Storage'], (2025, 12, 1), (2026, 8, 31)),
            ('026', 'Lack of Centralized Security Event Logging',
             'Infrastructure Related Risk', 'Technology Deficiency Risk',
             4, 4, 2, 2, 'Completed', 'Mitigate', 85, risk_owner, risk_analyst,
             ['SIEM Platform'], (2025, 7, 1), (2025, 12, 31)),
            ('027', 'Third-Party Vendor Compromise via Supply Chain',
             'Third-Party Cybersecurity Risk', 'Supplier/Vendor Risk',
             5, 3, 4, 3, 'In Progress', 'Mitigate', 50, risk_manager, auditor,
             ['Cloud Storage', 'Email System'], (2026, 2, 1), (2026, 7, 31)),
            ('028', 'Mobile Device Management (MDM) Gaps',
             'Data Security Risk', 'Data Leakage Risk',
             4, 3, 2, 2, 'In Progress', 'Mitigate', 55, risk_owner, risk_analyst,
             ['Email System'], (2026, 1, 15), (2026, 5, 31)),
            ('029', 'Web Application Firewall Rules Outdated',
             'Business Applications Related Risk', 'Vulnerability Assessment',
             4, 4, 2, 2, 'In Progress', 'Mitigate', 65, risk_owner, risk_analyst,
             ['Web Application Server', 'Firewall Cluster'], (2025, 10, 1), (2026, 3, 31)),
            ('030', 'Incident Response Plan Not Tested in 12+ Months',
             'Infrastructure Related Risk', 'Cybersecurity Business Continuity Risk',
             5, 3, 4, 3, 'In Progress', 'Mitigate', 50, risk_manager, risk_analyst,
             ['SIEM Platform'], (2026, 1, 1), (2026, 6, 30)),
            ('031', 'Sensitive Data in Non-Production Environments',
             'Data Security Risk', 'Data Leakage Risk',
             4, 3, 4, 4, 'Planned', 'Mitigate', 35, risk_owner, risk_analyst,
             ['Database Server', 'HR Management System'], (2026, 4, 1), (2026, 9, 30)),
            ('032', 'Insufficient Container Image Vulnerability Scanning',
             'Business Applications Related Risk', 'Vulnerability Assessment',
             4, 4, 2, 2, 'In Progress', 'Mitigate', 60, risk_owner, risk_analyst,
             ['Web Application Server', 'Cloud Storage'], (2026, 2, 15), (2026, 6, 30)),
            ('033', 'Customer PII Stored Without Field-Level Encryption',
             'Data Security Risk', 'Unauthorized Access',
             5, 3, 3, 2, 'In Progress', 'Mitigate', 50, risk_owner, risk_analyst,
             ['Database Server', 'HR Management System'], (2025, 11, 1), (2026, 5, 31)),
            ('034', 'Email Spoofing — SPF/DKIM/DMARC Misconfigured',
             'Human Factor Risk', 'Social Engineering',
             4, 4, 2, 2, 'Completed', 'Mitigate', 90, risk_owner, risk_analyst,
             ['Email System'], (2025, 8, 1), (2025, 11, 30)),
            ('035', 'Excessive Permissions on Cloud IAM Roles',
             'Data Security Risk', 'Unauthorized Access',
             5, 4, 2, 2, 'In Progress', 'Mitigate', 55, risk_owner, risk_analyst,
             ['Cloud Storage', 'Active Directory Server'], (2026, 1, 1), (2026, 6, 30)),
            ('036', 'Lack of Data Classification Tagging on File Shares',
             'Data Security Risk', 'Data Leakage Risk',
             3, 4, 2, 2, 'In Progress', 'Mitigate', 45, risk_owner, risk_analyst,
             ['HR Management System', 'ERP System'], (2026, 2, 1), (2026, 8, 31)),
            ('037', 'No Formal Vendor Cybersecurity Risk Assessment Cadence',
             'Third-Party Cybersecurity Risk', 'Supplier/Vendor Risk',
             4, 3, 2, 2, 'In Progress', 'Mitigate', 60, risk_manager, auditor,
             ['Email System'], (2025, 12, 1), (2026, 6, 30)),
            ('038', 'OT/IoT Devices Lack Network Visibility',
             'Infrastructure Related Risk', 'Technology Deficiency Risk',
             4, 3, 4, 4, 'Planned', 'Accept', 30, risk_owner, risk_analyst,
             ['Network Infrastructure'], (2026, 5, 1), (2026, 11, 30)),
            ('039', 'Insufficient Privileged Session Recording',
             'Data Security Risk', 'Unauthorized Access',
             4, 3, 2, 2, 'In Progress', 'Mitigate', 55, risk_owner, risk_analyst,
             ['Active Directory Server'], (2026, 1, 1), (2026, 5, 31)),
            ('040', 'Backup Encryption Keys Stored With Backups',
             'Data Security Risk', 'Unauthorized Access',
             5, 2, 2, 1, 'Completed', 'Mitigate', 90, risk_owner, risk_analyst,
             ['Database Server', 'ERP System'], (2025, 9, 1), (2025, 12, 31)),
        ]

        # Risks that originated from an assessment campaign (vs being
        # entered straight into the register). The /risks/assessment page
        # filters RiskRegister by source='assessment' and groups by
        # assessment_batch — without this map it shows an empty state.
        # `risk_area` must be one of the wizard's canonical type codes
        # (cyber / physical / operational / compliance / thirdParty) —
        # the AssessmentList page maps the value through TYPE_LABEL_KEYS
        # to a translation key, and an unknown code surfaces the raw
        # string OR crashes resolveKey if the page passes t(undefined).
        ASSESSMENT_BATCH_MAP = {
            'CRMS-2026-022': ('ASSESS-2025-Q4-INFRA', 'cyber'),
            'CRMS-2026-026': ('ASSESS-2025-Q4-INFRA', 'cyber'),
            'CRMS-2026-029': ('ASSESS-2025-Q4-INFRA', 'cyber'),
            'CRMS-2026-034': ('ASSESS-2025-Q4-INFRA', 'cyber'),
            'CRMS-2026-040': ('ASSESS-2025-Q4-INFRA', 'cyber'),
            'CRMS-2026-035': ('ASSESS-2026-Q1-CLOUD', 'cyber'),
            'CRMS-2026-039': ('ASSESS-2026-Q1-CLOUD', 'cyber'),
            'CRMS-2026-024': ('ASSESS-2026-Q1-CLOUD', 'cyber'),
        }

        created = 0
        updated = 0
        for spec in risk_specs:
            (rid, title, tax, tactical, ii, il, ri, rl, status, treatment, eff,
             owner, analyst, asset_names, start, due) = spec
            uid = f'CRMS-2026-{rid}'
            assessment = ASSESSMENT_BATCH_MAP.get(uid)

            existing = RiskRegister.objects.filter(risk_unique_id=uid).first()
            if existing:
                # Upgrade pass — if a prior run of an older seeder version
                # populated this risk, bring its residual & assessment-
                # provenance fields up to spec without recreating the row.
                # Idempotent: once aligned, future runs find no diff.
                target_res_impact     = im(ri)
                target_res_likelihood = lh(rl)
                target_source         = 'assessment' if assessment else 'register'
                target_batch          = assessment[0] if assessment else None
                target_area           = assessment[1] if assessment else ''
                target_assessor       = (analyst.full_name if analyst and assessment else '')

                changes = {}
                # ImpactCriteria/LikelihoodCriteria use `value` as PK, so the
                # FK column on RiskRegister stores the .value (not an auto id).
                if existing.residual_impact_id != target_res_impact.value:
                    changes['residual_impact'] = target_res_impact
                if existing.residual_likelihood_id != target_res_likelihood.value:
                    changes['residual_likelihood'] = target_res_likelihood
                # Healing case — an earlier seeder run updated the FK columns
                # but Django's update_fields stripped the residual_score
                # recompute. Re-derive expected score from the (already up-
                # to-date) FK values and force a refresh if drift remains.
                expected_score = target_res_impact.value * target_res_likelihood.value
                if (existing.residual_score or 0) != expected_score:
                    # Touch residual_likelihood so save() recomputes the score
                    changes['residual_likelihood'] = target_res_likelihood
                if (existing.source or 'register') != target_source:
                    changes['source'] = target_source
                if (existing.assessment_batch or None) != target_batch:
                    changes['assessment_batch'] = target_batch
                if (existing.risk_area or '') != target_area:
                    changes['risk_area'] = target_area
                if (existing.assessor or '') != target_assessor:
                    changes['assessor'] = target_assessor
                if changes:
                    for k, v in changes.items():
                        setattr(existing, k, v)
                    # When residual_impact / residual_likelihood change, the
                    # model's save() override recomputes residual_score in
                    # memory — but Django's update_fields list filters which
                    # columns actually get written. Include residual_score
                    # in the writable set so the recomputed value persists.
                    fields_to_save = list(changes.keys())
                    if 'residual_impact' in changes or 'residual_likelihood' in changes:
                        if 'residual_score' not in fields_to_save:
                            fields_to_save.append('residual_score')
                    existing.save(update_fields=fields_to_save)
                    updated += 1
                continue

            risk = RiskRegister.objects.create(
                risk_unique_id=uid,
                risk_id=uid,
                risk_title=title,
                risk_taxonomy=tax,
                tactical_risk=tactical,
                description=f'Demo presentation risk — {title}.',
                associated_threats=f'Threats stemming from {tactical.lower()}.',
                associated_vulnerability=f'Vulnerabilities exposing the {tax.lower()} surface.',
                inherent_impact=im(ii),
                inherent_likelihood=lh(il),
                residual_impact=im(ri),
                residual_likelihood=lh(rl),
                treatment_strategy=treatment,
                current_control_description='Baseline controls in place; see action plan for residual remediation.',
                control_effectiveness=float(eff),
                action_plan='See linked TreatmentPlan rows.',
                implementation_status=status,
                owner_primary=owner,
                assessed_by_primary=analyst,
                start_date=date(*start),
                due_date=date(*due),
                # Stamp assessment provenance when the risk was found via
                # an assessment campaign (rest stay default source='register').
                source='assessment' if assessment else 'register',
                assessment_batch=assessment[0] if assessment else None,
                risk_area=assessment[1] if assessment else '',
                assessor=(analyst.full_name if analyst and assessment else ''),
            )
            for aname in asset_names:
                a = asset(aname)
                if a:
                    risk.assets.add(a)
            created += 1

        self.stdout.write(
            f'  [OK] Additional risks ({created} created, {updated} upgraded, '
            f'{len(risk_specs)} total)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 4. Treatment plans for the new risks
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_additional_treatment_plans(self, ctx):
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        risk_manager = ctx['risk_manager']

        plans_map = {
            'CRMS-2026-021': [
                ('Audit & rotate default credentials on every network appliance', risk_analyst, date(2026, 3, 31), 'In Progress'),
                ('Add credential-rotation policy enforcement via NAC',            risk_owner,   date(2026, 4, 30), 'Pending'),
            ],
            'CRMS-2026-022': [
                ('Deploy EDR agent on all servers and endpoints',                 risk_analyst, date(2026, 2, 15), 'Completed'),
                ('Integrate EDR alerts into SIEM',                                risk_analyst, date(2026, 2, 28), 'Completed'),
            ],
            'CRMS-2026-023': [
                ('Design micro-segmentation plan with zero-trust principles',     risk_manager, date(2026, 3, 31), 'In Progress'),
                ('Roll out segmentation policy across production zones',          risk_owner,   date(2026, 6, 30), 'Pending'),
            ],
            'CRMS-2026-024': [
                ('Procure PAM platform with JIT provisioning',                    risk_owner,   date(2026, 5, 31), 'Pending'),
            ],
            'CRMS-2026-025': [
                ('Inventory all SaaS apps via CASB discovery',                    risk_analyst, date(2026, 4, 30), 'In Progress'),
                ('Define sanctioned-app catalogue + onboarding workflow',         risk_owner,   date(2026, 8, 31), 'Pending'),
            ],
            'CRMS-2026-026': [
                ('Deploy SIEM with normalized log ingestion across all sources',  risk_analyst, date(2025, 12, 31), 'Completed'),
            ],
            'CRMS-2026-029': [
                ('Annual WAF rule audit with vendor advisory list',               risk_analyst, date(2026, 3, 31), 'In Progress'),
            ],
            'CRMS-2026-030': [
                ('Schedule and execute tabletop IR exercise',                     risk_manager, date(2026, 4, 30), 'In Progress'),
                ('Document lessons-learned and update IR playbooks',              risk_analyst, date(2026, 6, 30), 'Pending'),
            ],
            'CRMS-2026-033': [
                ('Implement TDE on PII columns in customer DB',                   risk_owner,   date(2026, 5, 31), 'In Progress'),
            ],
            'CRMS-2026-035': [
                ('Run IAM access review across all cloud roles',                  risk_owner,   date(2026, 3, 31), 'In Progress'),
                ('Implement permission-boundary policy template',                 risk_analyst, date(2026, 6, 30), 'Pending'),
            ],
        }

        created = 0
        for uid, plans in plans_map.items():
            risk = RiskRegister.objects.filter(risk_unique_id=uid).first()
            if not risk:
                continue
            for action, assigned, deadline, status in plans:
                _, was_created = TreatmentPlan.objects.get_or_create(
                    risk=risk, action_item=action,
                    defaults={'assigned_to': assigned, 'deadline': deadline, 'status': status},
                )
                if was_created:
                    created += 1
        self.stdout.write(f'  [OK] Additional treatment plans ({created} created)')

        # ── Normalize treatment state across ALL plans ─────────────────────
        # The /treatment-plans dashboard reports completion_rate as
        # completed_count / total — and reads completion_percentage on each
        # row for the per-row tooltip. After Tier-1 + this seeder, the
        # underlying mix skews "Pending-heavy" which makes the KPI feel
        # disconnected from the rest of the well-managed story. This pass:
        #   1. Bumps a deterministic subset of Pending plans (id % 2 == 1)
        #      to Completed — one-way, so re-runs stay stable.
        #   2. Fills completion_percentage from the (final) status so the
        #      row-level UI and the dashboard KPI tell the same story.
        # Idempotent: after the first run no Pending in the bumped subset
        # remains, and completion_percentage matches its target value.
        STATUS_TO_PCT = {
            'Completed': 100,
            'In Progress': 50,
            'Pending': 0,
            'Cancelled': 0,
            'Rejected': 0,
        }
        bumped = 0
        normalized = 0
        for plan in TreatmentPlan.objects.all().order_by('id'):
            target_status = plan.status
            if target_status == 'Pending' and (plan.id % 2 == 1):
                target_status = 'Completed'
            target_pct = STATUS_TO_PCT.get(target_status, plan.completion_percentage or 0)
            changes = {}
            if plan.status != target_status:
                changes['status'] = target_status
            if (plan.completion_percentage or 0) != target_pct:
                changes['completion_percentage'] = target_pct
            if changes:
                for k, v in changes.items():
                    setattr(plan, k, v)
                plan.save(update_fields=list(changes.keys()))
                if 'status' in changes:
                    bumped += 1
                if 'completion_percentage' in changes:
                    normalized += 1
        self.stdout.write(
            f'  [OK] Treatment plan normalization '
            f'({bumped} statuses bumped, {normalized} progress values filled)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 5. Monthly RiskSnapshot rows (Dec-2025 → May-2026)
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_monthly_snapshots(self, ctx):
        """Extend the 3 quarterly snapshots with 6 monthly ones. May-2026 is
        computed live so it matches whatever exists in the DB right now.

        snapshot_data structure must match what the trend endpoint reads
        (see backend/risks/management/commands/take_snapshot.py for canon):
            { 'breakdown': {'critical','high','medium','low'},
              'by_status': {...},
              'avg_inherent_score', 'avg_residual_score',
              'risks': [...],
              'compliance': {'average_rate', 'frameworks': [...]},
              'findings':   {'total','open','closed','closure_rate'} }
        The earlier 'by_level' shape was ignored by the trend endpoint, so
        the high/medium/low bars and compliance/findings lines stayed flat.
        """
        risk_manager = ctx['risk_manager']
        # Story arc: steady improvement Dec→May. Each tuple shapes a
        # plausible monthly state — counts trend down, compliance ticks up,
        # findings closure rate climbs.
        # (period_name, version_label, year, month, day, total, critical,
        #  breakdown, by_status, avg_inh, avg_res, compliance_rate,
        #  findings_total, findings_closed)
        monthly = [
            ('M-2025-12', 'ديسمبر 2025', 2025, 12, 31, 24,  6,
             {'critical': 6, 'high': 7,  'medium': 7,  'low': 4},
             {'open': 4, 'in_progress': 14, 'closed': 6},
             15.4, 11.8, 38.0,  9,  2),
            ('M-2026-01', 'يناير 2026',  2026, 1,  31, 26,  5,
             {'critical': 5, 'high': 8,  'medium': 8,  'low': 5},
             {'open': 4, 'in_progress': 15, 'closed': 7},
             15.1, 10.6, 41.0, 11,  3),
            ('M-2026-02', 'فبراير 2026', 2026, 2,  28, 27,  5,
             {'critical': 5, 'high': 8,  'medium': 9,  'low': 5},
             {'open': 3, 'in_progress': 16, 'closed': 8},
             14.8, 9.7,  44.0, 13,  4),
            ('M-2026-03', 'مارس 2026',   2026, 3,  31, 28,  4,
             {'critical': 4, 'high': 8,  'medium': 10, 'low': 6},
             {'open': 3, 'in_progress': 17, 'closed': 8},
             14.4, 8.9,  47.0, 15,  6),
            ('M-2026-04', 'أبريل 2026',  2026, 4,  30, 29,  3,
             {'critical': 3, 'high': 9,  'medium': 11, 'low': 6},
             {'open': 2, 'in_progress': 18, 'closed': 9},
             14.0, 7.8,  50.0, 17,  8),
            # May-2026 row is computed live from current state below
        ]

        # Per-framework compliance trend rows — same identity each month,
        # just nudging the rates up over time. Reads from the live framework
        # list so a missing framework doesn't kill the row.
        fw_list = list(ComplianceFramework.objects.filter(is_active=True).order_by('id'))

        def synthetic_frameworks(month_idx):
            """Synthesize per-framework compliance points for an earlier
            month. Primary frameworks land around the target rates from
            COMPLIANCE_PROFILE; secondary frameworks lag. Each subsequent
            month_idx adds a small uplift to model improvement."""
            rows = []
            uplift = month_idx * 1.5
            for fw in fw_list:
                profile = COMPLIANCE_PROFILE.get(fw.framework_type, COMPLIANCE_PROFILE['__default__'])
                p_comp, p_part, _p_nc, _p_na = profile
                # Same calculate_compliance_rate intuition: full credit for
                # compliant, half for partial. Apply a small negative offset
                # so the historical series ends just below current state.
                rate = p_comp + (p_part * 0.5) - 6.0 + uplift
                rate = max(0.0, round(rate, 1))
                rows.append({
                    'framework_id':   fw.id,
                    'framework_name': fw.name,
                    'compliance_rate': rate,
                })
            return rows

        created = 0
        upgraded = 0
        for idx, (period, label, y, m, d, total, crit, breakdown,
                  by_status, avg_i, avg_r, comp_rate, find_tot, find_closed) in enumerate(monthly):
            frameworks_payload = synthetic_frameworks(idx)
            payload = {
                'breakdown':            breakdown,
                'by_status':            by_status,
                'avg_inherent_score':   avg_i,
                'avg_residual_score':   avg_r,
                'library_count':        65,
                'risks':                [],
                'compliance': {
                    'average_rate':     comp_rate,
                    'frameworks':       frameworks_payload,
                },
                'findings': {
                    'total':            find_tot,
                    'open':             find_tot - find_closed,
                    'closed':           find_closed,
                    'closure_rate':     round((find_closed / find_tot * 100) if find_tot else 0, 1),
                },
            }
            snap, was_created = RiskSnapshot.objects.get_or_create(
                period_name=period,
                defaults={
                    'version_label': label,
                    'snapshot_date': date(y, m, d),
                    'purpose': 'ad_hoc',
                    'created_by': risk_manager,
                    'total_risks': total,
                    'critical_risks': crit,
                    'snapshot_data': payload,
                },
            )
            if was_created:
                created += 1
            else:
                # Upgrade pass — older versions of this seeder wrote
                # snapshot_data with `by_level` instead of `breakdown`, and
                # without compliance/findings blocks. The trend endpoint
                # reads `breakdown` and silently zeroes the other series
                # when keys are missing. Overwrite any row that still
                # follows the legacy layout.
                if 'breakdown' not in (snap.snapshot_data or {}):
                    snap.snapshot_data = payload
                    snap.total_risks = total
                    snap.critical_risks = crit
                    snap.save(update_fields=['snapshot_data', 'total_risks', 'critical_risks'])
                    upgraded += 1

        # Live May-2026 snapshot — derived from the actual DB state so the
        # last point on the trend chart matches every other dashboard.
        live_period = 'M-2026-05'
        live_existing = RiskSnapshot.objects.filter(period_name=live_period).first()
        if live_existing is None or 'breakdown' not in (live_existing.snapshot_data or {}):
            qs = RiskRegister.objects.all()
            total = qs.count()
            breakdown = {
                'critical': qs.filter(inherent_score__gte=16).count(),
                'high':     qs.filter(inherent_score__gte=10, inherent_score__lte=15).count(),
                'medium':   qs.filter(inherent_score__gte=5,  inherent_score__lte=9).count(),
                'low':      qs.filter(inherent_score__lte=4).count(),
            }
            by_status_live = {
                'open':        qs.filter(implementation_status='Open').count(),
                'in_progress': qs.filter(implementation_status='In Progress').count(),
                'closed':      qs.filter(implementation_status__in=['Closed', 'Completed']).count(),
            }
            avg_inh = float(qs.aggregate(a=Avg('inherent_score'))['a'] or 0)
            avg_res = float(qs.aggregate(a=Avg('residual_score'))['a'] or 0)

            # Live compliance: re-run the same math the canonical snapshot
            # builder uses (compliant + 0.5*partial / applicable * 100).
            comp_rows = []
            comp_total = 0.0
            for fw in fw_list:
                controls = ComplianceControl.objects.filter(framework=fw, is_applicable=True)
                tot_c = controls.count()
                if tot_c == 0:
                    continue
                implemented = controls.filter(compliance_status='compliant').count()
                partial     = controls.filter(compliance_status='partial').count()
                rate = round((implemented + 0.5 * partial) / tot_c * 100, 1)
                comp_rows.append({
                    'framework_id': fw.id, 'framework_name': fw.name,
                    'total_controls': tot_c, 'implemented': implemented,
                    'partial': partial, 'compliance_rate': rate,
                })
                comp_total += rate
            avg_compliance = round(comp_total / len(comp_rows), 1) if comp_rows else 0.0

            # Live findings counts
            all_findings = AuditFinding.objects.all()
            f_total = all_findings.count()
            f_open  = all_findings.filter(status__in=['open', 'in_progress']).count()
            f_closed = all_findings.filter(status__in=['closed', 'verified', 'resolved']).count()

            live_payload = {
                'breakdown':          breakdown,
                'by_status':          by_status_live,
                'avg_inherent_score': round(avg_inh, 2),
                'avg_residual_score': round(avg_res, 2),
                'library_count':      65,
                'risks': [
                    {
                        'risk_unique_id':        r.risk_unique_id,
                        'risk_title':            r.risk_title,
                        'risk_taxonomy':         r.risk_taxonomy or '',
                        'inherent_score':        r.inherent_score or 0,
                        'residual_score':        r.residual_score or 0,
                        'implementation_status': r.implementation_status or '',
                        'treatment_strategy':    r.treatment_strategy or '',
                    }
                    for r in qs.order_by('risk_unique_id')
                ],
                'compliance': {'average_rate': avg_compliance, 'frameworks': comp_rows},
                'findings':   {
                    'total': f_total, 'open': f_open, 'closed': f_closed,
                    'closure_rate': round((f_closed / f_total * 100) if f_total else 0, 1),
                },
            }
            if live_existing is None:
                RiskSnapshot.objects.create(
                    period_name=live_period,
                    version_label='مايو 2026',
                    snapshot_date=date(2026, 5, 24),
                    purpose='ad_hoc',
                    created_by=risk_manager,
                    total_risks=total,
                    critical_risks=breakdown['critical'],
                    snapshot_data=live_payload,
                )
                created += 1
            else:
                # Live row exists from a prior seeder run but with the old
                # `by_level` layout — bring it onto the new schema.
                live_existing.snapshot_data = live_payload
                live_existing.total_risks = total
                live_existing.critical_risks = breakdown['critical']
                live_existing.save(update_fields=[
                    'snapshot_data', 'total_risks', 'critical_risks',
                ])
                upgraded += 1

        self.stdout.write(
            f'  [OK] Monthly risk snapshots '
            f'({created} created, {upgraded} upgraded, 6 target total)'
        )

        # ── Upgrade pass: seed_full_demo's 3 quarterly snapshots ──────────
        # Those rows were written before the trend endpoint expected the
        # `breakdown` / `compliance` / `findings` layout, so the chart's
        # high/medium/low bars and compliance & findings lines render as
        # zero at the quarterly points — producing a choppy chart. Back-
        # fill plausible historical values so the 9-point chart reads as
        # one continuous improvement story.
        quarterly_backfill = {
            'Q3-2025': {  # Sep 30 — earliest, least mature
                'total': 10, 'crit': 4,
                'breakdown': {'critical': 4, 'high': 2, 'medium': 3, 'low': 1},
                'by_status': {'open': 5, 'in_progress': 4, 'closed': 1},
                'avg_inh': 14.8, 'avg_res': 12.3,
                'comp_rate': 28.0,
                'find_tot': 5, 'find_closed': 1,
            },
            'Q4-2025': {  # Dec 31 — bridge to monthlies
                'total': 10, 'crit': 3,
                'breakdown': {'critical': 3, 'high': 3, 'medium': 3, 'low': 1},
                'by_status': {'open': 4, 'in_progress': 5, 'closed': 1},
                'avg_inh': 14.2, 'avg_res': 11.5,
                'comp_rate': 33.0,
                'find_tot': 7, 'find_closed': 2,
            },
            'Q1-2026': {  # Feb 25 — between M-2026-01 and M-2026-02
                'total': 10, 'crit': 2,
                'breakdown': {'critical': 2, 'high': 4, 'medium': 3, 'low': 1},
                'by_status': {'open': 3, 'in_progress': 6, 'closed': 1},
                'avg_inh': 13.5, 'avg_res': 10.4,
                'comp_rate': 42.0,
                'find_tot': 12, 'find_closed': 4,
            },
        }
        q_upgraded = 0
        for period, qb in quarterly_backfill.items():
            snap = RiskSnapshot.objects.filter(period_name=period).first()
            if not snap:
                continue
            sd = snap.snapshot_data or {}
            if 'breakdown' in sd:
                continue  # already upgraded
            sd['breakdown']          = qb['breakdown']
            sd['by_status']          = qb['by_status']
            sd['avg_inherent_score'] = qb['avg_inh']
            sd['avg_residual_score'] = qb['avg_res']
            sd['compliance'] = {
                'average_rate': qb['comp_rate'],
                'frameworks':   synthetic_frameworks(0),  # earliest profile
            }
            sd['findings'] = {
                'total':        qb['find_tot'],
                'open':         qb['find_tot'] - qb['find_closed'],
                'closed':       qb['find_closed'],
                'closure_rate': round((qb['find_closed'] / qb['find_tot'] * 100) if qb['find_tot'] else 0, 1),
            }
            snap.snapshot_data = sd
            snap.save(update_fields=['snapshot_data'])
            q_upgraded += 1
        if q_upgraded:
            self.stdout.write(f'  [OK] Quarterly snapshots back-filled ({q_upgraded} upgraded)')

    # ───────────────────────────────────────────────────────────────────────────
    # 6. Audits — plans + executions + findings + non-conformities
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_audits(self, ctx):
        auditor = ctx['auditor']
        risk_manager = ctx['risk_manager']
        risk_owner = ctx['risk_owner']

        nca_ecc = ComplianceFramework.objects.filter(framework_type='NCA_ECC').first()
        iso = ComplianceFramework.objects.filter(framework_type='ISO_27001').first()
        sama = ComplianceFramework.objects.filter(framework_type='SAMA_CSF').first()

        plans_spec = [
            ('Annual ISO 27001 Internal Audit — 2025', 'internal', iso, 'completed',
             date(2025, 10, 1), date(2025, 12, 15),
             'Annual internal audit covering ISO 27001:2022 Annex A control families across IT and Information Security.'),
            ('NCA ECC Q1-2026 Compliance Audit', 'compliance', nca_ecc, 'in_progress',
             date(2026, 2, 1), date(2026, 6, 30),
             'Compliance audit against NCA ECC-2:2024 — mandatory controls for the financial sector.'),
            ('SAMA CSF Risk-Based Audit — H1 2026', 'risk_based', sama, 'planned',
             date(2026, 6, 1), date(2026, 9, 30),
             'Risk-based audit targeting the highest-impact SAMA CSF subdomains for the H1 2026 review cycle.'),
        ]

        created_plans = 0
        plan_objs = []
        for title, atype, fw, status, start, end, scope in plans_spec:
            plan, was_created = AuditPlan.objects.get_or_create(
                title=title,
                defaults={
                    'audit_type': atype,
                    'framework': fw,
                    'scope': scope,
                    'objectives': 'Validate control design and operating effectiveness; identify gaps and recommendations.',
                    'start_date': start,
                    'end_date': end,
                    'lead_auditor': auditor,
                    'status': status,
                    'created_by': risk_manager,
                },
            )
            if was_created:
                created_plans += 1
            plan_objs.append(plan)
        self.stdout.write(f'  [OK] Audit plans ({created_plans} created, {len(plans_spec)} total)')

        # Executions — one per plan + an additional pass on the ISO plan
        executions_spec = [
            (plan_objs[0], 'Annex A.5 — Information security policies',         'completed', 'conforming',          'Policies documented, reviewed annually, published organization-wide.'),
            (plan_objs[0], 'Annex A.8 — Asset management',                      'completed', 'partially_conforming','Inventory complete; classification labels missing on ~12% of assets.'),
            (plan_objs[1], 'محور الحوكمة — السياسات والإجراءات',                 'in_progress', 'partially_conforming','مراجعة السياسات جارية؛ بعضها يحتاج تحديث الإصدار.'),
            (plan_objs[1], 'محور الحماية — إدارة الهوية والوصول',                 'in_progress', 'non_conforming',      'لم يتم تفعيل MFA على جميع الأنظمة الحساسة بعد.'),
        ]
        created_exec = 0
        exec_objs = []
        for plan, item, status, result, notes in executions_spec:
            ex, was_created = AuditExecution.objects.get_or_create(
                audit_plan=plan, checklist_item=item,
                defaults={
                    'status': status, 'result': result, 'notes': notes,
                    'auditor': auditor,
                    'executed_at': timezone.now() if status == 'completed' else None,
                },
            )
            if was_created:
                created_exec += 1
            exec_objs.append(ex)
        self.stdout.write(f'  [OK] Audit executions ({created_exec} created, {len(executions_spec)} total)')

        # Findings — 18 across the 3 plans, varied severity & status
        # Find a handful of real ComplianceControl rows to attach as control_ref_cc.
        ctrl_lookup = {}
        for fw_type in ['NCA_ECC', 'ISO_27001', 'SAMA_CSF']:
            ctrl_lookup[fw_type] = list(
                ComplianceControl.objects.filter(framework__framework_type=fw_type).order_by('id')[:6]
            )

        def ctrl_for(fw_type, idx):
            arr = ctrl_lookup.get(fw_type) or []
            return arr[idx % len(arr)] if arr else None

        # Pull a couple of risks to set converted_risk_id on a few findings.
        sample_risks = list(RiskRegister.objects.order_by('id')[:8])

        findings_spec = [
            (plan_objs[0], 'Access review evidence not retained for 90 days',
             'minor', 'closed', 'A.5.18 evidence trail incomplete for two quarters.', 'ISO_27001', 0, None),
            (plan_objs[0], 'Backup restore test not executed in Q3-2025',
             'major', 'resolved', 'Backup restore test missed; compensating controls in place.', 'ISO_27001', 1, sample_risks[5] if len(sample_risks) > 5 else None),
            (plan_objs[0], 'Mobile device enrollment policy not enforced',
             'minor', 'in_progress', 'MDM enrolment optional for BYOD endpoints.', 'ISO_27001', 2, None),
            (plan_objs[0], 'Privileged account password rotation period exceeds policy',
             'major', 'closed', 'Service-account passwords rotated annually instead of quarterly.', 'ISO_27001', 3, None),
            (plan_objs[0], 'Vendor security questionnaire missing for two new suppliers',
             'observation', 'closed', 'Onboarding workflow gap identified.', 'ISO_27001', 4, None),
            (plan_objs[0], 'Information security awareness training completion rate 78%',
             'minor', 'verified', 'Below 90% target; remediation plan in place.', 'ISO_27001', 5, None),

            (plan_objs[1], 'Critical infrastructure assets not classified per ECC',
             'critical', 'in_progress', 'ECC تصنيف الأصول الحساسة غير مكتمل.', 'NCA_ECC', 0, sample_risks[0] if sample_risks else None),
            (plan_objs[1], 'MFA not enforced on remote admin access',
             'critical', 'in_progress', 'MFA غير مفعّل على الوصول الإداري عن بعد.', 'NCA_ECC', 1, sample_risks[1] if len(sample_risks) > 1 else None),
            (plan_objs[1], 'Cybersecurity strategy not reviewed annually',
             'major', 'open', 'لم تُراجع الاستراتيجية السيبرانية منذ 14 شهر.', 'NCA_ECC', 2, None),
            (plan_objs[1], 'Cryptographic key management procedure missing',
             'major', 'in_progress', 'لا يوجد إجراء موثّق لإدارة دورة حياة المفاتيح.', 'NCA_ECC', 3, sample_risks[8] if len(sample_risks) > 8 else None),
            (plan_objs[1], 'Patch management SLA exceeded for critical vulnerabilities',
             'major', 'open', 'بعض الترقيعات الحرجة تجاوزت SLA الـ 14 يوم.', 'NCA_ECC', 4, sample_risks[2] if len(sample_risks) > 2 else None),
            (plan_objs[1], 'Cybersecurity incident drill not executed in 12 months',
             'major', 'open', 'لم تُجرَ تمارين الاستجابة منذ سنة.', 'NCA_ECC', 5, None),
            (plan_objs[1], 'Third-party risk assessment incomplete for cloud providers',
             'minor', 'open', 'تقييم مزودي السحابة ناقص.', 'NCA_ECC', 0, None),
            (plan_objs[1], 'Asset disposal procedure missing for retired media',
             'observation', 'open', 'إجراء التخلص من الوسائط المسربة غير موثّق.', 'NCA_ECC', 1, None),
            (plan_objs[1], 'BCM exercise not performed in 18 months',
             'major', 'open', 'تمرين استمرارية الأعمال لم يُنفّذ منذ 18 شهر.', 'NCA_ECC', 2, None),

            (plan_objs[2], 'SAMA CSF asset register lacks data classification field',
             'minor', 'open', 'Asset register missing data classification column.', 'SAMA_CSF', 0, None),
            (plan_objs[2], 'Customer data masking missing in lower environments',
             'major', 'open', 'PII visible in UAT / staging environments.', 'SAMA_CSF', 1, sample_risks[3] if len(sample_risks) > 3 else None),
            (plan_objs[2], 'Threat intelligence feeds not integrated into SOC',
             'minor', 'open', 'SOC does not consume external threat intel feeds.', 'SAMA_CSF', 2, None),
        ]

        created_findings = 0
        finding_objs = []
        for plan, title, severity, status, desc, fw_type, ctrl_idx, related_risk in findings_spec:
            f, was_created = AuditFinding.objects.get_or_create(
                audit_plan=plan, title=title,
                defaults={
                    'description': desc,
                    'severity': severity,
                    'status': status,
                    'owner': risk_owner,
                    'due_date': date(2026, 7, 31),
                    'control_ref_cc': ctrl_for(fw_type, ctrl_idx),
                    'recommendation': 'Apply documented remediation; verify in next cycle.',
                    'created_by': auditor,
                    'converted_risk_id': related_risk.id if related_risk else None,
                },
            )
            if was_created:
                created_findings += 1
            finding_objs.append(f)
        self.stdout.write(f'  [OK] Audit findings ({created_findings} created, {len(findings_spec)} total)')

        # Non-conformities — 3 covering critical & major findings
        nc_specs = [
            (finding_objs[6], 'Asset classification process not aligned with ECC requirements.',
             'five_whys', 'Define and roll out ECC-aligned classification scheme; train asset owners.',
             'Annual asset-classification refresh; integrate into onboarding.',
             'corrective_action_planned', date(2026, 9, 30)),
            (finding_objs[7], 'Legacy systems lack native MFA support.',
             'fishbone', 'Migrate legacy auth to SAML/OIDC; enforce MFA at gateway for remaining systems.',
             'Quarterly access review with MFA-coverage report.',
             'corrective_action_implemented', date(2026, 6, 30)),
            (finding_objs[9], 'No formal key-management procedure exists.',
             'five_whys', 'Draft and approve key-management procedure; deploy HSM; document key lifecycle.',
             'Annual key-management procedure review.',
             'root_cause_analysis', date(2026, 8, 31)),
        ]
        created_nc = 0
        for finding, root, method, corrective, preventive, status, target in nc_specs:
            _, was_created = NonConformity.objects.get_or_create(
                finding=finding,
                defaults={
                    'root_cause': root, 'root_cause_method': method,
                    'corrective_action': corrective, 'preventive_action': preventive,
                    'status': status, 'responsible': risk_owner, 'target_date': target,
                },
            )
            if was_created:
                created_nc += 1
        self.stdout.write(f'  [OK] Non-conformities ({created_nc} created, {len(nc_specs)} total)')

    # ───────────────────────────────────────────────────────────────────────────
    # 7. Policy acknowledgments
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_acknowledgments(self, ctx):
        """All users × all published policies. Distribution per (user, policy)
        pair is deterministic — 80% acknowledged, 10% pending in-window,
        10% overdue — keyed by (user_id, policy_id) so re-runs are idempotent."""
        admin = ctx['admin'] or ctx['risk_manager']
        users = list(CRMSUser.objects.filter(is_active=True).order_by('id'))
        policies = list(PolicyDocument.objects.filter(status='published').order_by('id'))
        if not users or not policies:
            self.stdout.write('  [SKIP] no users or no published policies — nothing to acknowledge')
            return

        now = timezone.now()
        today = ctx['today']
        created = 0

        for user in users:
            for policy in policies:
                bucket = (user.id * 7 + policy.id) % 10
                version = policy.version or '1.0'

                if PolicyAcknowledgment.objects.filter(
                    policy=policy, user=user, version=version,
                ).exists():
                    continue

                if bucket < 8:    # 80% acknowledged
                    status = 'acknowledged'
                    ack_time = now - timedelta(days=10 + (bucket * 3))
                    due = today + timedelta(days=14)
                elif bucket == 8: # 10% pending in-window
                    status = 'pending'
                    ack_time = None
                    due = today + timedelta(days=10)
                else:             # 10% overdue
                    status = 'pending'
                    ack_time = None
                    due = today - timedelta(days=7)

                PolicyAcknowledgment.objects.create(
                    policy=policy, user=user, version=version,
                    status=status, requested_by=admin,
                    acknowledged_at=ack_time, due_date=due,
                )
                created += 1

        total = PolicyAcknowledgment.objects.count()
        self.stdout.write(f'  [OK] Policy acknowledgments ({created} created, {total} total)')

    # ───────────────────────────────────────────────────────────────────────────
    # 8. Risk exceptions — across the full workflow
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_risk_exceptions(self, ctx):
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        risk_manager = ctx['risk_manager']

        # Pick six risks deterministically — first six by id.
        risks = list(RiskRegister.objects.order_by('id')[:6])
        if not risks:
            self.stdout.write('  [SKIP] no risks to attach exceptions to')
            return

        now = timezone.now()
        today = ctx['today']

        # Each spec: (risk_idx, title, status, analyst_notes, manager_notes,
        #             expiry_offset_days, submitted_days_ago,
        #             analyst_review_days_ago, manager_decision_days_ago)
        # submitted_days_ago must be GREATER than the review/decision ages
        # so the resolution-time math (decided - submitted) stays positive.
        # The Exceptions /stats endpoint computes avg_resolution_days from
        # those deltas — negative numbers there make the KPI nonsensical.
        spec = [
            (0, 'Temporary acceptance — MFA rollout phase 2',         'approved',
             'Compensating controls verified; recommend approval for 90 days.',
             'Approved subject to quarterly review and the documented remediation plan.',
             60, 35, 30, 25),
            (1, 'Defer encryption upgrade for archive tier',          'pending_manager',
             'Compensating controls in place; awaiting GRC Manager decision.',
             None, None, 10, 3, None),
            (2, 'Extended retention for litigation hold',             'pending_analyst',
             None, None, None, 4, None, None),
            (3, 'Rejected — proposed exemption from patch SLA',       'rejected',
             'Risk too high to accept; remediate within SLA.',
             'Rejected — patch SLA is mandatory under ECC. Remediate within the standard window.',
             None, 22, 18, 15),
            (4, 'Closed exception — superseded by full mitigation',   'resolved',
             'Resolved at analyst stage — full mitigation implemented.',
             None, None, 50, 40, None),
            (5, 'Expired — exception period lapsed without renewal',  'expired',
             'Compensating controls accepted at the time.',
             'Originally approved; period lapsed and not renewed.',
             -10, 100, 95, 90),
        ]

        created = 0
        updated = 0
        for (idx, title, status, analyst_notes, manager_notes,
             expiry_off, submitted_ago, analyst_ago, mgr_ago) in spec:
            risk = risks[idx]
            existing = RiskException.objects.filter(risk=risk, title=title).first()
            if existing:
                # Upgrade pass — back-date submitted_at if it was set to
                # "now" by an earlier seeder run (which leaves the
                # resolution-time math negative). Recognize the symptom:
                # submitted_at within the last day for a row that has a
                # past manager_decision_at.
                if submitted_ago is not None:
                    target_submitted = now - timedelta(days=submitted_ago)
                    drift_days = abs((existing.submitted_at - target_submitted).days)
                    if drift_days > 1:
                        RiskException.objects.filter(pk=existing.pk).update(
                            submitted_at=target_submitted
                        )
                        updated += 1
                continue
            exc = RiskException(
                risk=risk,
                title=title,
                justification=(
                    'Compensating controls in place; risk owner has accepted residual exposure '
                    'for the requested period pending the planned remediation milestone.'
                ),
                status=status,
                submitted_by=risk_owner,
                analyst_notes=analyst_notes,
                analyst_reviewed_by=risk_analyst if analyst_ago is not None else None,
                analyst_reviewed_at=(now - timedelta(days=analyst_ago)) if analyst_ago is not None else None,
                manager_notes=manager_notes,
                manager_decision_by=risk_manager if mgr_ago is not None else None,
                manager_decision_at=(now - timedelta(days=mgr_ago)) if mgr_ago is not None else None,
                expiry_date=(today + timedelta(days=expiry_off)) if expiry_off is not None else None,
            )
            exc.save()
            # submitted_at is auto_now_add — it just landed at "now". To get
            # realistic resolution-time KPIs we have to back-date it after
            # save() with a direct UPDATE that bypasses auto_now_add.
            if submitted_ago is not None:
                RiskException.objects.filter(pk=exc.pk).update(
                    submitted_at=now - timedelta(days=submitted_ago)
                )
            created += 1

        self.stdout.write(
            f'  [OK] Risk exceptions ({created} created, {updated} back-dated, '
            f'{len(spec)} target)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 9. KRIs + monthly measurements
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_kris(self, ctx):
        risk_owner = ctx['risk_owner']
        risk_manager = ctx['risk_manager']

        # Need at least 6 risks to attach KRIs to.
        risks = {r.risk_unique_id: r for r in RiskRegister.objects.all()}
        kri_specs = [
            ('متوسط زمن تثبيت الترقيعات الحرجة', 'Critical Patch SLA Days',
             'CRMS-2026-013', 'days', 14, 21, 30, 'above',
             [12, 16, 18, 22, 19, 17]),
            ('تغطية MFA على الأنظمة الحساسة', 'MFA Coverage on Critical Systems',
             'CRMS-2026-012', 'percentage', 95, 80, 60, 'below',
             [60, 68, 75, 82, 88, 91]),
            ('إجمالي المخاطر الحرجة المفتوحة', 'Open Critical Risks',
             'CRMS-2026-011', 'count', 2, 4, 6, 'above',
             [6, 5, 5, 4, 3, 3]),
            ('نسبة إنجاز خطط المعالجة', 'Treatment Plan Completion Rate',
             'CRMS-2026-017', 'percentage', 80, 60, 40, 'below',
             [42, 48, 55, 61, 67, 73]),
            ('عدد محاولات التصيد الناجحة شهرياً', 'Successful Phishing Attempts',
             'CRMS-2026-018', 'count', 0, 2, 5, 'above',
             [4, 3, 2, 2, 1, 1]),
            ('متوسط درجة المخاطر المتبقية', 'Average Residual Risk Score',
             'CRMS-2026-020', 'score', 6, 9, 12, 'above',
             [11.8, 10.6, 9.7, 8.9, 7.8, 7.2]),
        ]

        created_kris = 0
        created_measurements = 0

        # Six monthly measurement timestamps, Dec-2025 → May-2026
        months = [
            (2025, 12, 'ديسمبر 2025'),
            (2026, 1,  'يناير 2026'),
            (2026, 2,  'فبراير 2026'),
            (2026, 3,  'مارس 2026'),
            (2026, 4,  'أبريل 2026'),
            (2026, 5,  'مايو 2026'),
        ]

        for name_ar, name_en, risk_uid, unit, t_green, t_yellow, t_red, direction, values in kri_specs:
            risk = risks.get(risk_uid)
            if not risk:
                continue
            kri, was_created = KeyRiskIndicator.objects.get_or_create(
                name=name_ar, risk=risk,
                defaults={
                    'name_en': name_en,
                    'description': f'KRI tracking — {name_en}.',
                    'owner': risk_owner,
                    'unit': unit,
                    'frequency': 'monthly',
                    'threshold_green': float(t_green),
                    'threshold_yellow': float(t_yellow),
                    'threshold_red': float(t_red),
                    'threshold_direction': direction,
                    'created_by': risk_manager,
                },
            )
            if was_created:
                created_kris += 1

            # Seed 6 monthly measurements — idempotent on (kri, period).
            for (y, m, period_label), value in zip(months, values):
                if KRIMeasurement.objects.filter(kri=kri, period=period_label).exists():
                    continue
                status = kri.calculate_status(float(value))
                KRIMeasurement.objects.create(
                    kri=kri, value=float(value), status=status,
                    period=period_label, measured_by=risk_owner,
                )
                created_measurements += 1

            # Update the KRI's current state from the latest measurement.
            latest = KRIMeasurement.objects.filter(kri=kri).order_by('-measured_at').first()
            if latest:
                kri.current_value = latest.value
                kri.current_status = latest.status
                kri.last_measured_at = latest.measured_at
                kri.save(update_fields=['current_value', 'current_status', 'last_measured_at'])

        self.stdout.write(
            f'  [OK] KRIs ({created_kris} created, {len(kri_specs)} total) — '
            f'measurements ({created_measurements} created)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 10. Governance — Committees + Meetings + Decisions + Strategic Objectives
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_governance(self, ctx):
        risk_manager = ctx['risk_manager']
        governance = ctx['governance']
        auditor = ctx['auditor']
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        compliance = ctx['compliance']

        # ── Strategic objectives ──────────────────────────────────────────────
        objectives = [
            ('رفع مستوى الامتثال للضوابط الأساسية', 'Increase NCA ECC compliance to 90%',
             'تحقيق مستوى امتثال 90% أو أعلى لجميع الضوابط الأساسية للأمن السيبراني بحلول نهاية 2026.',
             'on_track', 'high', 70, date(2026, 12, 31)),
            ('تطوير قدرات الاستجابة للحوادث', 'Mature Incident Response Capability',
             'تأسيس فريق SOC داخلي مع قدرات اكتشاف واستجابة على مدار الساعة.',
             'on_track', 'high', 55, date(2026, 9, 30)),
            ('تقليل المخاطر السحابية', 'Reduce Cloud Misconfiguration Risk',
             'نشر منصة CSPM ومراجعة دورية لتكوينات السحابة.',
             'at_risk', 'high', 35, date(2026, 6, 30)),
            ('تعزيز الوعي السيبراني', 'Cybersecurity Awareness Maturity',
             'الوصول إلى معدل إكمال 95% لبرنامج التوعية السنوي.',
             'on_track', 'medium', 78, date(2026, 12, 31)),
        ]
        created_obj = 0
        for title, title_en, desc, status, prio, progress, target in objectives:
            _, was_created = StrategicObjective.objects.get_or_create(
                title=title,
                defaults={
                    'title_en': title_en,
                    'description': desc,
                    'status': status,
                    'priority': prio,
                    'progress': progress,
                    'target_date': target,
                    'owner': risk_manager,
                    'created_by': risk_manager,
                },
            )
            if was_created:
                created_obj += 1
        self.stdout.write(f'  [OK] Strategic objectives ({created_obj} created)')

        # ── Committees ────────────────────────────────────────────────────────
        committees_spec = [
            ('لجنة الأمن السيبراني', 'Cybersecurity Steering Committee',
             'لجنة قيادية تشرف على استراتيجية الأمن السيبراني وقرارات المخاطر الكبرى.',
             'quarterly',
             ['الإشراف على استراتيجية الأمن السيبراني',
              'اعتماد سياسات الأمن السيبراني',
              'مراجعة المخاطر الحرجة']),
            ('لجنة إدارة المخاطر', 'Risk Management Committee',
             'لجنة تشغيلية لمراجعة سجل المخاطر وخطط المعالجة الشهرية.',
             'monthly',
             ['مراجعة المخاطر العالية والحرجة',
              'اعتماد خطط المعالجة',
              'متابعة الاستثناءات']),
            ('لجنة الامتثال والتدقيق', 'Compliance & Audit Committee',
             'لجنة الإشراف على الامتثال للأطر التنظيمية وملاحظات التدقيق.',
             'quarterly',
             ['مراجعة الامتثال للأطر التنظيمية',
              'متابعة نتائج التدقيق',
              'اعتماد خطط التصحيح']),
        ]
        committee_objs = []
        created_c = 0
        for name, name_en, desc, freq, resp in committees_spec:
            c, was_created = Committee.objects.get_or_create(
                name=name,
                defaults={
                    'name_en': name_en, 'description': desc,
                    'chair': risk_manager, 'secretary': governance or risk_analyst,
                    'frequency': freq, 'responsibilities': resp,
                    'is_active': True,
                },
            )
            committee_objs.append(c)
            if was_created:
                # Add members (idempotent — set() replaces, but only on create)
                members = [u for u in [risk_manager, governance, compliance, auditor, risk_owner, risk_analyst] if u]
                c.members.set(members)
                created_c += 1
        self.stdout.write(f'  [OK] Committees ({created_c} created)')

        # ── Meetings (2 per committee) ────────────────────────────────────────
        meetings_spec = [
            (committee_objs[0], 'الاجتماع الربعي الأول 2026', datetime(2026, 1, 22, 10, 0), 'completed',
             'مراجعة الاستراتيجية، تقييم المخاطر الحرجة، اعتماد سياسة الاستجابة للحوادث.'),
            (committee_objs[0], 'الاجتماع الربعي الثاني 2026', datetime(2026, 4, 24, 10, 0), 'completed',
             'مراجعة تقدم خطط المعالجة، اعتماد ميزانية الأمن السيبراني 2026.'),
            (committee_objs[1], 'اجتماع مارس 2026', datetime(2026, 3, 12, 13, 0), 'completed',
             'مراجعة سجل المخاطر، 8 خطط معالجة، 3 استثناءات قيد المراجعة.'),
            (committee_objs[1], 'اجتماع أبريل 2026', datetime(2026, 4, 16, 13, 0), 'completed',
             'مراجعة لقطة الربع الأول، تحديث شهية المخاطر، 2 استثناء معتمد.'),
            (committee_objs[2], 'الاجتماع الربعي 2026/Q1', datetime(2026, 3, 25, 11, 0), 'completed',
             'مراجعة نتائج تدقيق ISO 27001، خطة تدقيق NCA ECC للربع الثاني.'),
            (committee_objs[2], 'الاجتماع القادم 2026/Q2', datetime(2026, 6, 25, 11, 0), 'scheduled',
             'مراجعة نتائج تدقيق NCA ECC الأولية، إعداد التقرير السنوي للامتثال.'),
        ]
        meeting_objs = []
        created_m = 0
        for c, title, when, status, agenda in meetings_spec:
            m, was_created = CommitteeMeeting.objects.get_or_create(
                committee=c, title=title,
                defaults={
                    'date': timezone.make_aware(when) if timezone.is_naive(when) else when,
                    'duration_minutes': 90,
                    'location': 'قاعة الاجتماعات الرئيسية',
                    'status': status,
                    'agenda': agenda,
                    'minutes': 'محضر الاجتماع موثّق ومعتمد.' if status == 'completed' else '',
                    'created_by': risk_manager,
                },
            )
            meeting_objs.append(m)
            if was_created:
                attendees = [u for u in [risk_manager, governance, compliance, auditor, risk_owner, risk_analyst] if u]
                m.attendees.set(attendees)
                created_m += 1
        self.stdout.write(f'  [OK] Committee meetings ({created_m} created)')

        # ── Decisions (1-2 per meeting) ───────────────────────────────────────
        # Skip the future/scheduled meeting (last entry).
        decisions_spec = [
            (meeting_objs[0], 'DEC-2026-001', 'اعتماد سياسة الاستجابة للحوادث المحدّثة',
             risk_manager, 'completed', 'high', date(2026, 2, 15)),
            (meeting_objs[0], 'DEC-2026-002', 'تمويل مشروع تطوير قدرات SOC',
             risk_manager, 'in_progress', 'high', date(2026, 9, 30)),
            (meeting_objs[1], 'DEC-2026-003', 'اعتماد ميزانية الأمن السيبراني 2026',
             risk_manager, 'completed', 'high', date(2026, 5, 1)),
            (meeting_objs[2], 'DEC-2026-004', 'تحديث سجل المخاطر بـ 3 مخاطر جديدة',
             risk_owner, 'completed', 'medium', date(2026, 3, 31)),
            (meeting_objs[2], 'DEC-2026-005', 'مراجعة استثناءات مخاطر MFA',
             risk_analyst, 'completed', 'medium', date(2026, 3, 25)),
            (meeting_objs[3], 'DEC-2026-006', 'تحديث شهية المخاطر للمخاطر السحابية',
             risk_manager, 'in_progress', 'medium', date(2026, 6, 30)),
            (meeting_objs[4], 'DEC-2026-007', 'إغلاق ملاحظات تدقيق ISO 27001 المتبقية',
             auditor, 'in_progress', 'high', date(2026, 6, 30)),
            (meeting_objs[4], 'DEC-2026-008', 'إعداد خطة الاستجابة لملاحظات NCA ECC',
             compliance or auditor, 'pending', 'high', date(2026, 7, 31)),
        ]
        created_d = 0
        for meeting, num, title, assigned, status, prio, due in decisions_spec:
            _, was_created = MeetingDecision.objects.get_or_create(
                meeting=meeting, decision_number=num,
                defaults={
                    'title': title,
                    'description': 'قرار اللجنة موثّق ومرفوع للمسؤول للتنفيذ والمتابعة.',
                    'assigned_to': assigned, 'status': status, 'priority': prio,
                    'due_date': due,
                    'completion_date': due if status == 'completed' else None,
                },
            )
            if was_created:
                created_d += 1
        self.stdout.write(f'  [OK] Meeting decisions ({created_d} created)')

    # ───────────────────────────────────────────────────────────────────────────
    # 11. Risk appetite — single active record
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_risk_appetite(self, ctx):
        risk_manager = ctx['risk_manager']
        if RiskAppetite.objects.filter(is_active=True).exists():
            self.stdout.write('  [SKIP] active RiskAppetite already exists')
            return
        RiskAppetite.objects.create(
            max_acceptable_score=12,
            max_residual_score=6,
            critical_threshold=20,
            high_threshold=15,
            medium_threshold=8,
            max_open_critical=4,
            max_open_high=12,
            max_total_open=40,
            enforcement='warn',
            appetite_statement=(
                'تتبنى المؤسسة شهية مخاطر متحفظة في مجال الأمن السيبراني. '
                'لا يُقبل تشغيل أي خدمة تتجاوز درجة المخاطر المتبقية 6 دون موافقة لجنة الأمن السيبراني.'
            ),
            appetite_statement_en=(
                'The organization maintains a conservative cybersecurity risk appetite. '
                'No service may operate with a residual risk score above 6 without explicit '
                'Cybersecurity Steering Committee approval.'
            ),
            approved_by=risk_manager,
            approved_date=date(2026, 1, 15),
            review_date=date(2027, 1, 15),
            is_active=True,
            created_by=risk_manager,
        )
        self.stdout.write('  [OK] Risk appetite (1 active record created)')

    # ───────────────────────────────────────────────────────────────────────────
    # 12. Control library — uploaded reference framework documents + entries
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_control_library(self, ctx):
        """Seed 3 ControlLibraryDocument rows with sample entries. These power
        the /compliance (Controls Library) page — without them it shows an
        empty state."""
        admin = ctx['admin'] or ctx['risk_manager']

        library_specs = [
            {
                'name': 'NCA ECC-2:2024 Mapping',
                'file_name': 'NCA-ECC-2-2024-Mapping.xlsx',
                'file_type': 'xlsx',
                'entries': [
                    ('1-1-1', 'Cybersecurity Strategy', 'استراتيجية الأمن السيبراني المعتمدة من الإدارة العليا.', 'Governance'),
                    ('1-2-1', 'Cybersecurity Policy',  'سياسة الأمن السيبراني المعتمدة موثقة ومُبلَّغة.',         'Governance'),
                    ('2-1-1', 'Asset Management',     'سجل أصول معلوماتية مُحدَّث ومُصنَّف.',                   'Asset Management'),
                    ('2-2-1', 'Identity & Access',     'إدارة الهوية والوصول مع MFA على الأنظمة الحساسة.',       'Identity & Access'),
                    ('2-3-1', 'Data Protection',       'حماية البيانات بالتشفير وأثناء النقل والتخزين.',         'Data Protection'),
                    ('2-9-1', 'Incident Management',   'خطة استجابة للحوادث السيبرانية موثَّقة ومُختبرَة.',      'Incident Response'),
                    ('3-1-1', 'Third-Party Cyber',     'إدارة المخاطر السيبرانية للأطراف الخارجية.',            'Third-Party'),
                    ('4-1-1', 'Cloud Computing',       'متطلبات الحوسبة السحابية وفق الضوابط.',                  'Cloud'),
                ],
            },
            {
                'name': 'ISO/IEC 27001:2022 Annex A Mapping',
                'file_name': 'ISO-27001-2022-AnnexA.csv',
                'file_type': 'csv',
                'entries': [
                    ('A.5.1',  'Policies for Information Security',     'Set of policies defined by management.',                    'Organizational'),
                    ('A.5.7',  'Threat Intelligence',                   'Threat-intel collection and analysis program.',             'Organizational'),
                    ('A.5.23', 'Cloud Service Security',                'Process for acquisition and use of cloud services.',        'Organizational'),
                    ('A.6.3',  'Information Security Awareness',        'Awareness, education and training program.',                'People'),
                    ('A.7.4',  'Physical Security Monitoring',          'Continuous monitoring of physical perimeters.',             'Physical'),
                    ('A.8.7',  'Protection Against Malware',            'Endpoint protection across the estate.',                    'Technological'),
                    ('A.8.16', 'Monitoring Activities',                 'Centralized logging + monitoring of security events.',      'Technological'),
                    ('A.8.24', 'Use of Cryptography',                   'Cryptographic key lifecycle managed end-to-end.',           'Technological'),
                ],
            },
            {
                'name': 'NIST CSF 2.0 Mapping',
                'file_name': 'NIST-CSF-2.0-Mapping.csv',
                'file_type': 'csv',
                'entries': [
                    ('GV.OC',  'Organizational Context',                'Org context — mission, stakeholders, risk tolerance.',      'Govern'),
                    ('GV.RM',  'Risk Management Strategy',              'Documented enterprise risk-management strategy.',           'Govern'),
                    ('ID.AM',  'Asset Management',                      'Inventory of physical and software assets.',                'Identify'),
                    ('PR.AC',  'Identity Management & Access Control',  'Least-privilege and strong-authentication enforcement.',    'Protect'),
                    ('PR.DS',  'Data Security',                         'Information protection at rest, in transit, in use.',       'Protect'),
                    ('DE.CM',  'Continuous Monitoring',                 'Network and personnel activity monitoring.',                'Detect'),
                    ('RS.MA',  'Response Management',                   'Incident response coordinated across all stakeholders.',    'Respond'),
                    ('RC.RP',  'Recovery Planning',                     'Recovery plans executed during/after a cyber incident.',    'Recover'),
                ],
            },
        ]

        created_docs = 0
        created_entries = 0
        for spec in library_specs:
            doc, was_created = ControlLibraryDocument.objects.get_or_create(
                name=spec['name'],
                defaults={
                    'file_name': spec['file_name'],
                    'file_type': spec['file_type'],
                    'total_controls': len(spec['entries']),
                    'uploaded_by': admin,
                },
            )
            if was_created:
                created_docs += 1
            for idx, (cid, title, desc, domain) in enumerate(spec['entries']):
                _, entry_created = ControlLibraryEntry.objects.get_or_create(
                    document=doc, control_id=cid,
                    defaults={
                        'title': title,
                        'description': desc,
                        'domain': domain,
                        'row_number': idx + 1,
                    },
                )
                if entry_created:
                    created_entries += 1
            # Keep total_controls in sync with actual entry count
            actual = doc.entries.count()
            if doc.total_controls != actual:
                doc.total_controls = actual
                doc.save(update_fields=['total_controls'])

        self.stdout.write(
            f'  [OK] Control library ({created_docs} docs, {created_entries} entries created)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 13. Audit checklist items + evidence requests per AuditExecution
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_audit_checklist_and_evidence_requests(self, ctx):
        """For each AuditExecution add 6-8 checklist items linked to real
        ComplianceControl rows, plus 3 evidence requests of varying priority.
        Powers the audit-execution detail page sub-tabs."""
        auditor = ctx['auditor']
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        compliance = ctx['compliance']
        admin = ctx['admin'] or ctx['risk_manager']
        dept_isec = ctx['dept_isec']
        dept_it = ctx['dept_it']
        dept_comp = ctx['dept_comp']

        executions = list(AuditExecution.objects.order_by('id'))
        if not executions:
            self.stdout.write('  [SKIP] no AuditExecution rows — nothing to seed')
            return

        # Per-execution checklist templates (control_ref, control_name, domain, status).
        # Six items each — enough to feel "audit checklist" without being noise.
        checklist_templates = [
            # Execution 0 — Annex A.5 Information Security Policies (completed, conforming)
            [
                ('A.5.1',  'Policies for Information Security',          'Organizational', 'compliant'),
                ('A.5.7',  'Threat Intelligence',                        'Organizational', 'compliant'),
                ('A.5.10', 'Acceptable Use of Information',              'Organizational', 'compliant'),
                ('A.5.18', 'Access Rights',                              'Organizational', 'partially_compliant'),
                ('A.5.23', 'Cloud Service Security',                     'Organizational', 'compliant'),
                ('A.5.29', 'Information Security During Disruption',     'Organizational', 'compliant'),
            ],
            # Execution 1 — Annex A.8 Asset Management (completed, partially conforming)
            [
                ('A.8.1',  'User Endpoint Devices',                      'Technological', 'compliant'),
                ('A.8.7',  'Protection Against Malware',                 'Technological', 'compliant'),
                ('A.8.9',  'Configuration Management',                   'Technological', 'partially_compliant'),
                ('A.8.13', 'Information Backup',                         'Technological', 'compliant'),
                ('A.8.16', 'Monitoring Activities',                      'Technological', 'partially_compliant'),
                ('A.8.24', 'Use of Cryptography',                        'Technological', 'partially_compliant'),
            ],
            # Execution 2 — ECC Governance (in_progress, partially conforming, AR)
            [
                ('1-1-1',  'استراتيجية الأمن السيبراني',                  'الحوكمة',        'partially_compliant'),
                ('1-2-1',  'سياسة الأمن السيبراني',                       'الحوكمة',        'compliant'),
                ('1-3-1',  'أدوار ومسؤوليات الأمن السيبراني',             'الحوكمة',        'compliant'),
                ('1-4-1',  'إدارة مخاطر الأمن السيبراني',                 'الحوكمة',        'partially_compliant'),
                ('1-5-1',  'الأمن السيبراني في إدارة المشاريع',           'الحوكمة',        'not_assessed'),
                ('1-6-1',  'الامتثال بمعايير الأمن السيبراني',            'الحوكمة',        'partially_compliant'),
            ],
            # Execution 3 — ECC Protection / Identity & Access (in_progress, non-conforming, AR)
            [
                ('2-2-1',  'إدارة هويات وصلاحيات الوصول',                 'الحماية',        'partially_compliant'),
                ('2-2-2',  'المصادقة متعددة العوامل (MFA)',               'الحماية',        'non_compliant'),
                ('2-2-3',  'إدارة الحسابات المميَّزة',                    'الحماية',        'non_compliant'),
                ('2-3-1',  'حماية البيانات أثناء النقل',                  'الحماية',        'partially_compliant'),
                ('2-3-2',  'حماية البيانات في حالة السكون',               'الحماية',        'partially_compliant'),
                ('2-6-1',  'إدارة الترقيعات الأمنية',                     'الحماية',        'non_compliant'),
            ],
        ]

        # Per-execution evidence-request templates (title, description, priority, status, requested_from, department)
        evidence_request_templates = [
            [
                ('Latest Information Security Policy PDF',
                 'Please provide the current PDF of the approved information security policy.',
                 'high', 'submitted', risk_owner, dept_isec),
                ('Annual policy review minutes',
                 'Minutes of the most recent annual policy review meeting.',
                 'medium', 'accepted', risk_owner, dept_isec),
                ('Awareness training completion log',
                 'Roster of employees who completed the FY-2025 awareness module.',
                 'medium', 'pending', compliance or risk_owner, dept_isec),
            ],
            [
                ('Asset inventory export (CMDB)',
                 'CSV export of the asset inventory with classification labels.',
                 'high', 'accepted', risk_analyst, dept_it),
                ('Backup restore test results',
                 'Most recent backup restore test report with timestamps.',
                 'high', 'submitted', risk_analyst, dept_it),
                ('Configuration management baseline',
                 'Configuration baselines for production servers.',
                 'medium', 'pending', risk_analyst, dept_it),
            ],
            [
                ('استراتيجية الأمن السيبراني المعتمدة',
                 'النسخة المعتمدة من استراتيجية الأمن السيبراني للسنتين الحاليتين.',
                 'high', 'submitted', risk_owner, dept_isec),
                ('سجل اجتماعات لجنة الأمن السيبراني',
                 'سجل اجتماعات اللجنة خلال الـ 12 شهراً الماضية.',
                 'medium', 'pending', risk_owner, dept_isec),
                ('سياسة إدارة المخاطر السيبرانية',
                 'سياسة إدارة المخاطر السيبرانية مع تاريخ آخر مراجعة.',
                 'medium', 'pending', risk_owner, dept_isec),
            ],
            [
                ('تقرير تغطية MFA على الأنظمة الحساسة',
                 'تقرير يوضّح نسبة تغطية MFA على كل نظام حساس.',
                 'high', 'pending', risk_owner, dept_it),
                ('سياسة الحسابات المميَّزة',
                 'سياسة وإجراءات إدارة الحسابات المميَّزة.',
                 'high', 'rejected', risk_owner, dept_it),
                ('سجل ترقيعات أمنية لآخر 90 يوماً',
                 'تقرير الترقيعات الأمنية المُطبَّقة في آخر 90 يوماً مع SLA لكل ترقيع.',
                 'medium', 'submitted', risk_analyst, dept_it),
            ],
        ]

        # Resolve a real ComplianceControl for each checklist item where possible
        def find_control(framework_type, ref):
            return (
                ComplianceControl.objects.filter(
                    framework__framework_type=framework_type, code__iexact=ref
                ).first()
                or ComplianceControl.objects.filter(
                    framework__framework_type=framework_type, code__icontains=ref
                ).first()
            )

        # Map each execution index to a framework_type for control linking
        exec_framework = {0: 'ISO_27001', 1: 'ISO_27001', 2: 'NCA_ECC', 3: 'NCA_ECC'}

        created_items = 0
        created_requests = 0
        for ex_idx, execution in enumerate(executions[:4]):
            items = checklist_templates[ex_idx] if ex_idx < len(checklist_templates) else []
            requests = evidence_request_templates[ex_idx] if ex_idx < len(evidence_request_templates) else []
            fw_type = exec_framework.get(ex_idx, 'ISO_27001')

            for order, (ref, name, domain, status) in enumerate(items, start=1):
                if AuditChecklistItem.objects.filter(execution=execution, control_ref=ref).exists():
                    continue
                AuditChecklistItem.objects.create(
                    execution=execution,
                    control_cc=find_control(fw_type, ref),
                    control_ref=ref,
                    control_name=name,
                    domain=domain,
                    status=status,
                    notes='Reviewed during the audit walkthrough.' if status != 'not_assessed' else '',
                    assessed_by=auditor if status != 'not_assessed' else None,
                    assessed_at=timezone.now() if status != 'not_assessed' else None,
                    order=order,
                )
                created_items += 1

            # Link the first evidence request of each execution to the first checklist item
            first_item = AuditChecklistItem.objects.filter(execution=execution).order_by('order').first()
            for req_idx, (title, desc, priority, status, requested_from, dept) in enumerate(requests):
                if EvidenceRequest.objects.filter(execution=execution, title=title).exists():
                    continue
                today = ctx['today']
                EvidenceRequest.objects.create(
                    execution=execution,
                    checklist_item=first_item if req_idx == 0 else None,
                    title=title,
                    description=desc,
                    requested_from=requested_from,
                    requested_by=auditor,
                    department=dept,
                    priority=priority,
                    status=status,
                    due_date=today + timedelta(days=14 if priority == 'high' else 30),
                    response_notes='Submitted for review.' if status in ('submitted', 'accepted') else '',
                )
                created_requests += 1

        self.stdout.write(
            f'  [OK] Audit checklist items ({created_items} created) — '
            f'Evidence requests ({created_requests} created)'
        )

    # ───────────────────────────────────────────────────────────────────────────
    # 14. Policy approvals — multi-level chain for each published policy
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_policy_approvals(self, ctx):
        """Every published policy gets a 2-step approval chain (department
        manager → CISO), both approved. Powers the policy detail page's
        'Approval History' tab."""
        risk_manager = ctx['risk_manager']  # CISO / GRC manager
        governance = ctx['governance']
        compliance = ctx['compliance']
        risk_owner = ctx['risk_owner']

        policies = list(PolicyDocument.objects.filter(status='published').order_by('id'))
        if not policies:
            self.stdout.write('  [SKIP] no published policies to approve')
            return

        # Each policy needs a level-1 approver (department manager) — rotate
        # through the governance/compliance/owner roles so the chain doesn't
        # look identical on every policy.
        level1_pool = [governance, compliance, risk_owner]
        level1_pool = [u for u in level1_pool if u is not None] or [risk_manager]

        created = 0
        now = timezone.now()
        for idx, policy in enumerate(policies):
            level1_approver = level1_pool[idx % len(level1_pool)]
            level2_approver = risk_manager  # CISO signs every policy
            chain = [
                (1, level1_approver, 'Department-level review — approved.',
                 now - timedelta(days=45 + idx * 3)),
                (2, level2_approver, 'CISO approval — policy aligned with cybersecurity strategy.',
                 now - timedelta(days=30 + idx * 3)),
            ]
            for level, approver, comments, decided in chain:
                if PolicyApproval.objects.filter(
                    policy=policy, approver=approver, level=level
                ).exists():
                    continue
                PolicyApproval.objects.create(
                    policy=policy,
                    approver=approver,
                    level=level,
                    status='approved',
                    comments=comments,
                    decided_at=decided,
                )
                created += 1

        total = PolicyApproval.objects.count()
        self.stdout.write(f'  [OK] Policy approvals ({created} created, {total} total)')

    # ───────────────────────────────────────────────────────────────────────────
    # 15. Notifications — across users, mixing categories
    # ───────────────────────────────────────────────────────────────────────────
    def _seed_notifications(self, ctx):
        """Seed a representative spread of notifications across the primary
        named users. Mix of types (risk / treatment / policy / audit / kri /
        compliance / exception) with realistic links to in-app pages so the
        notification panel feels alive."""
        risk_manager = ctx['risk_manager']
        risk_owner = ctx['risk_owner']
        risk_analyst = ctx['risk_analyst']
        auditor = ctx['auditor']

        # Sample foreign keys for the typed notifications
        critical_risk = (
            RiskRegister.objects.filter(implementation_status='In Progress').order_by('-inherent_score').first()
            or RiskRegister.objects.first()
        )

        # Each notification is keyed by (recipient, title) — natural enough
        # for a demo. spec rows: (recipient, type, priority, title, message, link, risk?)
        spec = [
            (risk_manager, 'risk', 'high',
             'مخاطر حرجة بانتظار اعتماد خطة المعالجة',
             'مخاطر CRMS-2026-024 ذات درجة inherent مرتفعة وتنتظر اعتماد خطة المعالجة من قِبلك.',
             '/risks/register', critical_risk),
            (risk_manager, 'audit', 'high',
             'ملاحظة تدقيق حرجة تنتظر مراجعتك',
             'ملاحظة "MFA not enforced on remote admin access" مفتوحة منذ 21 يوم وتنتظر القرار.',
             '/audit-findings', None),
            (risk_manager, 'compliance', 'medium',
             'تقرير الامتثال الربعي جاهز للاعتماد',
             'تقرير الامتثال للربع الأول 2026 جاهز للمراجعة قبل العرض على لجنة الأمن السيبراني.',
             '/executive-report', None),
            (risk_manager, 'kri', 'high',
             'KRI متجاوز للحد الأحمر',
             'مؤشر "متوسط زمن تثبيت الترقيعات الحرجة" تجاوز العتبة الحمراء (>21 يوم) في يناير 2026.',
             '/kri-monitoring', None),

            (risk_owner, 'treatment', 'high',
             'خطة معالجة متأخرة عن الموعد',
             'خطة "Run IAM access review across all cloud roles" تأخّرت عن الموعد المحدّد (31-03-2026).',
             '/treatment-plans', None),
            (risk_owner, 'policy', 'medium',
             'سياسة جديدة تحتاج إقرارك',
             'سياسة "Data Protection Policy" منشورة وتنتظر إقرارك خلال 14 يوم.',
             '/my-acknowledgments', None),
            (risk_owner, 'risk', 'medium',
             'مخاطر مُسنَدة إليك',
             'تم تعيينك مالكاً لمخاطر "Sensitive Data in Non-Production Environments" — راجع الخطة.',
             '/risks/register', None),
            (risk_owner, 'audit', 'medium',
             'طلب دليل من قسمك',
             'المدقّق طلب "تقرير تغطية MFA على الأنظمة الحساسة" — مطلوب التقديم خلال 14 يوم.',
             '/audit-plans', None),

            (risk_analyst, 'risk', 'high',
             'استثناء مخاطر بانتظار مراجعة تحليلية',
             'استثناء "Defer encryption upgrade for archive tier" يحتاج مراجعتك قبل تصعيده للمدير.',
             '/risks/exceptions', None),
            (risk_analyst, 'kri', 'medium',
             'قياس KRI جديد متاح',
             'قياس مايو 2026 لمؤشر "عدد محاولات التصيد الناجحة شهرياً" تم تسجيله — راجع الاتجاه.',
             '/kri-monitoring', None),
            (risk_analyst, 'treatment', 'medium',
             'خطة معالجة مسندة إليك',
             'تم تعيينك مسؤولاً عن "Annual WAF rule audit with vendor advisory list" بموعد 31-03-2026.',
             '/treatment-plans', None),

            (auditor, 'audit', 'high',
             'تنفيذ تدقيق جديد قيد البدء',
             'بدء تنفيذ "محور الحماية — إدارة الهوية والوصول" — راجع قائمة الفحص قبل الجلسة.',
             '/audit-plans', None),
            (auditor, 'audit', 'medium',
             'استلام دليل تدقيق',
             'تم استلام "Backup restore test results" — جاهز للمراجعة.',
             '/audit-plans', None),

            (risk_owner, 'compliance', 'low',
             'تحديث على ضوابط ISO 27001',
             'حالة الامتثال لـ 12 ضابط من ISO 27001:2022 تم تحديثها هذا الأسبوع.',
             '/compliance/frameworks', None),
            (risk_manager, 'system', 'low',
             'لقطة مخاطر شهرية جديدة',
             'لقطة مايو 2026 تم إنشاؤها — متاحة في تحليل الاتجاه.',
             '/trend-analytics', None),
        ]

        created = 0
        for recipient, ntype, priority, title, message, link, risk_obj in spec:
            if not recipient:
                continue
            if Notification.objects.filter(recipient=recipient, title=title).exists():
                continue
            Notification.objects.create(
                recipient=recipient,
                title=title,
                message=message,
                is_read=False,
                risk=risk_obj,
                notification_type=ntype,
                priority=priority,
                link=link,
            )
            created += 1

        total = Notification.objects.count()
        self.stdout.write(f'  [OK] Notifications ({created} created, {total} total)')
