"""
Evidence Repository Phase 1.

Steps:
  1. Rename the legacy ControlEvidence model to SecurityControlEvidence.
     (Table is left at 'control_evidences' — no data move.)
  2. Create the new Evidence model — the central evidence repository.
  3. Create the new ControlEvidence model — through-table linking
     ComplianceControl ↔ Evidence with linked_at / linked_by /
     is_primary / notes.
  4. Add the M2M `evidences` accessor on ComplianceControl through the
     new ControlEvidence model.

Safe to run: legacy ControlEvidence had no rows in any of our
environments (verified before authoring). If a future env has rows,
they survive the rename in step 1 untouched.
"""

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0053_add_osmacc_choice'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # 1. Rename legacy model — preserves table 'control_evidences'
        migrations.RenameModel(
            old_name='ControlEvidence',
            new_name='SecurityControlEvidence',
        ),
        migrations.AlterModelOptions(
            name='securitycontrolevidence',
            options={
                'ordering': ['-upload_date'],
                'verbose_name': 'Security Control Evidence',
                'verbose_name_plural': 'Security Control Evidences',
            },
        ),

        # 2. Create Evidence repository
        migrations.CreateModel(
            name='Evidence',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('file', models.FileField(upload_to='evidence/%Y/%m/', verbose_name='Evidence File')),
                ('file_name', models.CharField(blank=True, max_length=255, verbose_name='File Name')),
                ('description', models.TextField(blank=True, default='', verbose_name='Description')),
                ('uploaded_at', models.DateTimeField(auto_now_add=True, verbose_name='Uploaded At')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='Updated At')),
                ('valid_until', models.DateField(blank=True, help_text='Optional expiry date. Used by freshness_status.', null=True, verbose_name='Valid Until')),
                ('last_reviewed_at', models.DateTimeField(blank=True, null=True, verbose_name='Last Reviewed At')),
                ('is_deleted', models.BooleanField(default=False, verbose_name='Soft-Deleted')),
                ('deleted_at', models.DateTimeField(blank=True, null=True)),
                ('last_reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_evidence', to=settings.AUTH_USER_MODEL, verbose_name='Last Reviewed By')),
                ('uploaded_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='uploaded_evidence', to=settings.AUTH_USER_MODEL, verbose_name='Uploaded By')),
            ],
            options={
                'verbose_name': 'Evidence',
                'verbose_name_plural': 'Evidence',
                'db_table': 'evidence_repository',
                'ordering': ['-uploaded_at'],
            },
        ),

        # 3. Create new ControlEvidence (through-model)
        migrations.CreateModel(
            name='ControlEvidence',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('linked_at', models.DateTimeField(auto_now_add=True, verbose_name='Linked At')),
                ('is_primary', models.BooleanField(default=False, help_text='Marks this evidence as the primary proof for the control.', verbose_name='Primary Evidence')),
                ('notes', models.TextField(blank=True, default='', verbose_name='Link Notes')),
                ('control', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='evidence_links', to='risks.compliancecontrol', verbose_name='Compliance Control')),
                ('evidence', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='control_links', to='risks.evidence', verbose_name='Evidence')),
                ('linked_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='linked_control_evidence', to=settings.AUTH_USER_MODEL, verbose_name='Linked By')),
            ],
            options={
                'verbose_name': 'Control Evidence Link',
                'verbose_name_plural': 'Control Evidence Links',
                'db_table': 'control_evidence_links',
                'ordering': ['-linked_at'],
                'unique_together': {('control', 'evidence')},
            },
        ),
        migrations.AddIndex(
            model_name='controlevidence',
            index=models.Index(fields=['control', 'is_primary'], name='ctrl_ev_ctrl_prim_idx'),
        ),

        # 4. Wire the M2M accessor on ComplianceControl
        migrations.AddField(
            model_name='compliancecontrol',
            name='evidences',
            field=models.ManyToManyField(blank=True, related_name='controls', through='risks.ControlEvidence', to='risks.evidence', verbose_name='Linked Evidence'),
        ),
    ]
