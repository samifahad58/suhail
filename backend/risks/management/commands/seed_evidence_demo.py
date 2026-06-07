"""
Management command: seed_evidence_demo

Creates 5 demo Evidence rows spanning every freshness state and links
them to 10 ComplianceControl rows pulled from a mix of frameworks.

Run:
    python manage.py seed_evidence_demo

Idempotent — keyed off file_name. Re-running updates the dates / re-links
to the same controls without creating duplicates.
"""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from risks.models import (
    ComplianceControl, ComplianceFramework,
    Evidence, ControlEvidence,
)


User = get_user_model()


# Each tuple: (file_name, description, valid_until_offset_days|None, last_reviewed_at_offset_days|None)
# Offsets are days from "today" — negative = past, positive = future, None = field stays null.
EVIDENCE_FIXTURES = [
    ('policy-acceptable-use.pdf',
     'Acceptable Use Policy — signed v3.2',
     +180, -10),                                  # fresh: well within validity, recent review
    ('iso27001-soa-2026.xlsx',
     'Statement of Applicability — ISO 27001',
     +15, -45),                                   # expiring_soon: 15 days left
    ('pentest-report-q4-2025.pdf',
     'Q4-2025 Penetration Test Report',
     -30, -120),                                  # expired: validity 30 days ago
    ('user-access-review.pdf',
     'Quarterly user access review evidence',
     None, -120),                                 # needs_review: last reviewed 120 days ago
    ('network-diagram.png',
     'Network topology diagram (no dates set — defaults to needs_review)',
     None, None),                                 # no dates -> needs_review
]


# Pull 10 distinct controls — first two from each of 5 frameworks if available.
TARGET_FRAMEWORK_TYPES = ['NCA_DCC', 'NCA_OTCC', 'NCA_CCC', 'SAMA_CSF', 'NIST_800_53']


class Command(BaseCommand):
    help = "Seed 5 demo Evidence rows (mixed freshness) and link to 10 ComplianceControl rows."

    @transaction.atomic
    def handle(self, *args, **options):
        admin = User.objects.filter(username='admin').first() or User.objects.filter(is_superuser=True).first()
        if not admin:
            self.stdout.write(self.style.ERROR("No admin user found — run ensure_admin first."))
            return

        now = timezone.now()
        today = now.date()

        # 1) Upsert 5 evidence rows
        created_evidence = []
        for file_name, description, valid_offset, reviewed_offset in EVIDENCE_FIXTURES:
            valid_until = (today + timedelta(days=valid_offset)) if valid_offset is not None else None
            last_reviewed_at = (now + timedelta(days=reviewed_offset)) if reviewed_offset is not None else None
            last_reviewed_by = admin if reviewed_offset is not None else None

            ev, was_created = Evidence.all_objects.get_or_create(
                file_name=file_name,
                defaults={
                    'description': description,
                    'uploaded_by': admin,
                    'valid_until': valid_until,
                    'last_reviewed_at': last_reviewed_at,
                    'last_reviewed_by': last_reviewed_by,
                },
            )
            # Always update the freshness-driving fields (idempotent re-run)
            ev.description = description
            ev.valid_until = valid_until
            ev.last_reviewed_at = last_reviewed_at
            ev.last_reviewed_by = last_reviewed_by
            ev.is_deleted = False
            ev.deleted_at = None
            # Attach a placeholder file blob if missing — never overwrite a real one.
            if not ev.file:
                ev.file.save(file_name, ContentFile(f"Demo placeholder for {file_name}".encode()), save=False)
            ev.save()
            created_evidence.append(ev)
            tag = 'created' if was_created else 'updated'
            self.stdout.write(f"  evidence #{ev.id:>3} [{tag}] {file_name:<32} -> {ev.freshness_status}")

        # 2) Pick 10 controls — 2 per framework where possible
        controls = []
        for fw_type in TARGET_FRAMEWORK_TYPES:
            fw = ComplianceFramework.objects.filter(framework_type=fw_type, is_active=True).first()
            if not fw:
                continue
            controls.extend(list(ComplianceControl.objects.filter(framework=fw).order_by('code')[:2]))

        # Fall back: if we couldn't get 10, top up from any active framework
        if len(controls) < 10:
            remaining = 10 - len(controls)
            taken_ids = {c.id for c in controls}
            extra = ComplianceControl.objects.exclude(id__in=taken_ids).order_by('?')[:remaining]
            controls.extend(list(extra))

        controls = controls[:10]
        self.stdout.write(f"\nSelected {len(controls)} controls for linking.")

        # 3) Link 5 evidence × 10 controls — round-robin so every evidence is used.
        link_count = 0
        for idx, ctrl in enumerate(controls):
            ev = created_evidence[idx % len(created_evidence)]
            _, link_created = ControlEvidence.objects.get_or_create(
                control=ctrl,
                evidence=ev,
                defaults={
                    'linked_by': admin,
                    'is_primary': idx == 0,    # first control gets a primary link
                    'notes': f'Auto-seeded link for demo: control {ctrl.code}.',
                },
            )
            if link_created:
                link_count += 1
                self.stdout.write(f"  link: ev#{ev.id} -> {ctrl.framework.framework_type} {ctrl.code}")

        self.stdout.write(self.style.SUCCESS(
            f"\nDone. {len(created_evidence)} evidence rows, {link_count} new link(s) created."
        ))
