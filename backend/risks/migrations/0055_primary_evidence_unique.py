"""
Partial unique constraint: at most ONE primary evidence per control.
Adds a UniqueConstraint(fields=['control'], condition=Q(is_primary=True))
on ControlEvidence.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0054_evidence_repo_phase1'),
    ]

    operations = [
        migrations.AddConstraint(
            model_name='controlevidence',
            constraint=models.UniqueConstraint(
                fields=['control'],
                condition=models.Q(is_primary=True),
                name='uniq_primary_evidence_per_control',
            ),
        ),
    ]
