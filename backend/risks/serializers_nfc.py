"""
NFCRM-Aligned Risk Register Serializers
Following exact field order from Excel sheet specification
and National Framework for Cybersecurity Risk Management (NFCRM-1:2025)
"""

from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models_nfc import RiskRegisterNFRM, NFRMMatrix

User = get_user_model()


class NFRMMatrixSerializer(serializers.ModelSerializer):
    """Serializer for NFCRM risk matrix"""
    
    class Meta:
        model = NFRMMatrix
        fields = ['id', 'impact', 'likelihood', 'risk_level', 'color_code', 'description', 'action_required']
        read_only_fields = ['id']


class AssetSimpleSerializer(serializers.ModelSerializer):
    """Simple asset serializer for NFCRM risk register"""
    
    class Meta:
        model = 'assets.Asset'
        fields = ['id', 'name']


class UserSimpleSerializer(serializers.ModelSerializer):
    """Simple user serializer for NFCRM risk register"""
    
    class Meta:
        model = User
        fields = ['id', 'email', 'full_name']


class RiskRegisterNFRMSerializer(serializers.ModelSerializer):
    """
    NFCRM-aligned Risk Register Serializer
    Following exact field order from Excel specification
    """
    
    # Nested serializers for foreign keys
    asset_details = AssetSimpleSerializer(source='assets', many=True, read_only=True)
    inherent_impact_details = NFRMMatrixSerializer(source='inherent_impact', read_only=True)
    inherent_likelihood_details = NFRMMatrixSerializer(source='inherent_likelihood', read_only=True)
    residual_impact_details = NFRMMatrixSerializer(source='residual_impact', read_only=True)
    residual_likelihood_details = NFRMMatrixSerializer(source='residual_likelihood', read_only=True)
    assessed_by_primary_details = UserSimpleSerializer(source='assessed_by_primary', read_only=True)
    assessed_by_secondary_details = UserSimpleSerializer(source='assessed_by_secondary', read_only=True)
    owner_primary_details = UserSimpleSerializer(source='owner_primary', read_only=True)
    owner_secondary_details = UserSimpleSerializer(source='owner_secondary', read_only=True)
    
    # Computed fields using NFCRM methodology
    inherent_level = serializers.SerializerMethodField()
    residual_level = serializers.SerializerMethodField()
    
    class Meta:
        model = RiskRegisterNFRM
        fields = [
            # 1. Risk Identification
            'assets', 'asset_details',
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
            
            # Legacy fields
            'risk_unique_id',
            'library_reference',
            
            # Timestamps
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'inherent_score', 'residual_score'
        ]
    
    def get_inherent_level(self, obj):
        """Get inherent risk level using NFCRM methodology"""
        if obj.inherent_score is None:
            return None
        return obj.inherent_level if obj.inherent_level else None
    
    def get_residual_level(self, obj):
        """Get residual risk level using NFCRM methodology"""
        if obj.residual_score is None:
            return None
        return obj.residual_level if obj.residual_level else None


class RiskRegisterNFRMCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new NFCRM-aligned risks with validation"""
    
    class Meta:
        model = RiskRegisterNFRM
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
        if value and not value.startswith(('NFRM-', 'RISK-', 'RA-', 'CSR-')):
            raise serializers.ValidationError("Risk ID should start with NFRM-, RISK-, RA-, or CSR-")
        return value
    
    def validate_control_effectiveness(self, value):
        """Validate control effectiveness range"""
        if value is not None:
            if value < 0 or value > 100:
                raise serializers.ValidationError("Control effectiveness must be between 0 and 100")
        return value
    
    def validate(self, data):
        """Cross-field validation"""
        # Validate that inherent analysis has both components
        inherent_impact = data.get('inherent_impact')
        inherent_likelihood = data.get('inherent_likelihood')
        
        if inherent_impact and inherent_likelihood:
            # This will be calculated in model save method
            pass
        
        return data


class RiskRegisterNFRMUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating existing NFCRM-aligned risks"""
    
    class Meta:
        model = RiskRegisterNFRM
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
