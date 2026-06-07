"""
Migration 0016 — Add 'expired' choice to RiskException.status
No schema change required (CharField choices are application-level validation only).
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0015_riskexception'),
    ]

    operations = [
        migrations.AlterField(
            model_name='riskexception',
            name='status',
            field=models.CharField(
                choices=[
                    ('pending_analyst', 'Pending Analyst Review'),
                    ('pending_manager', 'Pending GRC Manager Decision'),
                    ('approved',        'Approved by GRC Manager'),
                    ('rejected',        'Rejected by GRC Manager'),
                    ('resolved',        'Resolved by Analyst'),
                    ('expired',         'Expired \u2014 Exception Period Lapsed'),
                ],
                default='pending_analyst',
                max_length=30,
                verbose_name='Status',
            ),
        ),
    ]
