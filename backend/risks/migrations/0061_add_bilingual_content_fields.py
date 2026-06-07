# Phase 4A — schema prep for ECC migration.
# Adds bilingual guidance text fields to ComplianceControl. `description_*`
# already exist (since the model's introduction); this migration adds the
# verbatim regulatory guidance pair that holds the long-form ECC text.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0060_add_audit_checklist_item_cc_fk'),
    ]

    operations = [
        migrations.AddField(
            model_name='compliancecontrol',
            name='guidance_ar',
            field=models.TextField(blank=True, default='', help_text='Verbatim regulatory guidance / explanatory text in Arabic.', verbose_name='Guidance (AR)'),
        ),
        migrations.AddField(
            model_name='compliancecontrol',
            name='guidance_en',
            field=models.TextField(blank=True, default='', help_text='Verbatim regulatory guidance / explanatory text in English.', verbose_name='Guidance (EN)'),
        ),
    ]
