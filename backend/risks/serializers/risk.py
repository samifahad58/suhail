"""
Risk management serializers — RiskRegister, TreatmentPlan, Risk,
Evidence, AuditLog, Notification, RiskSnapshot, DashboardKPI,
RiskException, KRI.
"""

from datetime import date

from rest_framework import serializers
from ..models import (
    ImpactCriteria, LikelihoodCriteria, RiskMatrix,
    Risk, RiskRegister, TreatmentPlan, TreatmentDecisionLog, RiskLibrary,
    EvidenceFile, AuditLog, Notification, RiskSnapshot,
    RiskException,
    KeyRiskIndicator, KRIMeasurement,
    RiskAppetite,
)


class ImpactCriteriaSerializer(serializers.ModelSerializer):
    """Serializer for Impact Criteria"""
    class Meta:
        model = ImpactCriteria
        fields = '__all__'
        read_only_fields = ['id']

class LikelihoodCriteriaSerializer(serializers.ModelSerializer):
    """Serializer for Likelihood Criteria"""
    class Meta:
        model = LikelihoodCriteria
        fields = '__all__'
        read_only_fields = ['id']

class RiskMatrixSerializer(serializers.ModelSerializer):
    """Serializer for Risk Matrix"""
    class Meta:
        model = RiskMatrix
        fields = '__all__'
        read_only_fields = ['id']

class RiskRegisterSerializer(serializers.ModelSerializer):
    """Comprehensive Serializer for Risk Register — fields aligned with actual model"""
    # Null-safe SerializerMethodFields (replace the old broken CharField sources)
    owner_primary_name     = serializers.SerializerMethodField(read_only=True)
    owner_secondary_name   = serializers.SerializerMethodField(read_only=True)
    assessor_primary_name  = serializers.SerializerMethodField(read_only=True)
    inherent_impact_name   = serializers.SerializerMethodField(read_only=True)
    inherent_likelihood_name = serializers.SerializerMethodField(read_only=True)
    residual_impact_name   = serializers.SerializerMethodField(read_only=True)
    residual_likelihood_name = serializers.SerializerMethodField(read_only=True)
    inherent_level         = serializers.SerializerMethodField(read_only=True)
    residual_level         = serializers.SerializerMethodField(read_only=True)
    vendor_name            = serializers.SerializerMethodField(read_only=True)

    def get_vendor_name(self, obj) -> str:
        return obj.vendor.name if obj.vendor_id else ''

    def get_owner_primary_name(self, obj) -> str:
        return obj.owner_primary.full_name if obj.owner_primary_id else None

    def get_owner_secondary_name(self, obj) -> str:
        return obj.owner_secondary.full_name if obj.owner_secondary_id else ''

    def get_assessor_primary_name(self, obj) -> str:
        return obj.assessed_by_primary.full_name if obj.assessed_by_primary_id else ''

    def get_inherent_impact_name(self, obj) -> str:
        return obj.inherent_impact.name if obj.inherent_impact_id else ''

    def get_inherent_likelihood_name(self, obj) -> str:
        return obj.inherent_likelihood.name if obj.inherent_likelihood_id else ''

    def get_residual_impact_name(self, obj) -> str:
        return obj.residual_impact.name if obj.residual_impact_id else ''

    def get_residual_likelihood_name(self, obj) -> str:
        return obj.residual_likelihood.name if obj.residual_likelihood_id else ''

    def get_inherent_level(self, obj) -> str:
        return obj.inherent_level   # @property on RiskRegister model

    def get_residual_level(self, obj) -> str:
        return obj.residual_level   # @property on RiskRegister model

    class Meta:
        model = RiskRegister
        fields = '__all__'
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'date',
            'inherent_score', 'residual_score', 'risk_unique_id',
        ]


class RiskRegisterListSerializer(serializers.ModelSerializer):
    """Serializer for Risk Register List View — includes all fields needed by the frontend panel"""
    risk_title = serializers.CharField(read_only=True)
    inherent_score = serializers.IntegerField(read_only=True)
    residual_score = serializers.IntegerField(read_only=True)
    implementation_status = serializers.CharField(read_only=True)
    inherent_level = serializers.SerializerMethodField(read_only=True)
    residual_level = serializers.SerializerMethodField(read_only=True)
    owner_primary_name = serializers.SerializerMethodField()
    asset_name = serializers.SerializerMethodField()
    vendor_name = serializers.SerializerMethodField()

    def get_owner_primary_name(self, obj) -> str:
        return obj.owner_primary.full_name if obj.owner_primary_id else None

    def get_asset_name(self, obj) -> str:
        if obj.assets.exists():
            return obj.assets.first().name
        return ''

    def get_vendor_name(self, obj) -> str:
        return obj.vendor.name if obj.vendor_id else ''

    def get_inherent_level(self, obj) -> str:
        return obj.inherent_level

    def get_residual_level(self, obj) -> str:
        return obj.residual_level

    class Meta:
        model = RiskRegister
        fields = [
            'id', 'risk_unique_id', 'risk_title', 'description',
            'inherent_score', 'residual_score', 'inherent_level', 'residual_level',
            'inherent_likelihood', 'inherent_impact',
            'residual_likelihood', 'residual_impact',
            'implementation_status',
            'owner_primary', 'owner_primary_name',
            'asset_name', 'vendor', 'vendor_name',
            'due_date', 'treatment_strategy',
            'created_at', 'updated_at',
        ]


class RiskRegisterCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating Risk Register entries via the wizard"""
    class Meta:
        model = RiskRegister
        fields = [
            'id',
            'risk_title', 'description', 'risk_area',
            # Wizard risk-detail fields
            'risk_scenario',
            'associated_vulnerability', 'vulnerability',
            'associated_threats', 'threat_source',
            # Assets (list of PKs)
            'assets',
            # Inherent scoring
            'inherent_impact', 'inherent_likelihood',
            # Controls
            'current_control_description',
            # Residual scoring
            'residual_impact', 'residual_likelihood',
            # Treatment
            'action_plan', 'treatment_strategy', 'due_date',
            # Ownership / metadata
            'assessor', 'implementation_status',
            'owner_primary', 'owner_secondary',
            # Origin tracking
            'source', 'assessment_batch',
        ]
        read_only_fields = ['id']

    def validate_risk_title(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Risk title cannot be blank.")
        return value.strip()

    def validate_due_date(self, value):
        if value and value < date.today():
            raise serializers.ValidationError("Due date cannot be in the past.")
        return value

    def validate(self, attrs):
        inherent_impact = attrs.get('inherent_impact')
        inherent_likelihood = attrs.get('inherent_likelihood')
        residual_impact = attrs.get('residual_impact')
        residual_likelihood = attrs.get('residual_likelihood')

        if inherent_impact and not (1 <= inherent_impact.value <= 5):
            raise serializers.ValidationError({'inherent_impact': "Impact value must be between 1 and 5."})
        if inherent_likelihood and not (1 <= inherent_likelihood.value <= 5):
            raise serializers.ValidationError({'inherent_likelihood': "Likelihood value must be between 1 and 5."})
        if residual_impact and not (1 <= residual_impact.value <= 5):
            raise serializers.ValidationError({'residual_impact': "Impact value must be between 1 and 5."})
        if residual_likelihood and not (1 <= residual_likelihood.value <= 5):
            raise serializers.ValidationError({'residual_likelihood': "Likelihood value must be between 1 and 5."})

        return attrs


class RiskRegisterUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating Risk Register entries"""
    class Meta:
        model = RiskRegister
        fields = [
            'risk_title', 'description', 'risk_area', 'assets',
            'inherent_impact', 'inherent_likelihood',
            'residual_impact', 'residual_likelihood',
            'owner_primary', 'owner_secondary', 'treatment_strategy',
            'implementation_status', 'action_plan', 'due_date'
        ]


class TreatmentDecisionLogSerializer(serializers.ModelSerializer):
    """Serializer for Treatment Decision Log"""
    decision_display = serializers.CharField(source='get_decision_display', read_only=True)
    decided_by_name = serializers.SerializerMethodField(read_only=True)

    def get_decided_by_name(self, obj) -> str:
        u = obj.decided_by
        if not u:
            return ''
        return getattr(u, 'full_name', None) or u.username

    class Meta:
        model = TreatmentDecisionLog
        fields = [
            'id', 'treatment_plan', 'decision', 'decision_display',
            'reason', 'decided_by', 'decided_by_name',
            'previous_status', 'new_status', 'created_at',
        ]
        read_only_fields = ['id', 'decided_by', 'previous_status', 'new_status', 'created_at']


class TreatmentPlanSerializer(serializers.ModelSerializer):
    """Serializer for Treatment Plans"""
    risk_title = serializers.SerializerMethodField(read_only=True)
    assigned_to_name = serializers.SerializerMethodField(read_only=True)
    security_control_cc_name = serializers.SerializerMethodField(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    decisions_count = serializers.IntegerField(source='decisions.count', read_only=True)
    last_decision = serializers.SerializerMethodField(read_only=True)

    def get_risk_title(self, obj) -> str:
        return obj.risk.risk_title if obj.risk_id else None

    def get_assigned_to_name(self, obj) -> str:
        u = obj.assigned_to
        if not u:
            return ''
        return getattr(u, 'full_name', None) or u.username

    def get_security_control_cc_name(self, obj) -> str:
        if not obj.security_control_cc_id:
            return ''
        cc = obj.security_control_cc
        if not cc:
            return ''
        title = cc.name_en or cc.name_ar or ''
        return f"{cc.code} — {title}" if title else cc.code

    def get_last_decision(self, obj) -> dict:
        last = obj.decisions.first()
        if last:
            return TreatmentDecisionLogSerializer(last).data
        return {}

    def validate_completion_percentage(self, value):
        if not (0 <= value <= 100):
            raise serializers.ValidationError("Completion percentage must be between 0 and 100.")
        return value

    def validate_estimated_cost(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Estimated cost cannot be negative.")
        return value

    def validate_action_item(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Action item cannot be blank.")
        return value.strip()

    def validate(self, attrs):
        start_date = attrs.get('start_date')
        deadline = attrs.get('deadline')
        if start_date and deadline and start_date > deadline:
            raise serializers.ValidationError({'start_date': "Start date must be before the deadline."})
        return attrs

    class Meta:
        model = TreatmentPlan
        fields = '__all__'
        read_only_fields = ['id', 'created_at']

class RiskLibrarySerializer(serializers.ModelSerializer):
    """Serializer for Risk Library — aligned with Excel columns"""
    class Meta:
        model = RiskLibrary
        fields = ['id', 'risk_taxonomy', 'tactical_risk', 'vulnerability', 'risk_scenario']
        read_only_fields = ['id']

class RiskSerializer(serializers.ModelSerializer):
    """Serializer for Risk model"""
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    assessor_name = serializers.CharField(source='assessor.full_name', read_only=True)
    inherent_impact_name = serializers.CharField(source='inherent_impact.name', read_only=True)
    inherent_likelihood_name = serializers.CharField(source='inherent_likelihood.name', read_only=True)
    residual_impact_name = serializers.CharField(source='residual_impact.name', read_only=True)
    residual_likelihood_name = serializers.CharField(source='residual_likelihood.name', read_only=True)

    class Meta:
        model = Risk
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'inherent_score', 'residual_score']


class EvidenceFileSerializer(serializers.ModelSerializer):
    """Serializer for Evidence Files"""
    uploaded_by_name = serializers.CharField(source='uploaded_by.full_name', read_only=True)
    file_size_display = serializers.SerializerMethodField()

    def get_file_size_display(self, obj) -> str:
        size = getattr(obj, 'file_size', None)
        if size:
            return f"{size / 1024:.2f} KB" if size < 1024*1024 else f"{size / (1024*1024):.2f} MB"
        return "—"

    class Meta:
        model = EvidenceFile
        fields = '__all__'
        read_only_fields = ['id', 'uploaded_at']

class AuditLogSerializer(serializers.ModelSerializer):
    """Serializer for Audit Logs"""
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    action_display = serializers.CharField(source='get_action_type_display', read_only=True)

    class Meta:
        model = AuditLog
        fields = '__all__'
        read_only_fields = ['id', 'timestamp']

class NotificationSerializer(serializers.ModelSerializer):
    """Serializer for Notifications"""
    notification_type_display = serializers.CharField(source='get_notification_type_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)

    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['id', 'created_at']

class RiskSnapshotSerializer(serializers.ModelSerializer):
    """Serializer for Risk Snapshots"""
    created_by_name = serializers.SerializerMethodField()
    purpose_display = serializers.CharField(source='get_purpose_display', read_only=True)

    def get_created_by_name(self, obj) -> str:
        if obj.created_by:
            return obj.created_by.full_name
        return ''

    class Meta:
        model = RiskSnapshot
        fields = [
            'id', 'period_name', 'version_label', 'purpose', 'purpose_display',
            'snapshot_date', 'total_risks', 'critical_risks',
            'snapshot_data', 'created_by', 'created_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class DashboardKPISerializer(serializers.Serializer):
    """Serializer for Dashboard KPIs"""
    total_risks = serializers.IntegerField(read_only=True)
    high_risks = serializers.IntegerField(read_only=True)
    medium_risks = serializers.IntegerField(read_only=True)
    low_risks = serializers.IntegerField(read_only=True)
    overdue_treatments = serializers.IntegerField(read_only=True)
    compliance_score = serializers.FloatField(read_only=True)
    open_audits = serializers.IntegerField(read_only=True)


class RiskExceptionSerializer(serializers.ModelSerializer):
    submitted_by_name        = serializers.SerializerMethodField(read_only=True)
    analyst_reviewed_by_name = serializers.SerializerMethodField(read_only=True)
    manager_decision_by_name = serializers.SerializerMethodField(read_only=True)
    risk_title               = serializers.SerializerMethodField(read_only=True)
    risk_level               = serializers.SerializerMethodField(read_only=True)
    risk_unique_id           = serializers.SerializerMethodField(read_only=True)
    risk_inherent_score      = serializers.SerializerMethodField(read_only=True)
    status_display           = serializers.CharField(source='get_status_display', read_only=True)
    is_expiring_soon         = serializers.SerializerMethodField(read_only=True)
    days_until_expiry        = serializers.SerializerMethodField(read_only=True)
    is_expired               = serializers.SerializerMethodField(read_only=True)

    def get_is_expiring_soon(self, obj) -> bool:
        return obj.is_expiring_soon

    def get_days_until_expiry(self, obj) -> int:
        return obj.days_until_expiry

    def get_is_expired(self, obj) -> bool:
        return obj.is_expired

    def get_submitted_by_name(self, obj) -> str:
        return obj.submitted_by.full_name if obj.submitted_by_id else ''

    def get_analyst_reviewed_by_name(self, obj) -> str:
        return obj.analyst_reviewed_by.full_name if obj.analyst_reviewed_by_id else ''

    def get_manager_decision_by_name(self, obj) -> str:
        return obj.manager_decision_by.full_name if obj.manager_decision_by_id else ''

    def get_risk_title(self, obj) -> str:
        return obj.risk.risk_title if obj.risk_id else None

    def get_risk_level(self, obj) -> str:
        return obj.risk.residual_level if obj.risk_id else ''

    def get_risk_unique_id(self, obj) -> str:
        return obj.risk.risk_unique_id if obj.risk_id else ''

    def get_risk_inherent_score(self, obj) -> int:
        return obj.risk.inherent_score if obj.risk_id else 0

    def validate_expiry_date(self, value):
        if value and value < date.today():
            raise serializers.ValidationError("Expiry date cannot be in the past.")
        return value

    def validate_title(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Exception title cannot be blank.")
        return value.strip()

    class Meta:
        model = RiskException
        fields = [
            'id', 'exception_id', 'risk', 'risk_title', 'risk_level',
            'risk_unique_id', 'risk_inherent_score',
            'title', 'justification', 'status', 'status_display',
            'submitted_by', 'submitted_by_name', 'submitted_at',
            'analyst_notes', 'analyst_reviewed_by', 'analyst_reviewed_by_name', 'analyst_reviewed_at',
            'manager_notes', 'manager_decision_by', 'manager_decision_by_name', 'manager_decision_at',
            'expiry_date', 'is_expiring_soon', 'days_until_expiry', 'is_expired',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'exception_id', 'submitted_at', 'created_at', 'updated_at']


class KRIMeasurementSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    measured_by_name = serializers.CharField(source='measured_by.full_name', read_only=True, default='')

    def validate_value(self, value):
        if value is None:
            raise serializers.ValidationError("Measurement value is required.")
        return value

    class Meta:
        model = KRIMeasurement
        fields = [
            'id', 'kri', 'value', 'status', 'status_display',
            'period', 'notes', 'measured_by', 'measured_by_name', 'measured_at',
        ]
        read_only_fields = ['status', 'measured_by', 'measured_at']


class KeyRiskIndicatorSerializer(serializers.ModelSerializer):
    unit_display = serializers.CharField(source='get_unit_display', read_only=True)
    frequency_display = serializers.CharField(source='get_frequency_display', read_only=True)
    current_status_display = serializers.CharField(source='get_current_status_display', read_only=True)
    threshold_direction_display = serializers.CharField(source='get_threshold_direction_display', read_only=True)
    owner_name = serializers.CharField(source='owner.full_name', read_only=True, default='')
    risk_title = serializers.CharField(source='risk.risk_title', read_only=True, default='')
    risk_id_display = serializers.CharField(source='risk.risk_unique_id', read_only=True, default='')
    measurements_count = serializers.IntegerField(source='measurements.count', read_only=True)
    recent_measurements = serializers.SerializerMethodField()
    trend = serializers.SerializerMethodField()

    class Meta:
        model = KeyRiskIndicator
        fields = [
            'id', 'name', 'name_en', 'description',
            'risk', 'risk_title', 'risk_id_display',
            'owner', 'owner_name',
            'unit', 'unit_display', 'frequency', 'frequency_display',
            'threshold_green', 'threshold_yellow', 'threshold_red',
            'threshold_direction', 'threshold_direction_display',
            'current_value', 'current_status', 'current_status_display',
            'last_measured_at',
            'is_active', 'measurements_count', 'recent_measurements', 'trend',
            'created_by', 'created_at', 'updated_at',
        ]
        read_only_fields = ['current_value', 'current_status', 'last_measured_at', 'created_by', 'created_at']

    def validate(self, attrs):
        green = attrs.get('threshold_green')
        yellow = attrs.get('threshold_yellow')
        red = attrs.get('threshold_red')
        direction = attrs.get('threshold_direction', 'above')

        if green is not None and yellow is not None and red is not None:
            if direction == 'above':
                # Higher value is worse: green < yellow < red
                if not (green < yellow < red):
                    raise serializers.ValidationError(
                        "For 'above' direction, thresholds must satisfy: green < yellow < red."
                    )
            else:
                # Lower value is worse: green > yellow > red
                if not (green > yellow > red):
                    raise serializers.ValidationError(
                        "For 'below' direction, thresholds must satisfy: green > yellow > red."
                    )
        return attrs

    def get_recent_measurements(self, obj) -> list:
        last_6 = obj.measurements.order_by('-measured_at')[:6]
        return KRIMeasurementSerializer(reversed(list(last_6)), many=True).data

    def get_trend(self, obj) -> str:
        last_2 = list(obj.measurements.order_by('-measured_at')[:2])
        if len(last_2) < 2:
            return 'stable'
        if last_2[0].value > last_2[1].value:
            return 'up' if obj.threshold_direction == 'above' else 'down'
        elif last_2[0].value < last_2[1].value:
            return 'down' if obj.threshold_direction == 'above' else 'up'
        return 'stable'


class RiskAppetiteSerializer(serializers.ModelSerializer):
    enforcement_display = serializers.CharField(source='get_enforcement_display', read_only=True)
    approved_by_name = serializers.SerializerMethodField()
    violations = serializers.SerializerMethodField()

    class Meta:
        model = RiskAppetite
        fields = '__all__'
        read_only_fields = ['created_by', 'created_at', 'updated_at']

    def get_approved_by_name(self, obj) -> str:
        if obj.approved_by:
            return getattr(obj.approved_by, 'full_name', None) or obj.approved_by.username
        return ''

    def get_violations(self, obj) -> list:
        return obj.check_violations()
