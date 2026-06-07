"""
Migration: Add governance fields to RiskSnapshot.

New fields:
  - version_label  → human-readable label (e.g. 'الربع الأول 2026')
  - purpose        → governance purpose (quarterly_review, annual_review, …)
  - created_by     → FK → CRMSUser (SET_NULL, nullable) — who triggered the snapshot
"""

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0007_riskregister_library_source_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='risksnapshot',
            name='version_label',
            field=models.CharField(
                blank=True,
                default='',
                help_text="Human-readable label, e.g. 'الربع الأول 2026'",
                max_length=100,
                verbose_name='Version Label',
            ),
        ),
        migrations.AddField(
            model_name='risksnapshot',
            name='purpose',
            field=models.CharField(
                blank=True,
                default='ad_hoc',
                max_length=50,
                choices=[
                    ('quarterly_review', 'Quarterly Review'),
                    ('annual_review',    'Annual Review'),
                    ('external_audit',   'External Audit'),
                    ('internal_audit',   'Internal Audit'),
                    ('ad_hoc',           'Ad-hoc'),
                ],
                verbose_name='Purpose',
            ),
        ),
        migrations.AddField(
            model_name='risksnapshot',
            name='created_by',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='snapshots_taken',
                to=settings.AUTH_USER_MODEL,
                verbose_name='Created By',
            ),
        ),
    ]
