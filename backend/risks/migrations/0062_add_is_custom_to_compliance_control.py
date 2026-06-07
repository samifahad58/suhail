# Phase 4A — schema prep for ECC migration.
# Adds an `is_custom` flag on ComplianceControl. The Phase 4 audit
# (docs/phase-4-ecc-audit.md §1.3) surfaced 7 NCA-ECC rows in the legacy
# SecurityControl table that are not in the official ECC-2:2024 spec.
# When/if those migrate into ComplianceControl, they'll carry is_custom=True
# so they remain distinguishable from authoritative spec rows.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0061_add_bilingual_content_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='compliancecontrol',
            name='is_custom',
            field=models.BooleanField(default=False, help_text='True for organization-specific controls not in the official framework spec. Used to distinguish authoritative-spec rows from local additions during framework migrations.', verbose_name='Custom control'),
        ),
    ]
