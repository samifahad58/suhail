"""
Committee views — Committee, CommitteeMeeting, MeetingDecision.
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from ..models import Committee, CommitteeMeeting, MeetingDecision
from ..serializers import (
    CommitteeSerializer,
    CommitteeMeetingSerializer,
    CommitteeMeetingListSerializer,
    MeetingDecisionSerializer,
)


class CommitteeViewSet(viewsets.ModelViewSet):
    """CRUD for Committee model."""
    queryset = Committee.objects.select_related('chair', 'secretary').prefetch_related('members').all()
    serializer_class = CommitteeSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None


class CommitteeMeetingViewSet(viewsets.ModelViewSet):
    """CRUD for CommitteeMeeting + custom actions."""
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = CommitteeMeeting.objects.select_related(
            'committee', 'created_by'
        ).prefetch_related('decisions', 'attendees')

        committee_id = self.request.query_params.get('committee')
        if committee_id:
            qs = qs.filter(committee_id=committee_id)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        if self.request.query_params.get('upcoming') == 'true':
            qs = qs.filter(date__gte=timezone.now(), status='scheduled')

        return qs

    def get_serializer_class(self):
        if self.action == 'list':
            return CommitteeMeetingListSerializer
        return CommitteeMeetingSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """PATCH /api/committee-meetings/{id}/update-status/"""
        meeting = self.get_object()
        new_status = request.data.get('status')
        if new_status:
            meeting.status = new_status
            meeting.save(update_fields=['status', 'updated_at'])
        return Response(CommitteeMeetingSerializer(meeting, context={'request': request}).data)

    @action(detail=True, methods=['patch'], url_path='save-minutes')
    def save_minutes(self, request, pk=None):
        """PATCH /api/committee-meetings/{id}/save-minutes/"""
        meeting = self.get_object()
        meeting.minutes = request.data.get('minutes', '')
        meeting.status = 'completed'
        meeting.save(update_fields=['minutes', 'status', 'updated_at'])
        return Response(CommitteeMeetingSerializer(meeting, context={'request': request}).data)


class MeetingDecisionViewSet(viewsets.ModelViewSet):
    """CRUD for MeetingDecision + custom actions."""
    permission_classes = [IsAuthenticated]
    serializer_class = MeetingDecisionSerializer

    def get_queryset(self):
        qs = MeetingDecision.objects.select_related('meeting__committee', 'assigned_to')

        meeting_id = self.request.query_params.get('meeting')
        if meeting_id:
            qs = qs.filter(meeting_id=meeting_id)

        committee_id = self.request.query_params.get('committee')
        if committee_id:
            qs = qs.filter(meeting__committee_id=committee_id)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        if self.request.query_params.get('assigned_to_me') == 'true':
            qs = qs.filter(assigned_to=self.request.user)

        return qs

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """PATCH /api/meeting-decisions/{id}/update-status/"""
        decision = self.get_object()
        new_status = request.data.get('status')
        notes = request.data.get('notes', '')
        if new_status:
            decision.status = new_status
            if new_status == 'completed':
                decision.completion_date = timezone.now().date()
            if notes:
                decision.notes = notes
            decision.save()
        return Response(self.get_serializer(decision).data)

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """GET /api/meeting-decisions/dashboard/"""
        qs = self.get_queryset()
        today = timezone.now().date()
        return Response({
            'total':       qs.count(),
            'pending':     qs.filter(status='pending').count(),
            'in_progress': qs.filter(status='in_progress').count(),
            'completed':   qs.filter(status='completed').count(),
            'overdue':     qs.filter(
                status__in=['pending', 'in_progress'],
                due_date__lt=today,
            ).count(),
        })
