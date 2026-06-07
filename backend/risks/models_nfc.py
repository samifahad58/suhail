"""
NFCRM-Aligned Risk Register Model
Following National Framework for Cybersecurity Risk Management (NFCRM-1:2025)
Official risk matrix, levels, and methodology
"""

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
from .risk_engine import calculate_risk, calculate_residual_score, band_for_score


# ==========================================
# NFCRM Risk Matrix (Official)
# ==========================================
class NFRMMatrix(models.Model):
    """Official NFCRM risk matrix following NIST standards"""
    
    LEVEL_CHOICES = [
        ('VL', 'Very Low'),
        ('L', 'Low'),
        ('M', 'Medium'),
        ('H', 'High'),
        ('VH', 'Very High'),
        ('EH', 'Extreme High'),
        ('C', 'Critical'),
    ]
    
    impact = models.IntegerField(primary_key=True)
    likelihood = models.IntegerField(primary_key=True)
    risk_level = models.CharField(max_length=2, choices=LEVEL_CHOICES)
    color_code = models.CharField(max_length=7, blank=True)
    description = models.TextField(blank=True)
    action_required = models.TextField(blank=True)
    
    class Meta:
        db_table = 'nfrm_matrix'
        verbose_name = "NFCRM Risk Matrix"
        unique_together = ['impact', 'likelihood']
        ordering = ['impact', 'likelihood']
    
    def __str__(self):
        return f"{self.risk_level} ({self.impact}×{self.likelihood})"


# ==========================================
# NFCRM-Aligned Risk Register
# ==========================================
class RiskRegisterNFRM(models.Model):
    """
    NFCRM-aligned Risk Register following exact field order
    and National Framework for Cybersecurity Risk Management
    """
    
    TREATMENT_STRATEGY_CHOICES = [
        ('Accept', 'Accept'),
        ('Mitigate', 'Mitigate'),
        ('Avoid', 'Avoid'),
        ('Transfer', 'Transfer'),
        ('Treat', 'Treat'),
        ('Monitor', 'Monitor'),
    ]
    
    STATUS_CHOICES = [
        ('Identified', 'Identified'),
        ('Assessed', 'Assessed'),
        ('In Treatment', 'In Treatment'),
        ('Treated', 'Treated'),
        ('Accepted', 'Accepted'),
        ('Closed', 'Closed'),
    ]
    
    # ==========================================
    # 1. Risk Identification (MUST MATCH EXCEL ORDER)
    # ==========================================
    assets = models.ManyToManyField(
        'Asset', 
        related_name='nfrm_risks', 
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
    # 2. Inherent Risk Analysis (NFCRM METHODOLOGY)
    # ==========================================
    inherent_impact = models.ForeignKey(
        NFRMMatrix, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='inherent_impact_risks',
        verbose_name="Inherent Impact"
    )
    inherent_likelihood = models.ForeignKey(
        NFRMMatrix, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='inherent_likelihood_risks',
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
    # 3. Current Control (NFCRM METHODOLOGY)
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
        verbose_name="Control Effectiveness (0-100)"
    )
    
    # ==========================================
    # 4. Residual Risk Analysis (NFCRM METHODOLOGY)
    # ==========================================
    residual_impact = models.ForeignKey(
        NFRMMatrix, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='residual_impact_risks',
        verbose_name="Residual Impact"
    )
    residual_likelihood = models.ForeignKey(
        NFRMMatrix, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='residual_likelihood_risks',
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
    # 5. Risk Assessor (NFCRM METHODOLOGY)
    # ==========================================
    assessed_by_primary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='assessed_primary_risks',
        verbose_name="Assessed By (Primary)"
    )
    assessed_by_secondary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='assessed_secondary_risks',
        verbose_name="Assessed By (Secondary)"
    )
    
    # ==========================================
    # 6. Risk Owner (NFCRM METHODOLOGY)
    # ==========================================
    owner_primary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='owner_primary_risks',
        verbose_name="Owner (Primary)"
    )
    owner_secondary = models.ForeignKey(
        AbstractUser, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='owner_secondary_risks',
        verbose_name="Owner (Secondary)"
    )
    
    # ==========================================
    # 7. Treatment Plan (NFCRM METHODOLOGY)
    # ==========================================
    action_plan = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Action Plan"
    )
    treatment_strategy = models.CharField(
        max_length=20, 
        choices=TREATMENT_STRATEGY_CHOICES, 
        blank=True, 
        null=True, 
        default='Mitigate',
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
    # 8. Metadata (NFCRM METHODOLOGY)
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
    
    # Legacy fields for backward compatibility
    risk_unique_id = models.CharField(
        max_length=20, 
        unique=True, 
        blank=True, 
        null=True, 
        verbose_name="Legacy Risk ID"
    )
    library_reference = models.ForeignKey(
        'RiskLibrary', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='nfrm_library_reference',
        db_constraint=False,
        verbose_name="Library Reference"
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'nfrm_risk_register'
        verbose_name = "NFCRM Risk Register"
        verbose_name_plural = "NFCRM Risk Registers"
        ordering = ['-created_at']
    
    def save(self, *args, **kwargs):
        """Calculate scores using NFCRM methodology"""
        # Calculate inherent score using official matrix
        if self.inherent_impact and self.inherent_likelihood:
            self.inherent_score = self.inherent_impact.impact * self.inherent_likelihood.likelihood
        
        # Calculate residual score based on control effectiveness
        if self.residual_impact and self.residual_likelihood:
            self.residual_score = self.residual_impact.impact * self.residual_likelihood.likelihood
        elif self.control_effectiveness is not None and self.inherent_score:
            # Apply control effectiveness to reduce residual score
            reduction_factor = self.control_effectiveness / 100.0
            self.residual_score = int(self.inherent_score * (1 - reduction_factor))
        
        # Generate risk ID using NFCRM format
        if not self.risk_id:
            from django.db.models import Max
            max_id = RiskRegisterNFRM.objects.aggregate(Max('id'))['id__max'] or 0
            self.risk_id = f"NFRM-{10000 + max_id + 1}"
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.risk_id or 'unsaved'} - {self.risk_title}"
    
    @property
    def inherent_level(self):
        """Get inherent risk level using NFCRM bands"""
        if self.inherent_score is None:
            return None
        
        # Use NFCRM matrix to get level
        try:
            matrix_entry = NFRMMatrix.objects.get(
                impact=self.inherent_impact.impact,
                likelihood=self.inherent_likelihood.likelihood
            )
            return matrix_entry.risk_level if matrix_entry else None
        except NFRMMatrix.DoesNotExist:
            return None
    
    @property
    def residual_level(self):
        """Get residual risk level using NFCRM bands"""
        if self.residual_score is None:
            return None
        
        # Use NFCRM matrix to get level
        try:
            matrix_entry = NFRMMatrix.objects.get(
                impact=self.residual_impact.impact,
                likelihood=self.residual_likelihood.likelihood
            )
            return matrix_entry.risk_level if matrix_entry else None
        except NFRMMatrix.DoesNotExist:
            return None


# ==========================================
# NFCRM Risk Matrix Data
# ==========================================
def load_nfrm_matrix():
    """Load official NFCRM risk matrix data"""
    matrix_data = [
        # Impact 1 (Very Low)
        {'impact': 1, 'likelihood': 1, 'risk_level': 'VL', 'color': '#00FF00', 'description': 'Very Low impact'},
        {'impact': 1, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Low impact'},
        {'impact': 1, 'likelihood': 3, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Low impact'},
        {'impact': 1, 'likelihood': 4, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 1, 'likelihood': 5, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        
        # Impact 2 (Low)
        {'impact': 2, 'likelihood': 1, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 2, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 2, 'likelihood': 3, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Low impact'},
        {'impact': 2, 'likelihood': 4, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 2, 'likelihood': 5, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        
        # Impact 3 (Medium)
        {'impact': 3, 'likelihood': 1, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 3, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 3, 'likelihood': 3, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 3, 'likelihood': 4, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 3, 'likelihood': 5, 'risk_level': 'H', 'color': '#FFA500', 'description': 'High impact'},
        {'impact': 3, 'likelihood': 5, 'risk_level': 'H', 'color': '#FFA500', 'description': 'High impact'},
        
        # Impact 4 (High)
        {'impact': 4, 'likelihood': 1, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 4, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 4, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 4, 'likelihood': 3, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 4, 'likelihood': 4, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 4, 'likelihood': 5, 'risk_level': 'H', 'color': '#FFA500', 'description': 'High impact'},
        
        # Impact 5 (Very High)
        {'impact': 5, 'likelihood': 1, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 5, 'likelihood': 2, 'risk_level': 'L', 'color': '#FFFF00', 'description': 'Very Low impact'},
        {'impact': 5, 'likelihood': 3, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 5, 'likelihood': 4, 'risk_level': 'M', 'color': '#FFD700', 'description': 'Medium impact'},
        {'impact': 5, 'likelihood': 5, 'risk_level': 'H', 'color': '#FFA500', 'description': 'High impact'},
    ]
    
    for item in matrix_data:
        NFRMMatrix.objects.get_or_create(
            impact=item['impact'],
            likelihood=item['likelihood'],
            risk_level=item['risk_level'],
            color_code=item['color'],
            description=item['description']
        )
