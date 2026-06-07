"""
Governance serializers — PolicyDocument, PolicyVersion, PolicyApproval,
PolicyAcknowledgment, PolicyTemplate, ControlLibrary, Committee.
"""

from rest_framework import serializers
from ..models import (
    PolicyDocument, PolicyVersion, PolicyApproval,
    PolicyApprovalNotification, PolicyAcknowledgment, PolicyTemplate,
    ControlLibraryDocument, ControlLibraryEntry,
    Committee, CommitteeMeeting, MeetingDecision,
    ComplianceFramework,
)


class PolicyDocumentSerializer(serializers.ModelSerializer):
    """Professional Serializer for Policy Documents"""
    owner_name = serializers.CharField(source='owner.full_name', read_only=True, default=None)
    approver_name = serializers.CharField(source='approver.full_name', read_only=True, default=None)
    department_name = serializers.CharField(source='department.name', read_only=True, default=None)
    policy_type_display = serializers.CharField(source='get_policy_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    file_size_display = serializers.SerializerMethodField()
    compliance_frameworks = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=ComplianceFramework.objects.all(),
        required=False,
    )

    def get_file_size_display(self, obj) -> str:
        if obj.file_attachment:
            return f"{obj.file_attachment.size / 1024:.2f} KB" if obj.file_attachment.size < 1024*1024 else f"{obj.file_attachment.size / (1024*1024):.2f} MB"
        return ''

    class Meta:
        model = PolicyDocument
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'approved_at', 'published_at']


class PolicyVersionSerializer(serializers.ModelSerializer):
    published_by_name = serializers.CharField(
        source='published_by.full_name', read_only=True, default=''
    )

    class Meta:
        model = PolicyVersion
        fields = [
            'id', 'policy', 'version_number', 'title', 'content',
            'file', 'change_summary', 'published_by', 'published_by_name',
            'published_at', 'is_current', 'snapshot_data',
        ]
        read_only_fields = ['published_at']


class PolicyApprovalSerializer(serializers.ModelSerializer):
    approver_name  = serializers.CharField(source='approver.full_name', read_only=True, default='')
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    level_display  = serializers.CharField(source='get_level_display',  read_only=True)

    class Meta:
        model = PolicyApproval
        fields = [
            'id', 'policy', 'approver', 'approver_name',
            'level', 'level_display', 'status', 'status_display',
            'comments', 'decided_at', 'created_at',
        ]
        read_only_fields = ['created_at', 'decided_at']


class PolicyApprovalNotificationSerializer(serializers.ModelSerializer):
    policy_title = serializers.CharField(source='approval.policy.title', read_only=True)

    class Meta:
        model = PolicyApprovalNotification
        fields = ['id', 'approval', 'policy_title', 'recipient', 'message', 'is_read', 'created_at']
        read_only_fields = ['created_at']


class PolicyAcknowledgmentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True, default='')
    user_username = serializers.CharField(source='user.username', read_only=True)
    policy_title = serializers.CharField(source='policy.title', read_only=True)
    requested_by_name = serializers.CharField(source='requested_by.full_name', read_only=True, default='')
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = PolicyAcknowledgment
        fields = [
            'id', 'policy', 'policy_title', 'user', 'user_name', 'user_username',
            'version', 'status', 'status_display',
            'requested_at', 'requested_by', 'requested_by_name',
            'acknowledged_at', 'due_date', 'is_overdue',
            'reminder_sent', 'notes',
        ]
        read_only_fields = ['requested_at', 'acknowledged_at', 'requested_by']


class PolicyDocumentDetailSerializer(PolicyDocumentSerializer):
    """Extended serializer with approval workflow + version history (used on detail view)."""
    approvals              = PolicyApprovalSerializer(many=True, read_only=True)
    versions               = PolicyVersionSerializer(many=True, read_only=True)
    current_approval_level = serializers.SerializerMethodField()
    can_approve            = serializers.SerializerMethodField()
    acknowledgment_stats   = serializers.SerializerMethodField()

    class Meta(PolicyDocumentSerializer.Meta):
        fields = '__all__'

    def get_current_approval_level(self, obj) -> int:
        pending = obj.approvals.filter(status='pending').order_by('level').first()
        return pending.level if pending else 0

    def get_can_approve(self, obj) -> bool:
        request = self.context.get('request')
        if not request or not request.user or not request.user.is_authenticated:
            return False
        return obj.approvals.filter(status='pending', approver=request.user).exists()

    def get_acknowledgment_stats(self, obj) -> dict:
        from django.utils import timezone
        acks = obj.acknowledgments.all()
        total = acks.count()
        acknowledged = acks.filter(status='acknowledged').count()
        pending = acks.filter(status='pending').count()
        overdue = acks.filter(status='pending', due_date__lt=timezone.now().date()).count()
        rate = (acknowledged / total * 100) if total > 0 else 0
        return {
            'total_requested': total,
            'acknowledged': acknowledged,
            'pending': pending,
            'overdue': overdue,
            'acknowledgment_rate': round(rate, 1),
        }


class PolicyTemplateSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = PolicyTemplate
        fields = [
            'id', 'name', 'name_en', 'description', 'category', 'category_display',
            'content', 'related_controls', 'related_frameworks',
            'version', 'is_active', 'usage_count', 'order',
            'created_at', 'updated_at',
        ]


class ControlLibraryEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = ControlLibraryEntry
        fields = ['id', 'control_id', 'title', 'description', 'domain',
                  'extra_fields', 'row_number']


class ControlLibraryDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()

    def get_uploaded_by_name(self, obj) -> str:
        if obj.uploaded_by:
            return obj.uploaded_by.get_full_name() or obj.uploaded_by.username
        return ''

    class Meta:
        model = ControlLibraryDocument
        fields = ['id', 'name', 'file_name', 'file_type', 'total_controls',
                  'uploaded_at', 'uploaded_by_name']


class MeetingDecisionSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.SerializerMethodField()
    status_display   = serializers.CharField(source='get_status_display',   read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    is_overdue       = serializers.BooleanField(read_only=True)

    class Meta:
        model = MeetingDecision
        fields = [
            'id', 'meeting', 'decision_number', 'title', 'description',
            'assigned_to', 'assigned_to_name',
            'status', 'status_display', 'priority', 'priority_display',
            'due_date', 'completion_date', 'notes', 'is_overdue',
            'created_at', 'updated_at',
        ]

    def get_assigned_to_name(self, obj) -> str:
        return obj.assigned_to.full_name if obj.assigned_to_id else ''


class CommitteeMeetingSerializer(serializers.ModelSerializer):
    status_display   = serializers.CharField(source='get_status_display', read_only=True)
    created_by_name  = serializers.SerializerMethodField()
    decisions_count  = serializers.IntegerField(source='decisions.count',  read_only=True)
    attendees_count  = serializers.IntegerField(source='attendees.count',  read_only=True)
    decisions        = MeetingDecisionSerializer(many=True, read_only=True)

    class Meta:
        model = CommitteeMeeting
        fields = [
            'id', 'committee', 'title', 'date', 'duration_minutes',
            'location', 'status', 'status_display',
            'agenda', 'minutes', 'attendees', 'attendees_count',
            'decisions', 'decisions_count',
            'attachments', 'created_by', 'created_by_name',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by']

    def get_created_by_name(self, obj) -> str:
        return obj.created_by.full_name if obj.created_by_id else ''


class CommitteeMeetingListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list endpoints."""
    status_display  = serializers.CharField(source='get_status_display', read_only=True)
    decisions_count = serializers.IntegerField(source='decisions.count', read_only=True)
    attendees_count = serializers.IntegerField(source='attendees.count', read_only=True)

    class Meta:
        model = CommitteeMeeting
        fields = [
            'id', 'committee', 'title', 'date', 'duration_minutes',
            'location', 'status', 'status_display',
            'decisions_count', 'attendees_count', 'created_at',
        ]


class CommitteeSerializer(serializers.ModelSerializer):
    chair_name       = serializers.SerializerMethodField()
    secretary_name   = serializers.SerializerMethodField()
    frequency_display = serializers.CharField(source='get_frequency_display', read_only=True)
    members_count    = serializers.IntegerField(source='members.count',   read_only=True)
    meetings_count   = serializers.IntegerField(source='meetings.count',  read_only=True)
    next_meeting     = serializers.SerializerMethodField()
    pending_decisions = serializers.SerializerMethodField()

    class Meta:
        model = Committee
        fields = [
            'id', 'name', 'name_en', 'description',
            'chair', 'chair_name', 'secretary', 'secretary_name',
            'members', 'members_count', 'frequency', 'frequency_display',
            'responsibilities', 'is_active',
            'meetings_count', 'next_meeting', 'pending_decisions',
            'created_at', 'updated_at',
        ]

    def get_chair_name(self, obj) -> str:
        return obj.chair.full_name if obj.chair_id else ''

    def get_secretary_name(self, obj) -> str:
        return obj.secretary.full_name if obj.secretary_id else ''

    def get_next_meeting(self, obj) -> dict:
        from django.utils import timezone
        meeting = obj.meetings.filter(
            date__gte=timezone.now(), status='scheduled'
        ).order_by('date').first()
        if meeting:
            return {'id': meeting.id, 'title': meeting.title, 'date': str(meeting.date)}
        return {}

    def get_pending_decisions(self, obj) -> int:
        return MeetingDecision.objects.filter(
            meeting__committee=obj,
            status__in=['pending', 'in_progress'],
        ).count()
