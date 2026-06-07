# Phase 4A — schema prep for ECC migration.
# Adds the parallel CC-side FK on AuditChecklistItem (mirrors the
# AuditFinding.control_ref_cc pattern from Phase 3.5A) and updates the
# legacy `control` FK's help_text to signal it's transitional.

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0059_add_security_control_deprecation_flags'),
    ]

    operations = [
        migrations.AddField(
            model_name='auditchecklistitem',
            name='control_cc',
            field=models.ForeignKey(blank=True, help_text='Phase-4: FK for ComplianceControl-backed frameworks (ECC+). TODO(Phase-5): Consolidate with control after legacy SC cleanup.', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='audit_checklist_items_cc', to='risks.compliancecontrol', verbose_name='الضابط (ComplianceControl)'),
        ),
        migrations.AlterField(
            model_name='auditchecklistitem',
            name='control',
            field=models.ForeignKey(blank=True, help_text='[Phase-4+] Use control_cc for new items on ComplianceControl-backed frameworks. TODO(Phase-5): Drop after legacy SecurityControl removal.', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='audit_checklist_items', to='risks.securitycontrol', verbose_name='الضابط'),
        ),
    ]
