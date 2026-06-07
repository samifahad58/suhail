"""
Migration: Add library_source FK + independent text copies to RiskRegister.

New fields on risk_register table:
  - library_source   → FK → risk_library (SET_NULL, nullable)
  - risk_taxonomy    → varchar(255), nullable
  - vulnerability    → longtext, nullable
  - risk_scenario    → longtext, nullable

Values in the three text fields are copied from the chosen library entry at
selection time and are preserved independently — they remain intact even if
the library entry is later deleted.
"""

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0006_update_risklibrary_schema'),
    ]

    operations = [
        # ── New FK ───────────────────────────────────────────────────────────
        migrations.AddField(
            model_name='riskregister',
            name='library_source',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='sourced_risks',
                to='risks.risklibrary',
                verbose_name='Library Source',
            ),
        ),

        # ── Independent text copies ──────────────────────────────────────────
        migrations.AddField(
            model_name='riskregister',
            name='risk_taxonomy',
            field=models.CharField(
                blank=True, max_length=255, null=True,
                verbose_name='Risk Taxonomy',
            ),
        ),
        migrations.AddField(
            model_name='riskregister',
            name='vulnerability',
            field=models.TextField(
                blank=True, null=True,
                verbose_name='Vulnerability (from Library)',
            ),
        ),
        migrations.AddField(
            model_name='riskregister',
            name='risk_scenario',
            field=models.TextField(
                blank=True, null=True,
                verbose_name='Risk Scenario (from Library)',
            ),
        ),
    ]
