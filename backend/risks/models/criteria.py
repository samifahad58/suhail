from django.db import models


class LikelihoodCriteria(models.Model):
    """Likelihood criteria for risk assessment"""
    value = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=50)
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'likelihood_criteria'
        verbose_name = "Likelihood Criteria"
        verbose_name_plural = "Likelihood Criteria"
        ordering = ['value']

    def __str__(self):
        return f"{self.value} - {self.name}"


class ImpactCriteria(models.Model):
    """Impact criteria for risk assessment"""
    value = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=50)
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'impact_criteria'
        verbose_name = "Impact Criteria"
        verbose_name_plural = "Impact Criteria"
        ordering = ['value']

    def __str__(self):
        return f"{self.value} - {self.name}"


class RiskMatrix(models.Model):
    """Risk matrix for calculating risk levels"""
    RISK_LEVEL_CHOICES = [
        ('Low', 'Low'),
        ('Medium', 'Medium'),
        ('High', 'High'),
        ('Critical', 'Critical'),
        ('Catastrophic', 'Catastrophic'),
    ]

    likelihood = models.ForeignKey(LikelihoodCriteria, on_delete=models.CASCADE, db_column='likelihood')
    impact = models.ForeignKey(ImpactCriteria, on_delete=models.CASCADE, db_column='impact')
    risk_level = models.CharField(max_length=20, choices=RISK_LEVEL_CHOICES)
    color_code = models.CharField(max_length=10, blank=True, null=True)
    action_required = models.CharField(max_length=255, blank=True, null=True)

    @property
    def score(self):
        """Calculate risk score"""
        return self.likelihood.value * self.impact.value

    class Meta:
        db_table = 'risk_matrix'
        verbose_name = "Risk Matrix"
        verbose_name_plural = "Risk Matrix"
        unique_together = ['likelihood', 'impact']
        ordering = ['likelihood', 'impact']

    def __str__(self):
        return f"Risk Matrix: {self.score} ({self.risk_level})"
