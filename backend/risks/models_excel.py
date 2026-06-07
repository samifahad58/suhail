"""
Excel-Aligned Risk Register Model
Following exact field order from Excel sheet specification
"""

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
from .risk_engine import calculate_risk, calculate_residual_score, band_for_score


class RiskRegisterExcel(models.Model):
    """
    Excel-aligned Risk Register following exact field order:
    1. Risk Identification
    2. Inherent Risk Analysis  
    3. Current Control
    4. Residual Risk Analysis
    5. Risk Assessor
    6. Risk Owner
    7. Treatment Plan
    8. Metadata
    """
    
    # ==========================================
    # 1. Risk Identification
    # ==========================================
    assets = models.ManyToManyField(
        'Asset', 
        related_name='excel_risks', 
        blank=True,
        verbose_name="Assets"
    )
    associated_threats = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Associated Threats"
    )
    associated_vulnerability = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Associated Vulnerability"
    )
    risk_title = models.CharField(
        max_length=255, 
        verbose_name="Risk Title"
    )
    risk_area = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        verbose_name="Risk Area"
    )
    tactical_risk = models.CharField(
        max_length=255, 
        blank=True, 
        null=True, 
        verbose_name="Tactical Risk"
    )
    description = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Description"
    )
    threat_source = models.CharField(
        max_length=255, 
        blank=True, 
        null=True, 
        verbose_name="Threat Source"
    )
    
    # ==========================================
    # 2. Inherent Risk Analysis
    # ==========================================
    inherent_impact = models.ForeignKey(
        'ImpactCriteria', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='excel_inherent_impact',
        verbose_name="Inherent Impact"
    )
    inherent_likelihood = models.ForeignKey(
        'LikelihoodCriteria', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='excel_inherent_likelihood',
        verbose_name="Inherent Likelihood"
    )
    inherent_score = models.IntegerField(
        blank=True, 
        null=True, 
        editable=False,
        verbose_name="Inherent Score (Computed)"
    )
    inherent_evaluation_status = models.CharField(
        max_length=50, 
        blank=True, 
        null=True, 
        verbose_name="Inherent Evaluation Status"
    )
    
    # ==========================================
    # 3. Current Control
    # ==========================================
    current_control_description = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Current Control Description"
    )
    current_control_type = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        verbose_name="Current Control Type"
    )
    control_effectiveness = models.FloatField(
        blank=True, 
        null=True, 
        help_text="Control effectiveness (0-100 percent or 0-5 scale)",
        verbose_name="Control Effectiveness"
    )
    
    # ==========================================
    # 4. Residual Risk Analysis
    # ==========================================
    residual_impact = models.ForeignKey(
        'ImpactCriteria', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='excel_residual_impact',
        verbose_name="Residual Impact"
    )
    residual_likelihood = models.ForeignKey(
        'LikelihoodCriteria', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='excel_residual_likelihood',
        verbose_name="Residual Likelihood"
    )
    residual_score = models.IntegerField(
        blank=True, 
        null=True, 
        editable=False,
        verbose_name="Residual Score (Computed)"
    )
    residual_evaluation_status = models.CharField(
        max_length=50, 
        blank=True, 
        null=True, 
        verbose_name="Residual Evaluation Status"
    )
    
    # ==========================================
    # 5. Risk Assessor
    # ==========================================
    assessed_by_primary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='assessed_primary_excel',
        verbose_name="Assessed By (Primary)"
    )
    assessed_by_secondary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='assessed_secondary_excel',
        verbose_name="Assessed By (Secondary)"
    )
    
    # ==========================================
    # 6. Risk Owner
    # ==========================================
    owner_primary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='owner_primary_excel',
        verbose_name="Owner (Primary)"
    )
    owner_secondary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='owner_secondary_excel',
        verbose_name="Owner (Secondary)"
    )
    
    # ==========================================
    # 7. Treatment Plan
    # ==========================================
    action_plan = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Action Plan"
    )
    treatment_strategy = models.CharField(
        max_length=50, 
        blank=True, 
        null=True, 
        verbose_name="Treatment Strategy"
    )
    treatment_control_type = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        verbose_name="Treatment Control Type"
    )
    start_date = models.DateField(
        blank=True, 
        null=True, 
        verbose_name="Start Date"
    )
    
    # ==========================================
    # 8. Metadata
    # ==========================================
    risk_id = models.CharField(
        max_length=50, 
        unique=True, 
        blank=True, 
        null=True, 
        verbose_name="Risk ID"
    )
    due_date = models.DateField(
        blank=True, 
        null=True, 
        verbose_name="Due Date"
    )
    date = models.DateField(
        auto_now_add=True, 
        verbose_name="Date Created"
    )
    implementation_status = models.CharField(
        max_length=50, 
        blank=True, 
        null=True, 
        verbose_name="Implementation Status"
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'risk_register_excel'
        verbose_name = "Risk Register (Excel)"
        verbose_name_plural = "Risk Register (Excel)"
        ordering = ['-created_at']
    
    def save(self, *args, **kwargs):
        """Calculate scores before saving using backend risk engine"""
        # Calculate inherent score
        if self.inherent_likelihood and self.inherent_impact:
            inh = calculate_risk(self.inherent_likelihood.value, self.inherent_impact.value)
            self.inherent_score = inh.get('score')
        
        # Calculate residual score with control effectiveness influence
        if self.residual_likelihood and self.residual_impact:
            res = calculate_risk(self.residual_likelihood.value, self.residual_impact.value)
            self.residual_score = res.get('score')
        elif self.control_effectiveness is not None and self.inherent_score:
            # Derive residual from inherent and control effectiveness
            res = calculate_residual_score(self.inherent_score, self.control_effectiveness)
            self.residual_score = res.get('score')
        
        # Generate risk_id if not provided
        if not self.risk_id:
            from django.db.models import Max
            max_id = RiskRegisterExcel.objects.aggregate(Max('id'))['id__max'] or 0
            self.risk_id = f"EXCEL-{10000 + max_id + 1}"
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.risk_id or 'unsaved'} - {self.risk_title}"
    
    @property
    def inherent_level(self):
        """Get inherent risk level band"""
        if self.inherent_score is None:
            return None
        return band_for_score(self.inherent_score).get('level')
    
    @property
    def residual_level(self):
        """Get residual risk level band"""
        if self.residual_score is None:
            return None
        return band_for_score(self.residual_score).get('level')
