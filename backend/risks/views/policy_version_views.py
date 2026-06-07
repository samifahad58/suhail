"""
Policy Version and Acknowledgment Views — سهيل GRC Platform
GET  /api/policy-versions/?policy={id}  — list versions of a policy
GET  /api/policy-versions/{id}/          — single version
POST /api/policy-versions/{id}/restore/  — restore policy to this version
GET  /api/policy-versions/compare/?version_a=&version_b=
GET  /api/policy-acknowledgments/        — all acknowledgments
POST /api/policy-acknowledgments/send-requests/
POST /api/policy-acknowledgments/{id}/acknowledge/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db import transaction
from django.contrib.auth import get_user_model

from risks.models import PolicyDocument, PolicyVersion, PolicyAcknowledgment
from risks.serializers import PolicyVersionSerializer, PolicyAcknowledgmentSerializer
from .policy_workflow_mixin import PolicyWorkflowMixin  # noqa: F401

User = get_user_model()


# ── Helper ─────────────────────────────────────────────────────────────────────

def _next_version_number(policy):
    """Calculate the next version number for a policy."""
    last = PolicyVersion.objects.filter(policy=policy).order_by('-published_at').first()
    if last:
        try:
            parts = last.version_number.split('.')
            return f"{int(parts[0])}.{int(parts[1]) + 1}"
        except (ValueError, IndexError):
            return '1.0'
    return '1.0'


# ── PolicyVersionViewSet ───────────────────────────────────────────────────────

class PolicyVersionViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET  /api/policy-versions/?policy={id}  — list versions of a policy
    GET  /api/policy-versions/{id}/          — single version
    POST /api/policy-versions/{id}/restore/  — restore policy to this version
    GET  /api/policy-versions/compare/?version_a=&version_b=
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PolicyVersionSerializer

    def get_queryset(self):
        qs = PolicyVersion.objects.select_related('published_by', 'policy')
        policy_id = self.request.query_params.get('policy')
        if policy_id:
            qs = qs.filter(policy_id=policy_id)
        return qs

    @action(detail=True, methods=['post'], url_path='restore')
    def restore(self, request, pk=None):
        """إعادة السياسة لإصدار سابق — ينشئ إصدار جديد لتوثيق الاستعادة"""
        version = self.get_object()
        policy  = version.policy
        snapshot = version.snapshot_data or {}

        with transaction.atomic():
            # Restore fields from snapshot
            if snapshot.get('title'):
                policy.title = snapshot['title']
            for field in ['description', 'policy_type', 'priority']:
                if field in snapshot and hasattr(policy, field):
                    setattr(policy, field, snapshot[field])

            # Set back to draft so it goes through approval again
            policy.status = 'draft'
            policy.save()

            # Create a restore-record version
            new_version_number = _next_version_number(policy)
            PolicyVersion.objects.create(
                policy=policy,
                version_number=new_version_number,
                title=policy.title,
                content=getattr(policy, 'description', '') or '',
                change_summary=f'استعادة من الإصدار {version.version_number}',
                published_by=request.user,
                is_current=True,
                snapshot_data=snapshot,
            )

            policy.version = new_version_number
            policy.save(update_fields=['version'])

        return Response({
            'message': f'تم استعادة الإصدار {version.version_number}',
            'new_version': new_version_number,
        })

    @action(detail=False, methods=['get'], url_path='compare')
    def compare(self, request):
        """مقارنة بين إصدارين: ?version_a=1&version_b=2"""
        va_id = request.query_params.get('version_a')
        vb_id = request.query_params.get('version_b')

        if not va_id or not vb_id:
            return Response(
                {'error': 'يجب تحديد version_a و version_b'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            va = PolicyVersion.objects.get(pk=va_id)
            vb = PolicyVersion.objects.get(pk=vb_id)
        except PolicyVersion.DoesNotExist:
            return Response({'error': 'إصدار غير موجود'}, status=status.HTTP_404_NOT_FOUND)

        differences = {}
        for field in ['title', 'content']:
            val_a = getattr(va, field, '') or ''
            val_b = getattr(vb, field, '') or ''
            if val_a != val_b:
                differences[field] = {'old': val_a, 'new': val_b}

        snap_a = va.snapshot_data or {}
        snap_b = vb.snapshot_data or {}
        for key in set(list(snap_a.keys()) + list(snap_b.keys())):
            if key not in ('title', 'content') and snap_a.get(key) != snap_b.get(key):
                differences[key] = {'old': snap_a.get(key, ''), 'new': snap_b.get(key, '')}

        return Response({
            'version_a': PolicyVersionSerializer(va).data,
            'version_b': PolicyVersionSerializer(vb).data,
            'differences': differences,
        })


# ── PolicyAcknowledgmentViewSet ────────────────────────────────────────────────

class PolicyAcknowledgmentViewSet(viewsets.ModelViewSet):
    """
    إدارة إقرارات السياسات
    GET  /api/policy-acknowledgments/                 — كل الإقرارات
    GET  /api/policy-acknowledgments/?policy={id}     — إقرارات سياسة محددة
    GET  /api/policy-acknowledgments/my-pending/      — إقرارات المستخدم المعلقة
    POST /api/policy-acknowledgments/send-requests/   — إرسال طلبات إقرار
    POST /api/policy-acknowledgments/{id}/acknowledge/— إقرار
    POST /api/policy-acknowledgments/send-reminders/  — إرسال تذكيرات
    GET  /api/policy-acknowledgments/stats/?policy={id} — إحصائيات
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PolicyAcknowledgmentSerializer
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_queryset(self):
        qs = PolicyAcknowledgment.objects.select_related('policy', 'user', 'requested_by')

        policy_id = self.request.query_params.get('policy')
        if policy_id:
            qs = qs.filter(policy_id=policy_id)

        user_id = self.request.query_params.get('user')
        if user_id:
            qs = qs.filter(user_id=user_id)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs

    @action(detail=False, methods=['get'], url_path='my-pending')
    def my_pending(self, request):
        """السياسات المطلوب إقرارها من المستخدم الحالي"""
        pending = PolicyAcknowledgment.objects.filter(
            user=request.user, status='pending'
        ).select_related('policy')
        serializer = self.get_serializer(pending, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='send-requests')
    def send_requests(self, request):
        """
        إرسال طلبات إقرار لمجموعة مستخدمين
        Body: { "policy_id": 1, "user_ids": [2,3,4,5,6], "due_date": "2026-04-01" }
        """
        policy_id = request.data.get('policy_id')
        user_ids = request.data.get('user_ids', [])
        due_date = request.data.get('due_date')

        if not policy_id or not user_ids:
            return Response(
                {'error': 'policy_id و user_ids مطلوبة'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            policy = PolicyDocument.objects.get(pk=policy_id)
        except PolicyDocument.DoesNotExist:
            return Response(
                {'error': 'السياسة غير موجودة'},
                status=status.HTTP_404_NOT_FOUND,
            )

        current_version = policy.version or '1.0'

        created = 0
        skipped = 0
        for uid in user_ids:
            try:
                user = User.objects.get(pk=uid)
                _, was_created = PolicyAcknowledgment.objects.get_or_create(
                    policy=policy,
                    user=user,
                    version=current_version,
                    defaults={
                        'status': 'pending',
                        'requested_by': request.user,
                        'due_date': due_date,
                    },
                )
                if was_created:
                    created += 1
                else:
                    skipped += 1
            except User.DoesNotExist:
                skipped += 1

        return Response({
            'message': f'تم إرسال {created} طلب إقرار',
            'created': created,
            'skipped': skipped,
        })

    @action(detail=True, methods=['post'], url_path='acknowledge')
    def acknowledge(self, request, pk=None):
        """إقرار المستخدم بقراءة السياسة"""
        ack = self.get_object()

        if ack.user != request.user:
            return Response(
                {'error': 'لا يمكنك الإقرار نيابة عن مستخدم آخر'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if ack.status == 'acknowledged':
            return Response(
                {'error': 'تم الإقرار مسبقاً'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ack.status = 'acknowledged'
        ack.acknowledged_at = timezone.now()
        ack.notes = request.data.get('notes', '')
        ack.save(update_fields=['status', 'acknowledged_at', 'notes'])

        serializer = self.get_serializer(ack)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='send-reminders')
    def send_reminders(self, request):
        """إرسال تذكيرات للمتأخرين"""
        policy_id = request.data.get('policy_id')

        overdue = PolicyAcknowledgment.objects.filter(
            status='pending',
            reminder_sent=False,
        )
        if policy_id:
            overdue = overdue.filter(policy_id=policy_id)

        count = overdue.count()
        overdue.update(reminder_sent=True)

        return Response({
            'message': f'تم إرسال {count} تذكير',
            'reminders_sent': count,
        })

    @action(detail=False, methods=['get'], url_path='stats')
    def stats(self, request):
        """إحصائيات الإقرار لسياسة محددة"""
        policy_id = request.query_params.get('policy')
        if not policy_id:
            return Response(
                {'error': 'policy parameter مطلوب'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        acks = PolicyAcknowledgment.objects.filter(policy_id=policy_id)
        total = acks.count()
        acknowledged = acks.filter(status='acknowledged').count()
        pending = acks.filter(status='pending').count()
        overdue = acks.filter(
            status='pending', due_date__lt=timezone.now().date()
        ).count()
        rate = (acknowledged / total * 100) if total > 0 else 0

        return Response({
            'total_requested': total,
            'acknowledged': acknowledged,
            'pending': pending,
            'overdue': overdue,
            'acknowledgment_rate': round(rate, 1),
        })

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """
        GET /api/policy-acknowledgments/dashboard/
        Global acknowledgment statistics for admin dashboard.
        """
        from risks.models import Department

        total_users = User.objects.filter(is_active=True).count()

        # By policy — only published policies
        by_policy = []
        for policy in PolicyDocument.objects.filter(status='published').order_by('title'):
            acks = PolicyAcknowledgment.objects.filter(policy=policy)
            acknowledged = acks.filter(status='acknowledged').count()
            pending = acks.filter(status='pending').count()
            overdue = acks.filter(
                status='pending', due_date__lt=timezone.now().date()
            ).count()
            total_requested = acks.count()
            rate = round(acknowledged / total_requested * 100) if total_requested > 0 else 0
            by_policy.append({
                'policy_id': policy.id,
                'policy_title': policy.title,
                'total_requested': total_requested,
                'acknowledged': acknowledged,
                'pending': pending,
                'overdue': overdue,
                'rate': rate,
            })

        # By department
        by_department = []
        for dept in Department.objects.all().order_by('name'):
            dept_users = User.objects.filter(department=dept, is_active=True)
            dept_user_count = dept_users.count()
            if dept_user_count == 0:
                continue
            dept_user_ids = dept_users.values_list('id', flat=True)
            acknowledged_users = PolicyAcknowledgment.objects.filter(
                user_id__in=dept_user_ids, status='acknowledged'
            ).values('user').distinct().count()
            pending_acks = PolicyAcknowledgment.objects.filter(
                user_id__in=dept_user_ids, status='pending'
            ).count()
            total_acks = PolicyAcknowledgment.objects.filter(
                user_id__in=dept_user_ids
            ).count()
            rate = round(acknowledged_users / dept_user_count * 100) if dept_user_count > 0 else 0
            by_department.append({
                'department_id': dept.id,
                'department_name': dept.name,
                'total_users': dept_user_count,
                'acknowledged_users': acknowledged_users,
                'pending_acks': pending_acks,
                'rate': rate,
            })

        # Overdue acknowledgments (pending + past due_date)
        overdue_acks = PolicyAcknowledgment.objects.filter(
            status='pending', due_date__lt=timezone.now().date()
        ).select_related('user', 'user__department', 'policy').order_by('due_date')[:50]

        overdue_list = [{
            'ack_id': a.id,
            'user_id': a.user_id,
            'full_name': getattr(a.user, 'full_name', None) or a.user.get_full_name() or a.user.username,
            'department': getattr(getattr(a.user, 'department', None), 'name', '—'),
            'email': a.user.email,
            'policy_title': a.policy.title,
            'due_date': str(a.due_date) if a.due_date else None,
        } for a in overdue_acks]

        # Global totals
        total_acks = PolicyAcknowledgment.objects.count()
        total_acknowledged = PolicyAcknowledgment.objects.filter(status='acknowledged').count()
        total_pending = PolicyAcknowledgment.objects.filter(status='pending').count()
        overall_rate = round(total_acknowledged / total_acks * 100) if total_acks > 0 else 0
        published_policies = len(by_policy)

        return Response({
            'total_users': total_users,
            'published_policies': published_policies,
            'total_acks': total_acks,
            'total_acknowledged': total_acknowledged,
            'total_pending': total_pending,
            'overall_rate': overall_rate,
            'overdue_count': len(overdue_list),
            'by_policy': by_policy,
            'by_department': by_department,
            'overdue_list': overdue_list,
        })

    @action(detail=False, methods=['get'], url_path='sent-by-me')
    def sent_by_me(self, request):
        """طلبات الإقرار اللي أرسلها المستخدم الحالي"""
        acks = PolicyAcknowledgment.objects.filter(
            requested_by=request.user
        ).select_related('policy', 'user', 'requested_by').order_by('-requested_at')

        policy_id = request.query_params.get('policy')
        if policy_id:
            acks = acks.filter(policy_id=policy_id)

        status_filter = request.query_params.get('status')
        if status_filter:
            acks = acks.filter(status=status_filter)

        page = self.paginate_queryset(acks)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(acks, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_request(self, request, pk=None):
        """إلغاء طلب إقرار معلّق"""
        ack = self.get_object()

        if ack.requested_by != request.user and not request.user.is_staff:
            return Response(
                {'error': 'غير مصرح — فقط المرسل أو مدير النظام يمكنه الإلغاء'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if ack.status != 'pending':
            return Response(
                {'error': 'لا يمكن إلغاء طلب تم الإقرار عليه بالفعل'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ack.delete()
        return Response({'message': 'تم إلغاء الطلب بنجاح'})

    @action(detail=True, methods=['patch'], url_path='extend-deadline')
    def extend_deadline(self, request, pk=None):
        """تمديد الموعد النهائي لطلب إقرار"""
        ack = self.get_object()
        new_date = request.data.get('due_date')

        if not new_date:
            return Response(
                {'error': 'حقل due_date مطلوب'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ack.due_date = new_date
        ack.save(update_fields=['due_date'])
        serializer = self.get_serializer(ack)
        return Response(serializer.data)
