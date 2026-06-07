"""Dashboard KPI and Threat Distribution Views — سهيل GRC Platform"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiTypes
from django.db import models as db_models
from django.utils import timezone

from ..models import RiskRegister, TreatmentPlan, Asset, CRMSUser, Notification

# ── Dashboard Summary cache constants ────────────────────────────────────────
DASHBOARD_CACHE_KEY = 'dashboard_summary'
DASHBOARD_CACHE_TIMEOUT = 300  # 5 minutes


def _generate_overdue_notifications(user):
    """Create notifications for treatment plans that are overdue (idempotent)."""
    from datetime import date
    overdue_plans = TreatmentPlan.objects.filter(
        deadline__lt=date.today(),
        status__in=['Open', 'In Progress'],
    ).select_related('risk', 'assigned_to')

    for plan in overdue_plans:
        recipient = plan.assigned_to or user
        Notification.objects.get_or_create(
            recipient=recipient,
            title=f'مهمة معالجة متأخرة: {plan.risk.risk_title}',
            defaults={
                'message': (
                    f'خطة العلاج "{plan.action_item}" تجاوزت موعدها '
                    f'({plan.deadline}). يرجى المراجعة والمعالجة.'
                ),
                'risk': plan.risk,
                'is_read': False,
            }
        )


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class DashboardKPIs(APIView):
    """Aggregate KPIs for comprehensive GRC dashboard"""

    def get(self, request):
        from django.db.models import Count, Q, Avg, Sum

        try:
            _generate_overdue_notifications(request.user)
        except Exception:
            pass

        total_risks = RiskRegister.objects.count()
        # Count by RESIDUAL score, not inherent — the dashboard surfaces
        # "current posture after controls" alongside other risk pages
        # (Threat Landscape, Heatmap residual view, KRI dashboard) which
        # all key off residual_score. Counting by inherent_score here was
        # producing badge mismatches (e.g. dashboard "high=31" while
        # Threat Landscape reported "high=5") because most risks have
        # been at least partially mitigated. Same band thresholds as
        # ThreatDistributionView: ≥16 critical, 10-15 high, 5-9 medium,
        # ≤4 low.
        critical_risks = RiskRegister.objects.filter(residual_score__gte=16).count()
        high_risks = RiskRegister.objects.filter(residual_score__gte=10, residual_score__lte=15).count()
        medium_risks = RiskRegister.objects.filter(residual_score__gte=5, residual_score__lte=9).count()
        low_risks = RiskRegister.objects.filter(residual_score__lte=4).count()

        open_risks = RiskRegister.objects.filter(implementation_status='Open').count()
        in_progress_risks = RiskRegister.objects.filter(implementation_status='In Progress').count()
        closed_risks = RiskRegister.objects.filter(implementation_status='Closed').count()

        today = timezone.now().date()
        overdue_risks = RiskRegister.objects.filter(
            due_date__lt=today,
            implementation_status__in=['Open', 'In Progress']
        ).count()

        total_treatment_plans = TreatmentPlan.objects.count()
        completed_treatment_plans = TreatmentPlan.objects.filter(status='Completed').count()
        overdue_treatment_plans = TreatmentPlan.objects.filter(
            deadline__lt=today,
            status__in=['Open', 'In Progress']
        ).count()

        total_assets = Asset.objects.count()
        critical_assets = Asset.objects.filter(
            db_models.Q(confidentiality__gte=4) |
            db_models.Q(integrity__gte=4) |
            db_models.Q(availability__gte=4)
        ).count()

        total_users = CRMSUser.objects.filter(is_active=True).count()

        recent_risks = RiskRegister.objects.filter(
            created_at__gte=timezone.now() - timezone.timedelta(days=30)
        ).count()

        recent_treatments = TreatmentPlan.objects.filter(id__gte=1).count()

        return Response({
            'risks': {
                'total': total_risks,
                'critical': critical_risks,
                'high': high_risks,
                'medium': medium_risks,
                'low': low_risks,
                'distribution': {
                    'critical': critical_risks,
                    'high': high_risks,
                    'medium': medium_risks,
                    'low': low_risks,
                }
            },
            'status': {
                'open': open_risks,
                'in_progress': in_progress_risks,
                'closed': closed_risks,
                'overdue': overdue_risks,
            },
            'treatments': {
                'total': total_treatment_plans,
                'completed': completed_treatment_plans,
                'pending': total_treatment_plans - completed_treatment_plans,
                'overdue': overdue_treatment_plans,
                'completion_rate': round(
                    (completed_treatment_plans / total_treatment_plans * 100)
                    if total_treatment_plans > 0 else 0, 1
                )
            },
            'assets': {
                'total': total_assets,
                'critical': critical_assets,
                'non_critical': total_assets - critical_assets,
            },
            'users': {
                'total': total_users,
            },
            'recent_activity': {
                'new_risks': recent_risks,
                'new_treatments': recent_treatments,
            },
            'metrics': {
                'average_inherent_score': RiskRegister.objects.aggregate(
                    avg=Avg('inherent_score')
                )['avg'] or 0,
                'average_residual_score': RiskRegister.objects.aggregate(
                    avg=Avg('residual_score')
                )['avg'] or 0,
                'risk_reduction_rate': round(
                    ((total_risks - critical_risks) / total_risks * 100)
                    if total_risks > 0 else 0, 1
                ),
            }
        })


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class ThreatDistributionView(APIView):
    """
    Returns aggregated threat-distribution data grouped by risk_taxonomy.
    Used by the Threat Landscape Visualization frontend page.
    """
    permission_classes = [IsAuthenticated]

    _RECS = {
        'infrastructure': (
            'يُنصح بتوجيه ميزانية الأمن السيبراني لتعزيز حماية البنية التحتية والشبكات، '
            'مع التركيز على نشر أدوات الكشف والاستجابة (EDR) وتفعيل مراكز عمليات الأمن (SOC) '
            'على مدار الساعة.'
        ),
        'application': (
            'يُنصح بتطبيق ممارسات DevSecOps وإجراء اختبارات اختراق دورية للتطبيقات، '
            'مع تفعيل جدران حماية تطبيقات الويب (WAF) ومراجعة كود المصدر بانتظام.'
        ),
        'human': (
            'يُنصح بتكثيف برامج التوعية الأمنية وتطبيق ضوابط إدارة الهوية والوصول (IAM)، '
            'مع تفعيل المصادقة متعددة العوامل (MFA) لجميع المستخدمين والحسابات المُميّزة.'
        ),
        'third': (
            'يُنصح بتطبيق إطار إدارة مخاطر سلسلة التوريد، '
            'وإلزام جميع الموردين بالتزامات أمنية موثقة ومراجعة دورية وفق معايير ISO 27001.'
        ),
        'data': (
            'يُنصح بتعزيز ضوابط حماية البيانات وتشفيرها، '
            'وتطبيق سياسات تصنيف البيانات وضمان الامتثال لمتطلبات الخصوصية PDPL/GDPR.'
        ),
    }

    def _get_rec(self, taxonomy: str) -> str:
        t = (taxonomy or '').lower()
        for key, rec in self._RECS.items():
            if key in t:
                return rec
        return (
            f'يُنصح بمراجعة ضوابط السيطرة الخاصة بمجال "{taxonomy}" '
            'ورفع مستوى الحماية فوراً.'
        )

    @staticmethod
    def _short_name(taxonomy: str) -> str:
        s = (taxonomy or 'غير محدد')
        for suffix in (' Related Risk', ' Cybersecurity Risk', ' Risk'):
            s = s.replace(suffix, '')
        return s.strip()[:22]

    def get(self, request):
        from django.db.models import Count, Avg, Max, Q
        MAX_SCORE = 25.0
        qs = RiskRegister.objects.all()

        stats = (
            qs
            .values('risk_taxonomy')
            .annotate(
                count=Count('id'),
                avg_inherent=Avg('inherent_score'),
                avg_residual=Avg('residual_score'),
                max_residual=Max('residual_score'),
                critical_count=Count('id', filter=Q(residual_score__gte=16)),
                high_count=Count(
                    'id',
                    filter=Q(residual_score__gte=10, residual_score__lt=16),
                ),
            )
            .order_by('-count')
        )

        by_taxonomy = []
        for row in stats:
            tax = row['risk_taxonomy'] or 'غير محدد'
            avg_inh = round(float(row['avg_inherent'] or 0), 1)
            avg_res = round(float(row['avg_residual'] or 0), 1)
            by_taxonomy.append({
                'taxonomy':           tax,
                'short_name':         self._short_name(tax),
                'count':              row['count'],
                'avg_inherent_score': avg_inh,
                'avg_residual_score': avg_res,
                'max_residual_score': row['max_residual'] or 0,
                'critical_count':     row['critical_count'],
                'high_count':         row['high_count'],
            })

        radar_data = [
            {
                'subject':   item['short_name'],
                'full_name': item['taxonomy'],
                'inherent':  round((item['avg_inherent_score'] / MAX_SCORE) * 100, 1),
                'residual':  round((item['avg_residual_score'] / MAX_SCORE) * 100, 1),
                'fullMark':  100,
            }
            for item in by_taxonomy
        ]

        all_risks = list(
            qs.values(
                'id', 'risk_unique_id', 'risk_title',
                'risk_taxonomy',
                'inherent_score', 'residual_score',
                'implementation_status',
                'owner_primary__full_name',
            )
        )
        for r in all_risks:
            r['owner_name'] = r.pop('owner_primary__full_name') or '—'

        hotspot = (
            max(by_taxonomy, key=lambda x: x['avg_residual_score'])
            if by_taxonomy else None
        )

        total_critical = sum(t['critical_count'] for t in by_taxonomy)
        total_high     = sum(t['high_count']     for t in by_taxonomy)

        return Response({
            'by_taxonomy':          by_taxonomy,
            'radar_data':           radar_data,
            'all_risks':            all_risks,
            'total_risks':          len(all_risks),
            'total_critical':       total_critical,
            'total_high':           total_high,
            'hotspot_taxonomy':     hotspot['taxonomy']           if hotspot else None,
            'hotspot_short_name':   hotspot['short_name']         if hotspot else None,
            'hotspot_avg_residual': hotspot['avg_residual_score'] if hotspot else 0,
            'executive_summary':    self._build_summary(by_taxonomy, hotspot),
        })

    def _build_summary(self, by_taxonomy, hotspot) -> str:
        if not by_taxonomy:
            return 'لا توجد بيانات كافية لإصدار توصية في الوقت الحالي.'
        if not hotspot:
            return (
                'يتوزع خطر المؤسسة بشكل متوازن عبر جميع المجالات '
                'دون وجود نقطة ساخنة واضحة.'
            )

        hot_name = hotspot['taxonomy']
        score    = hotspot['avg_residual_score']
        rec      = self._get_rec(hot_name)

        most_common = max(by_taxonomy, key=lambda x: x['count'])
        parts = [
            f'يكشف تحليل المشهد التهديدي أن مجال «{hot_name}» '
            f'يُشكّل النقطة الساخنة الأعلى خطورة '
            f'بمتوسط درجة مخاطرة متبقية {score} من أصل 25.',
        ]
        if most_common['taxonomy'] != hotspot['taxonomy']:
            parts.append(
                f'أكثر المجالات كثافةً من حيث عدد المخاطر هو '
                f'«{most_common["taxonomy"]}» '
                f'بـ {most_common["count"]} مخاطر مُسجَّلة.'
            )
        parts.append(f'التوصية: {rec}')
        return ' '.join(parts)


@extend_schema(request=None, responses={200: OpenApiTypes.OBJECT})
class DashboardCacheInvalidateView(APIView):
    """
    POST /api/dashboard/invalidate-cache/

    Admin-only endpoint to manually clear the dashboard summary cache.
    Useful after bulk data imports or migrations.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not request.user.is_staff:
            return Response(
                {'detail': 'Admin access required.'},
                status=403,
            )
        from django.core.cache import cache
        cache.delete(DASHBOARD_CACHE_KEY)
        return Response({'detail': 'Dashboard cache cleared.'})
