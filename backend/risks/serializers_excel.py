"""
Excel-Aligned Risk Register Serializers
Following exact field order from Excel sheet specification
"""

from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models_excel import RiskRegisterExcel
from .risk_engine import band_for_score

User = get_user_model()


class AssetSimpleSerializer(serializers.ModelSerializer):
    """Simple asset serializer for Excel risk register"""
    
    class Meta:
        model = 'assets.Asset'
        fields = ['id', 'name', 'classification', 'environment']


class UserSimpleSerializer(serializers.ModelSerializer):
    """Simple user serializer for Excel risk register"""
    
    class Meta:
        model = User
        fields = ['id', 'email', 'full_name']


class ImpactCriteriaSimpleSerializer(serializers.ModelSerializer):
    """Simple impact criteria serializer"""
    
    class Meta:
        model = 'risks.ImpactCriteria'
        fields = ['id', 'value', 'name', 'description']


class LikelihoodCriteriaSimpleSerializer(serializers.ModelSerializer):
    """Simple likelihood criteria serializer"""
    
    class Meta:
        model = 'risks.LikelihoodCriteria'
        fields = ['id', 'value', 'name', 'description']


class RiskRegisterExcelSerializer(serializers.ModelSerializer):
    """
    Excel-aligned Risk Register Serializer following exact field order:
    1. Risk Identification
    2. Inherent Risk Analysis  
    3. Current Control
    4. Residual Risk Analysis
    5. Risk Assessor
    6. Risk Owner
    7. Treatment Plan
    8. Metadata
    """
    
    # Nested serializers for foreign keys
    assets_details = AssetSimpleSerializer(source='assets', many=True, read_only=True)
    inherent_impact_details = ImpactCriteriaSimpleSerializer(source='inherent_impact', read_only=True)
    inherent_likelihood_details = LikelihoodCriteriaSimpleSerializer(source='inherent_likelihood', read_only=True)
    residual_impact_details = ImpactCriteriaSimpleSerializer(source='residual_impact', read_only=True)
    residual_likelihood_details = LikelihoodCriteriaSimpleSerializer(source='residual_likelihood', read_only=True)
    assessed_by_primary_details = UserSimpleSerializer(source='assessed_by_primary', read_only=True)
    assessed_by_secondary_details = UserSimpleSerializer(source='assessed_by_secondary', read_only=True)
    owner_primary_details = UserSimpleSerializer(source='owner_primary', read_only=True)
    owner_secondary_details = UserSimpleSerializer(source='owner_secondary', read_only=True)
    
    # Computed fields
    inherent_level = serializers.SerializerMethodField()
    residual_level = serializers.SerializerMethodField()
    
    class Meta:
        model = RiskRegisterExcel
        fields = [
            # 1. Risk Identification
            'assets', 'assets_details',
            'associated_threats',
            'associated_vulnerability', 
            'risk_title',
            'risk_area',
            'tactical_risk',
            'description',
            'threat_source',
            
            # 2. Inherent Risk Analysis
            'inherent_impact', 'inherent_impact_details',
            'inherent_likelihood', 'inherent_likelihood_details',
            'inherent_score',  # read-only, computed
            'inherent_evaluation_status',
            
            # 3. Current Control
            'current_control_description',
            'current_control_type',
            'control_effectiveness',
            
            # 4. Residual Risk Analysis
            'residual_impact', 'residual_impact_details',
            'residual_likelihood', 'residual_likelihood_details',
            'residual_score',  # read-only, computed
            'residual_evaluation_status',
            
            # 5. Risk Assessor
            'assessed_by_primary', 'assessed_by_primary_details',
            'assessed_by_secondary', 'assessed_by_secondary_details',
            
            # 6. Risk Owner
            'owner_primary', 'owner_primary_details',
            'owner_secondary', 'owner_secondary_details',
            
            # 7. Treatment Plan
            'action_plan',
            'treatment_strategy',
            'treatment_control_type',
            'start_date',
            
            # 8. Metadata
            'risk_id',
            'due_date',
            'date',
            'implementation_status',
            
            # Computed fields
            'inherent_level',
            'residual_level',
            
            # Timestamps
            'created_at',
            'updated_at'
        ]
        read_only_fields = [
            'inherent_score', 'residual_score', 'date', 'created_at', 'updated_at'
        ]
    
    def get_inherent_level(self, obj):
        """Calculate inherent risk level using server risk engine bands"""
        if obj.inherent_score is None:
            return None
        return band_for_score(obj.inherent_score).get('level')
    
    def get_residual_level(self, obj):
        """Calculate residual risk level using server risk engine bands"""
        if obj.residual_score is None:
            return None
        return band_for_score(obj.residual_score).get('level')


class RiskRegisterExcelCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating Excel-aligned risks with validation"""
    
    class Meta:
        model = RiskRegisterExcel
        fields = [
            # 1. Risk Identification
            'assets',
            'associated_threats',
            'associated_vulnerability', 
            'risk_title',
            'risk_area',
            'tactical_risk',
            'description',
            'threat_source',
            
            # 2. Inherent Risk Analysis
            'inherent_impact',
            'inherent_likelihood',
            'inherent_evaluation_status',
            
            # 3. Current Control
            'current_control_description',
            'current_control_type',
            'control_effectiveness',
            
            # 4. Residual Risk Analysis
            'residual_impact',
            'residual_likelihood',
            'residual_evaluation_status',
            
            # 5. Risk Assessor
            'assessed_by_primary',
            'assessed_by_secondary',
            
            # 6. Risk Owner
            'owner_primary',
            'owner_secondary',
            
            # 7. Treatment Plan
            'action_plan',
            'treatment_strategy',
            'treatment_control_type',
            'start_date',
            
            # 8. Metadata
            'risk_id',
            'due_date',
            'implementation_status'
        ]
        extra_kwargs = {
            'assets': {'required': False},
            'associated_threats': {'required': False},
            'associated_vulnerability': {'required': False},
            'risk_title': {'required': True},
            'risk_area': {'required': False},
            'tactical_risk': {'required': False},
            'description': {'required': False},
            'threat_source': {'required': False},
            'inherent_impact': {'required': False},
            'inherent_likelihood': {'required': False},
            'inherent_evaluation_status': {'required': False},
            'current_control_description': {'required': False},
            'current_control_type': {'required': False},
            'control_effectiveness': {'required': False},
            'residual_impact': {'required': False},
            'residual_likelihood': {'required': False},
            'residual_evaluation_status': {'required': False},
            'assessed_by_primary': {'required': False},
            'assessed_by_secondary': {'required': False},
            'owner_primary': {'required': False},
            'owner_secondary': {'required': False},
            'action_plan': {'required': False},
            'treatment_strategy': {'required': False},
            'treatment_control_type': {'required': False},
            'start_date': {'required': False},
            'risk_id': {'required': False},
            'due_date': {'required': False},
            'implementation_status': {'required': False},
        }
    
    def validate_risk_id(self, value):
        """Validate risk ID format"""
        if value and not value.startswith(('EXCEL-', 'RISK-', 'CSR-')):
            raise serializers.ValidationError("Risk ID should start with EXCEL-, RISK-, or CSR-")
        return value
    
    def validate_control_effectiveness(self, value):
        """Validate control effectiveness range"""
        if value is not None:
            if value < 0 or value > 100:
                raise serializers.ValidationError("Control effectiveness must be between 0 and 100")
        return value
    
    def validate(self, data):
        """Cross-field validation"""
        # Validate that inherent analysis has both components if score is needed
        inherent_impact = data.get('inherent_impact')
        inherent_likelihood = data.get('inherent_likelihood')
        
        if inherent_impact and inherent_likelihood:
            # This will be calculated in model save method
            pass
        
        return data


class RiskRegisterExcelUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating existing Excel-aligned risks"""
    
    class Meta:
        model = RiskRegisterExcel
        fields = [
            'risk_title',
            'description',
            'risk_area',
            'tactical_risk',
            'threat_source',
            'associated_threats',
            'associated_vulnerability',
            'inherent_impact',
            'inherent_likelihood',
            'inherent_evaluation_status',
            'current_control_description',
            'current_control_type',
            'control_effectiveness',
            'residual_impact',
            'residual_likelihood',
            'residual_evaluation_status',
            'assessed_by_primary',
            'assessed_by_secondary',
            'owner_primary',
            'owner_secondary',
            'action_plan',
            'treatment_strategy',
            'treatment_control_type',
            'start_date',
            'due_date',
            'implementation_status'
        ]
    
    def validate_control_effectiveness(self, value):
        """Validate control effectiveness range"""
        if value is not None:
            if value < 0 or value > 100:
                raise serializers.ValidationError("Control effectiveness must be between 0 and 100")
        return value
