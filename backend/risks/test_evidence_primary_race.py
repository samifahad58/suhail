"""
Concurrency test for ControlEvidence.save() — verifies that the
transaction.atomic + select_for_update guard inside save() prevents
two primary evidence rows from coexisting for the same control under
contention.

Run:
    pytest risks/test_evidence_primary_race.py -v
Run 10×:
    for /L %i in (1,1,10) do pytest risks/test_evidence_primary_race.py -v
"""
import threading
import unittest

import pytest
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.db import close_old_connections, connection
from django.test import TransactionTestCase

from risks.models import (
    ComplianceControl, ComplianceDomain, ComplianceSubdomain,
    ComplianceFramework, ControlEvidence, Evidence, Legislator,
)


User = get_user_model()


@unittest.skipIf(
    connection.vendor == 'sqlite',
    "Requires row-level locking (Postgres/MySQL); SQLite uses file-level "
    "locking and cannot do concurrent writes — `database table is locked` "
    "is unavoidable. CI and production run on a row-locking DB.",
)
class PrimaryEvidenceRaceTest(TransactionTestCase):
    """
    TransactionTestCase (not TestCase) — needed so each thread sees the
    others' commits via separate DB connections. The default TestCase
    wraps everything in a single transaction.
    """

    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='race_admin', email='race@test.local', password='x',
        )
        leg = Legislator.objects.create(name='RACE', full_name='Race Test', country='SA')
        fw = ComplianceFramework.objects.create(
            name='RaceFW', framework_type='NCA_DCC', version='1', legislator=leg,
        )
        domain = ComplianceDomain.objects.create(
            framework=fw, code='1', name_en='Test', name_ar='اختبار', order=1,
        )
        sub = ComplianceSubdomain.objects.create(
            domain=domain, code='1-1', name_en='S', name_ar='س', order=1,
        )
        self.control = ComplianceControl.objects.create(
            framework=fw, subdomain=sub, code='1-1-1',
            name_en='ctrl', name_ar='ضابط',
        )
        # 10 candidate evidence rows
        self.evidences = []
        for i in range(10):
            ev = Evidence(file_name=f'e{i}.pdf', uploaded_by=self.admin)
            ev.file.save(f'e{i}.pdf', ContentFile(b'x'), save=False)
            ev.save()
            self.evidences.append(ev)
            ControlEvidence.objects.create(
                control=self.control, evidence=ev, linked_by=self.admin,
                is_primary=False,
            )

    def test_only_one_primary_after_concurrent_writes(self):
        """10 threads all set is_primary=True on different links — exactly one wins."""
        # Pre-fetch ControlEvidence rows (one per evidence)
        links = list(ControlEvidence.objects.filter(control=self.control).order_by('pk'))
        self.assertEqual(len(links), 10)

        errors = []

        def worker(link_pk):
            try:
                # Re-fetch in this thread's connection
                link = ControlEvidence.objects.get(pk=link_pk)
                link.is_primary = True
                link.save()
            except Exception as exc:                # noqa: BLE001 — report from threads
                errors.append(exc)
            finally:
                close_old_connections()

        threads = [threading.Thread(target=worker, args=(l.pk,)) for l in links]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        self.assertEqual(errors, [], msg=f"Thread errors: {errors}")

        primary_count = ControlEvidence.objects.filter(
            control=self.control, is_primary=True,
        ).count()
        self.assertEqual(
            primary_count, 1,
            msg=f"Expected exactly 1 primary, got {primary_count}",
        )
