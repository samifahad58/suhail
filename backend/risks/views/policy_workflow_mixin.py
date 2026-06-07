"""
Policy Workflow Mixin — سهيل GRC Platform

Mixin that adds approval workflow @actions to PolicyDocumentViewSet:
  POST /api/policies/{pk}/submit/            — تقديم للموافقة
  POST /api/policies/{pk}/approve/           — موافقة
  POST /api/policies/{pk}/reject/            — رفض
  POST /api/policies/{pk}/return-for-review/ — إعادة للمراجعة
  POST /api/policies/{pk}/publish/           — نشر وإنشاء إصدار
  GET  /api/policies/{pk}/approval-history/  — سجل الموافقات
"""

from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db import transaction
from django.contrib.auth import get_user_model

from risks.models import (
    PolicyVersion,
    PolicyApproval,
    PolicyApprovalNotification,
)
from risks.serializers import PolicyApprovalSerializer

User = get_user_model()


class PolicyWorkflowMixin:
    """
    Mixin that adds workflow @actions to PolicyDocumentViewSet.
    """

    @action(detail=True, methods=['post'], url_path='submit')
    def submit_for_approval(self, request, pk=None):
        """POST /api/policies/{pk}/submit/ — تقديم السياسة لسلسلة الموافقات"""
        policy = self.get_object()

        if policy.status not in ('draft', 'rejected', 'review'):
            return Response(
                {'error': f'لا يمكن تقديم سياسة بحالة: {policy.get_status_display()}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        approvers = request.data.get('approvers', [])
        if not approvers:
            return Response(
                {'error': 'يجب تحديد الموافقين'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            policy.approvals.all().delete()

            for item in approvers:
                try:
                    approver_user = User.objects.get(id=item['user_id'])
                except (User.DoesNotExist, KeyError):
                    return Response(
                        {'error': f'مستخدم غير موجود: {item.get("user_id")}'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                approval = PolicyApproval.objects.create(
                    policy=policy,
                    approver=approver_user,
                    level=item['level'],
                    status='pending',
                )

                if int(item['level']) == 1:
                    PolicyApprovalNotification.objects.create(
                        approval=approval,
                        recipient=approver_user,
                        message=f'طلب موافقة على سياسة: {policy.title}',
                    )

            policy.status = 'submitted'
            policy.save(update_fields=['status', 'updated_at'])

        return Response({'message': 'تم تقديم السياسة للموافقة', 'status': 'submitted'})

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        """POST /api/policies/{pk}/approve/ — موافقة"""
        policy   = self.get_object()
        user     = request.user
        comments = request.data.get('comments', '')

        approval = policy.approvals.filter(approver=user, status='pending').first()
        if not approval:
            return Response(
                {'error': 'لا يوجد طلب موافقة معلّق لك على هذه السياسة'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            approval.status     = 'approved'
            approval.comments   = comments
            approval.decided_at = timezone.now()
            approval.save()

            next_approval = (
                policy.approvals
                .filter(status='pending', level__gt=approval.level)
                .order_by('level')
                .first()
            )

            if next_approval:
                policy.status = 'under_review'
                policy.save(update_fields=['status', 'updated_at'])
                PolicyApprovalNotification.objects.create(
                    approval=next_approval,
                    recipient=next_approval.approver,
                    message=f'طلب موافقة على سياسة: {policy.title} (المستوى {next_approval.level})',
                )
            else:
                policy.status = 'approved'
                policy.save(update_fields=['status', 'updated_at'])

        return Response({
            'message':       'تمت الموافقة',
            'policy_status': policy.status,
            'next_level':    next_approval.level if next_approval else None,
        })

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        """POST /api/policies/{pk}/reject/ — رفض"""
        policy   = self.get_object()
        user     = request.user
        comments = request.data.get('comments', '').strip()

        if not comments:
            return Response(
                {'error': 'سبب الرفض مطلوب'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        approval = policy.approvals.filter(approver=user, status='pending').first()
        if not approval:
            return Response(
                {'error': 'لا يوجد طلب موافقة معلّق لك على هذه السياسة'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            approval.status     = 'rejected'
            approval.comments   = comments
            approval.decided_at = timezone.now()
            approval.save()

            policy.status = 'rejected'
            policy.save(update_fields=['status', 'updated_at'])

            if policy.created_by:
                PolicyApprovalNotification.objects.create(
                    approval=approval,
                    recipient=policy.created_by,
                    message=f'تم رفض سياسة: {policy.title}. السبب: {comments}',
                )

        return Response({'message': 'تم رفض السياسة', 'policy_status': 'rejected'})

    @action(detail=True, methods=['post'], url_path='return-for-review')
    def return_for_review(self, request, pk=None):
        """POST /api/policies/{pk}/return-for-review/ — إعادة للمراجعة"""
        policy   = self.get_object()
        user     = request.user
        comments = request.data.get('comments', '')

        approval = policy.approvals.filter(approver=user, status='pending').first()
        if not approval:
            return Response(
                {'error': 'لا يوجد طلب موافقة معلّق لك على هذه السياسة'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            approval.status     = 'returned'
            approval.comments   = comments
            approval.decided_at = timezone.now()
            approval.save()

            policy.status = 'draft'
            policy.save(update_fields=['status', 'updated_at'])

        return Response({'message': 'تمت إعادة السياسة للمراجعة', 'policy_status': 'draft'})

    @action(detail=True, methods=['post'], url_path='publish')
    def publish(self, request, pk=None):
        """POST /api/policies/{pk}/publish/ — نشر السياسة المعتمدة وإنشاء إصدار"""
        policy = self.get_object()

        if policy.status != 'approved':
            return Response(
                {'error': f'لا يمكن نشر سياسة بحالة: {policy.get_status_display()}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        change_summary = request.data.get('change_summary', '')

        with transaction.atomic():
            last_version = (
                PolicyVersion.objects.filter(policy=policy)
                .order_by('-published_at')
                .first()
            )
            if last_version:
                try:
                    parts = last_version.version_number.split('.')
                    major = int(parts[0])
                    minor = int(parts[1]) if len(parts) > 1 else 0
                    new_version = f"{major}.{minor + 1}"
                except (ValueError, IndexError):
                    new_version = f"{last_version.version_number}.1"
            else:
                new_version = '1.0'

            snapshot = {'title': policy.title, 'status': policy.status}
            for field in ['description', 'policy_type', 'priority', 'version']:
                val = getattr(policy, field, None)
                if val is not None:
                    snapshot[field] = str(val)

            version = PolicyVersion.objects.create(
                policy=policy,
                version_number=new_version,
                title=policy.title,
                content=getattr(policy, 'description', '') or '',
                file=policy.file_attachment if policy.file_attachment else None,
                change_summary=change_summary,
                published_by=request.user,
                is_current=True,
                snapshot_data=snapshot,
            )

            policy.status       = 'published'
            policy.published_at = timezone.now()
            policy.version      = new_version
            policy.save(update_fields=['status', 'published_at', 'version', 'updated_at'])

        return Response({
            'message': 'تم نشر السياسة',
            'policy_status': 'published',
            'version': new_version,
            'version_id': version.id,
        })

    @action(detail=True, methods=['get'], url_path='approval-history')
    def approval_history(self, request, pk=None):
        """GET /api/policies/{pk}/approval-history/"""
        policy    = self.get_object()
        approvals = policy.approvals.select_related('approver').order_by('level', '-created_at')
        return Response(PolicyApprovalSerializer(approvals, many=True).data)
