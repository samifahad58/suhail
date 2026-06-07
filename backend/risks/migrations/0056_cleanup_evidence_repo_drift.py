# Maintenance migration: resolves drift between model state and migration
# history from Phase-1 (0054). Not related to Phase 3.5 (ISO migration).
# - Renames auto-generated index on ControlEvidence
# - Aligns Evidence + ControlEvidence id fields to BigAutoField (project default)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0055_primary_evidence_unique'),
    ]

    operations = [
        migrations.RenameIndex(
            model_name='controlevidence',
            new_name='control_evi_control_09632c_idx',
            old_name='ctrl_ev_ctrl_prim_idx',
        ),
        migrations.AlterField(
            model_name='controlevidence',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='evidence',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
    ]
