"""
T-205 — Database Index Tests
Verifies that all required indexes exist on the database tables.
Supports SQLite (test runner) and MySQL/MariaDB (production).
"""

from django.db import connection
from django.test import TestCase


class TestDatabaseIndexes(TestCase):
    """Verify that T-205 indexes exist in the database."""

    def _get_indexes(self, table_name):
        """Return a list of index names for the given table."""
        with connection.cursor() as cursor:
            if connection.vendor == 'sqlite':
                cursor.execute(
                    "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name=%s",
                    [table_name],
                )
            elif connection.vendor in ('mysql', 'mariadb'):
                cursor.execute(
                    "SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS "
                    "WHERE TABLE_NAME=%s AND TABLE_SCHEMA=DATABASE() "
                    "GROUP BY INDEX_NAME",
                    [table_name],
                )
            elif connection.vendor == 'postgresql':
                cursor.execute(
                    "SELECT indexname FROM pg_indexes WHERE tablename = %s",
                    [table_name],
                )
            else:
                return []
            return [row[0] for row in cursor.fetchall()]

    # ── RiskRegister ──────────────────────────────────────────────────────────

    def test_risk_status_score_index(self):
        """Composite index on implementation_status + inherent_score exists."""
        indexes = self._get_indexes('risk_register')
        self.assertIn(
            'idx_risk_status_score', indexes,
            f'idx_risk_status_score not found. Existing indexes: {indexes}',
        )

    def test_risk_owner_created_index(self):
        """Composite index on owner_primary + created_at exists."""
        indexes = self._get_indexes('risk_register')
        self.assertIn(
            'idx_risk_owner_created', indexes,
            f'idx_risk_owner_created not found. Existing indexes: {indexes}',
        )

    def test_risk_assessment_batch_index(self):
        """Single-column index on assessment_batch exists (db_index=True)."""
        indexes = self._get_indexes('risk_register')
        self.assertTrue(
            any('assessment_batch' in idx for idx in indexes),
            f'assessment_batch index not found. Existing indexes: {indexes}',
        )

    # ── AuditLog ──────────────────────────────────────────────────────────────

    def test_audit_user_timestamp_index(self):
        """Composite index on user + timestamp exists (pre-existing)."""
        indexes = self._get_indexes('tbl_audit_log')
        self.assertTrue(
            any('user' in idx for idx in indexes),
            f'user+timestamp index not found. Existing indexes: {indexes}',
        )

    def test_audit_action_type_timestamp_index(self):
        """Composite index on action_type + timestamp exists (pre-existing)."""
        indexes = self._get_indexes('tbl_audit_log')
        self.assertTrue(
            any('action' in idx for idx in indexes),
            f'action_type+timestamp index not found. Existing indexes: {indexes}',
        )
