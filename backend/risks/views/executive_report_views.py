"""Executive Report View — سهيل GRC Platform. Aggregation endpoint for the Executive Report Builder page."""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiTypes
from django.utils import timezone


# ──────────────────────────────────────────────────────────────────────────────
# GRC-018  Executive Report Builder — single aggregation endpoint
# ──────────────────────────────────────────────────────────────────────────────
@extend_schema(responses={200: OpenApiTypes.OBJECT})
class ExecutiveReportView(APIView):
    """
    GET /api/executive-report/?report_type=all&period=quarterly
    Returns structured JSON used by the front-end Executive Report Builder
    to render a preview and export a PDF.
    """
    permission_classes = [IsAuthenticated]

    # ── helpers ───────────────────────────────────────────────────────────
    @staticmethod
    def _level_label(score):
        if score is None:
            return 'N/A'
        if score >= 20:
            return 'Critical'
        if score >= 16:
            return 'High'
        if score >= 10:
            return 'Medium'
        if score >= 5:
            return 'Low'
        return 'Very Low'

    @staticmethod
    def _period_label(period, today):
        import math
        q = math.ceil(today.month / 3)
        if period == 'quarterly':
            return f'Q{q}-{today.year}'
        if period == 'annual':
            return str(today.year)
        return today.strftime('%B %Y')

    @staticmethod
    def _generate_executive_summary_text(data):
        """Auto-generate bilingual executive summary paragraph from aggregated data."""
        es = data.get('executive_summary', {})
        total_risks    = es.get('total_risks', 0)
        critical       = es.get('critical_risks', 0)
        high           = es.get('high_risks', 0)
        compliance_pct = es.get('compliance_score_pct', 0)
        treatment_pct  = es.get('treatment_completion_pct', 0)
        overdue        = es.get('overdue_risks', 0)
        active_policies = es.get('active_policies', 0)

        # Risk severity phrasing
        if critical > 3:
            risk_ar = 'تتطلب تدخلاً عاجلاً'
            risk_en = 'requiring urgent intervention'
        elif critical > 0:
            risk_ar = 'تستوجب المتابعة المستمرة'
            risk_en = 'requiring continuous monitoring'
        else:
            risk_ar = 'في حالة مقبولة'
            risk_en = 'in acceptable condition'

        compliance_ar = 'يحتاج إلى تحسين' if compliance_pct < 80 else 'يُعدّ مستوى جيداً'
        compliance_en = 'needs further improvement' if compliance_pct < 80 else 'represents a satisfactory level'

        overdue_ar = f' وتوجد {overdue} مهمة متأخرة تستدعي الاهتمام الفوري.' if overdue > 0 else ''
        overdue_en = f' There are {overdue} overdue tasks requiring immediate attention.' if overdue > 0 else ''

        summary_ar = (
            f'يُقدّم هذا التقرير نظرة شاملة على حالة الحوكمة وإدارة المخاطر والامتثال في المنظمة. '
            f'يبلغ إجمالي المخاطر المسجلة {total_risks} خطراً، منها {critical} حرجة و{high} عالية المستوى، {risk_ar}. '
            f'بلغت نسبة الامتثال الإجمالية {compliance_pct}%، وهو ما {compliance_ar}. '
            f'تشير مؤشرات المعالجة إلى إنجاز {treatment_pct}% من خطط المعالجة.{overdue_ar} '
            f'يبلغ عدد السياسات النشطة حالياً {active_policies} سياسة.'
        )

        summary_en = (
            f'This report provides a comprehensive overview of the organization\'s governance, risk management, and compliance status. '
            f'There are {total_risks} registered risks, including {critical} critical and {high} high-level, {risk_en}. '
            f'The overall compliance rate stands at {compliance_pct}%, which {compliance_en}. '
            f'Treatment indicators show {treatment_pct}% of treatment plans completed.{overdue_en} '
            f'The organization currently has {active_policies} active policies.'
        )

        return {'ar': summary_ar, 'en': summary_en}

    # ── main handler ─────────────────────────────────────────────────────
    def get(self, request):
        from django.core.cache import cache
        from django.conf import settings
        from django.db.models import Count, Q, Avg
        from ..models import (
            RiskRegister, TreatmentPlan, ComplianceControl,
            PolicyDocument, AuditLog, RiskSnapshot, Department, CRMSUser,
        )
        from ..compliance_math import calculate_compliance_rate

        report_type   = request.query_params.get('report_type', 'all')
        period        = request.query_params.get('period', 'quarterly')
        department_id = request.query_params.get('department') or None

        today = timezone.now().date()

        # ── Check cache (skip cache when department filter is active) ─────
        cache_key   = f'exec_report:{report_type}:{period}'
        cached_data = None if department_id else cache.get(cache_key)

        if cached_data is not None:
            cached_data['meta']['generated_at'] = timezone.now().isoformat()
            cached_data['meta']['generated_by'] = (
                request.user.full_name if hasattr(request.user, 'full_name')
                else str(request.user)
            )
            return Response(cached_data)

        # ── Build fresh data ─────────────────────────────────────────────
        days_map   = {'monthly': 30, 'quarterly': 90, 'annual': 365}
        start_date = today - timezone.timedelta(days=days_map.get(period, 90))

        dept_label = ''
        if department_id:
            try:
                dept_label = Department.objects.get(pk=department_id).name
            except Department.DoesNotExist:
                pass

        data = {
            'meta': {
                'report_type':   report_type,
                'period':        period,
                'period_label':  self._period_label(period, today),
                'generated_at':  timezone.now().isoformat(),
                'generated_by':  request.user.full_name if hasattr(request.user, 'full_name') else str(request.user),
                'department_id':    department_id,
                'department_name':  dept_label,
            },
        }

        # ── Executive Summary (always included) ──────────────────────────
        all_risks = RiskRegister.objects.all()
        if department_id:
            all_risks = all_risks.filter(owner_primary__department_id=department_id)
        total = all_risks.count()
        critical = all_risks.filter(inherent_score__gte=20).count()
        high = all_risks.filter(inherent_score__gte=16, inherent_score__lt=20).count()
        medium = all_risks.filter(inherent_score__gte=10, inherent_score__lt=16).count()
        low = all_risks.filter(inherent_score__lt=10).count()

        overdue = all_risks.filter(due_date__lt=today, implementation_status__in=['Open', 'In Progress']).count()
        created_in_period = all_risks.filter(created_at__date__gte=start_date).count()
        closed_in_period = all_risks.filter(
            implementation_status__in=['Closed', 'Treated', 'Accepted'],
            updated_at__date__gte=start_date,
        ).count()

        avgs = all_risks.aggregate(avg_inh=Avg('inherent_score'), avg_res=Avg('residual_score'))
        avg_inh = round(avgs['avg_inh'] or 0, 1)
        avg_res = round(avgs['avg_res'] or 0, 1)
        risk_reduction = round(((avg_inh - avg_res) / avg_inh * 100) if avg_inh else 0, 1)

        tp_total = TreatmentPlan.objects.count()
        tp_done = TreatmentPlan.objects.filter(status='Completed').count()
        treatment_pct = round((tp_done / tp_total * 100) if tp_total else 0, 1)

        cc_applicable = ComplianceControl.objects.filter(is_applicable=True)
        cc_compliant     = cc_applicable.filter(compliance_status='compliant').count()
        cc_partial       = cc_applicable.filter(compliance_status='partial').count()
        cc_not_compliant = cc_applicable.filter(compliance_status='not_compliant').count()
        _rate = calculate_compliance_rate(
            compliant=cc_compliant, partial=cc_partial, non_compliant=cc_not_compliant,
        )
        compliance_pct = round(_rate, 1) if _rate is not None else 0.0

        policies_qs = PolicyDocument.objects.all()
        active_policies = policies_qs.filter(status__in=['published', 'approved']).count()
        policy_avg = policies_qs.filter(compliance_score__isnull=False).aggregate(avg=Avg('compliance_score'))
        policy_pct = round(policy_avg['avg'] or 0, 1)

        data['executive_summary'] = {
            'total_risks': total,
            'critical_risks': critical,
            'high_risks': high,
            'medium_risks': medium,
            'low_risks': low,
            'overdue_risks': overdue,
            'risks_created_in_period': created_in_period,
            'risks_closed_in_period': closed_in_period,
            'avg_inherent_score': avg_inh,
            'avg_residual_score': avg_res,
            'overall_risk_reduction_pct': risk_reduction,
            'compliance_score_pct': compliance_pct,
            'treatment_completion_pct': treatment_pct,
            'policy_compliance_pct': policy_pct,
            'active_policies': active_policies,
        }

        # ── Risk Section ─────────────────────────────────────────────────
        if report_type in ('risk', 'all'):
            status_dist = {}
            for entry in all_risks.values('implementation_status').annotate(c=Count('id')):
                status_dist[entry['implementation_status'] or 'Unknown'] = entry['c']

            strategy_dist = {}
            for entry in all_risks.values('treatment_strategy').annotate(c=Count('id')):
                strategy_dist[entry['treatment_strategy'] or 'Unknown'] = entry['c']

            top5 = all_risks.select_related(
                'owner_primary', 'inherent_likelihood', 'inherent_impact',
                'residual_likelihood', 'residual_impact',
            ).order_by('-inherent_score')[:5]
            top5_list = []
            for r in top5:
                top5_list.append({
                    'risk_id': r.risk_id or r.risk_unique_id or f'R-{r.id}',
                    'risk_title': r.risk_title,
                    'inherent_score': r.inherent_score,
                    'residual_score': r.residual_score,
                    'inherent_level': self._level_label(r.inherent_score),
                    'residual_level': self._level_label(r.residual_score),
                    'likelihood': r.inherent_likelihood_id,
                    'impact': r.inherent_impact_id,
                    'owner_name': r.owner_primary.full_name if r.owner_primary else 'Unassigned',
                    'status': r.implementation_status or 'N/A',
                    'treatment_strategy': r.treatment_strategy or 'N/A',
                    'due_date': str(r.due_date) if r.due_date else None,
                })

            heatmap_qs = (
                all_risks
                .values('inherent_likelihood_id', 'inherent_impact_id')
                .annotate(count=Count('id'))
            )
            heatmap_map = {(h['inherent_likelihood_id'], h['inherent_impact_id']): h['count'] for h in heatmap_qs}
            heatmap = [
                {'likelihood': li, 'impact': im, 'count': heatmap_map.get((li, im), 0)}
                for li in range(1, 6) for im in range(1, 6)
            ]

            tp_pending = TreatmentPlan.objects.filter(status='Pending').count()
            tp_ip = TreatmentPlan.objects.filter(status='In Progress').count()
            tp_overdue = TreatmentPlan.objects.filter(deadline__lt=today, status__in=['Pending', 'In Progress']).count()

            snapshots = list(
                RiskSnapshot.objects.order_by('-snapshot_date').values(
                    'period_name', 'total_risks', 'critical_risks', 'snapshot_date',
                )[:6]
            )

            data['risk_section'] = {
                'distribution_by_level': {'critical': critical, 'high': high, 'medium': medium, 'low': low},
                'distribution_by_status': status_dist,
                'distribution_by_strategy': strategy_dist,
                'top_5_risks': top5_list,
                'heatmap_data': heatmap,
                'treatment_summary': {
                    'total': tp_total, 'completed': tp_done,
                    'pending': tp_pending, 'in_progress': tp_ip,
                    'overdue': tp_overdue,
                    'completion_rate_pct': treatment_pct,
                },
                'trend_data': snapshots,
            }

        # ── Compliance Section ───────────────────────────────────────────
        # Sourced entirely from ComplianceControl (canonical, all 11 frameworks).
        # NA exclusion: rows with is_applicable=False are excluded from both
        # numerator and denominator — matches calculate_compliance_rate.
        if report_type in ('compliance', 'all'):
            fw_stats = (
                ComplianceControl.objects
                .filter(framework__is_active=True, is_applicable=True)
                .values('framework_id', 'framework__name', 'framework__framework_type')
                .annotate(
                    total=Count('id'),
                    compliant=Count('id', filter=Q(compliance_status='compliant')),
                    partial=Count('id', filter=Q(compliance_status='partial')),
                    not_compliant=Count('id', filter=Q(compliance_status='not_compliant')),
                )
            )
            frameworks = []
            for fs in fw_stats:
                imp = fs['compliant']
                par = fs['partial']
                nc  = fs['not_compliant']
                _r = calculate_compliance_rate(compliant=imp, partial=par, non_compliant=nc)
                pct = _r if _r is not None else 0.0
                frameworks.append({
                    'name': fs['framework__name'], 'framework_type': fs['framework__framework_type'],
                    'total_controls': fs['total'], 'implemented': imp,
                    'partial': par, 'planned': nc, 'not_applicable': 0,
                    'compliance_pct': pct,
                })

            by_domain = []
            domain_qs = (
                ComplianceControl.objects.filter(is_applicable=True)
                .values('subdomain__domain__name_en')
                .annotate(
                    total=Count('id'),
                    implemented=Count('id', filter=Q(compliance_status='compliant')),
                )
                .order_by('implemented')
            )
            for d in domain_qs:
                pct = round((d['implemented'] / d['total'] * 100) if d['total'] else 0, 1)
                by_domain.append({
                    'domain': d['subdomain__domain__name_en'] or 'Uncategorized',
                    'total': d['total'],
                    'implemented': d['implemented'],
                    'compliance_pct': pct,
                })

            data['compliance_section'] = {
                'frameworks': frameworks,
                'overall_compliance_pct': compliance_pct,
                'by_domain': by_domain,
            }

        # ── Audit Section ────────────────────────────────────────────────
        if report_type in ('audit', 'all'):
            audit_qs = AuditLog.objects.all()
            total_events = audit_qs.count()
            period_events = audit_qs.filter(timestamp__date__gte=start_date).count()

            by_action = {}
            for e in audit_qs.values('action_type').annotate(c=Count('id')):
                by_action[e['action_type']] = e['c']
            by_object = {}
            for e in audit_qs.values('object_type').annotate(c=Count('id')):
                by_object[e['object_type']] = e['c']

            recent = list(
                audit_qs.filter(
                    action_type__in=['create', 'delete', 'approve', 'reject', 'status_change'],
                ).select_related('user').order_by('-timestamp')[:10].values(
                    'action_type', 'object_type', 'object_name', 'timestamp',
                    'user__full_name',
                )
            )
            for r in recent:
                r['timestamp'] = r['timestamp'].isoformat() if r.get('timestamp') else None
                r['user'] = r.pop('user__full_name', 'System')

            data['audit_section'] = {
                'total_audit_events': total_events,
                'events_in_period': period_events,
                'by_action_type': by_action,
                'by_object_type': by_object,
                'recent_significant_events': recent,
            }

        # ── Governance Section ───────────────────────────────────────────
        if report_type in ('governance', 'all'):
            by_status = {}
            for e in policies_qs.values('status').annotate(c=Count('id')):
                by_status[e['status']] = e['c']
            by_type = {}
            for e in policies_qs.values('policy_type').annotate(c=Count('id')):
                by_type[e['policy_type']] = e['c']

            expired = policies_qs.filter(expiry_date__lt=today).count()
            under_review = policies_qs.filter(status='review').count()

            upcoming = list(
                policies_qs.filter(
                    next_review_date__gt=today,
                    next_review_date__lte=today + timezone.timedelta(days=90),
                ).select_related('owner').values(
                    'title', 'status', 'next_review_date', 'compliance_score',
                    'owner__full_name',
                )
            )
            for u in upcoming:
                u['owner_name'] = u.pop('owner__full_name', 'Unassigned')
                u['next_review_date'] = str(u['next_review_date']) if u.get('next_review_date') else None

            policy_list = list(
                policies_qs.select_related('owner').values(
                    'title', 'status', 'policy_type', 'priority',
                    'next_review_date', 'expiry_date', 'compliance_score',
                    'implementation_status', 'owner__full_name',
                )
            )
            for p in policy_list:
                p['owner_name'] = p.pop('owner__full_name', 'Unassigned')
                p['next_review_date'] = str(p['next_review_date']) if p.get('next_review_date') else None
                p['expiry_date'] = str(p['expiry_date']) if p.get('expiry_date') else None

            dept_count = Department.objects.count()
            user_count = CRMSUser.objects.filter(is_active=True).count()
            by_role = {}
            for e in CRMSUser.objects.filter(is_active=True).values('role').annotate(c=Count('id')):
                by_role[e['role']] = e['c']

            data['governance_section'] = {
                'policies': {
                    'total': policies_qs.count(),
                    'by_status': by_status,
                    'by_type': by_type,
                    'active_count': active_policies,
                    'expired_count': expired,
                    'under_review_count': under_review,
                    'upcoming_reviews': upcoming,
                    'list': policy_list,
                },
                'org_summary': {
                    'total_departments': dept_count,
                    'total_active_users': user_count,
                    'users_by_role': by_role,
                },
            }

        # ── Auto-generated executive summary text ────────────────────────
        data['executive_summary_text'] = self._generate_executive_summary_text(data)

        # ── Store in cache (skip when department filter applied) ──────────
        if not department_id:
            timeout = getattr(settings, 'EXECUTIVE_REPORT_CACHE_TIMEOUT', 900)
            cache.set(cache_key, data, timeout)

        return Response(data)
