"""Dashboard Summary View — سهيل GRC Platform. Comprehensive summary endpoint with Redis cache support."""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiTypes
from django.utils import timezone

from ..models import RiskRegister, TreatmentPlan, Asset, Notification

# ── Dashboard Summary cache constants ────────────────────────────────────────
DASHBOARD_CACHE_KEY = 'dashboard_summary'
DASHBOARD_CACHE_TIMEOUT = 300  # 5 minutes


# ──────────────────────────────────────────────────────────────────────────────
# T-605  Dashboard Summary — single aggregation endpoint with 5-min cache
# ──────────────────────────────────────────────────────────────────────────────
@extend_schema(responses={200: OpenApiTypes.OBJECT})
class DashboardSummaryView(APIView):
    """
    GET /api/dashboard/summary/

    Returns all KPIs needed by DashboardPage in a single cached request.
    Cache TTL: 5 minutes (DASHBOARD_CACHE_TIMEOUT).
    Notifications are fetched live per-user (not cached).
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.core.cache import cache
        from django.db.models import Count, Avg

        # ── Serve from cache when available ──────────────────────────────
        cached = cache.get(DASHBOARD_CACHE_KEY)
        if cached is not None:
            result = dict(cached)
            result['notifications'] = {
                'unread': Notification.objects.filter(
                    recipient=request.user, is_read=False
                ).count()
            }
            return Response(result)

        today = timezone.now().date()

        # ── Risks ─────────────────────────────────────────────────────────
        risks_qs = RiskRegister.objects.all()
        total_risks = risks_qs.count()

        # Severity buckets by RESIDUAL score — aligns the dashboard KPI cards
        # with Threat Landscape, Heatmap residual view, and the KRI/Trend
        # dashboards (all of which key off residual). Counting by inherent
        # here had been producing visible discrepancies on screen — e.g.
        # dashboard "High Risks = 31" while Threat Landscape simultaneously
        # reported "high = 5" — because most risks have been at least
        # partially mitigated. The `by_residual` distribution below
        # already used residual; this just makes the headline scalars
        # consistent with it.
        high_risks = risks_qs.filter(residual_score__gte=10).count()
        moderate_risks = risks_qs.filter(
            residual_score__gte=5, residual_score__lt=10
        ).count()
        low_risks = risks_qs.filter(residual_score__lt=5).count()

        # Treated/closed risks (implementation_status carries the full workflow).
        # implementation_status is a free-text CharField (no enforced choices),
        # so the demo seeders + UI both write 'Completed' for finished risks.
        # Counting only the canonical labels left "Treated Risks: 0" on the
        # dashboard even with 15 completed plans + 5 completed risks.
        TREATED_STATES = ['Treated', 'Closed', 'Accepted', 'Completed']
        treated_qs = risks_qs.filter(implementation_status__in=TREATED_STATES)
        treated_risks = treated_qs.count()

        # Treatment completion rate (% of risks that reached a treated state).
        # NOT to be confused with compliance — see `compliance.compliance_pct`
        # for the framework-based metric.
        treatment_rate = round(
            (treated_risks / total_risks * 100) if total_risks > 0 else 0
        )

        # Org-wide inherent/residual averages — used elsewhere in payload.
        avgs = risks_qs.aggregate(
            avg_inh=Avg('inherent_score'),
            avg_res=Avg('residual_score'),
        )
        avg_inh = float(avgs['avg_inh'] or 0)
        avg_res = float(avgs['avg_res'] or 0)

        # B1 fix: avg_reduction must reflect treated risks only. The
        # inherent→residual delta is meaningful only for risks that completed
        # their treatment cycle. Computing across all risks (including
        # Draft / Open / In Progress) inflates the metric with risks whose
        # residual score still equals inherent.
        if treated_risks > 0:
            treated_avgs = treated_qs.aggregate(
                avg_inh=Avg('inherent_score'),
                avg_res=Avg('residual_score'),
            )
            t_avg_inh = float(treated_avgs['avg_inh'] or 0)
            t_avg_res = float(treated_avgs['avg_res'] or 0)
            avg_reduction = round(
                ((t_avg_inh - t_avg_res) / t_avg_inh * 100) if t_avg_inh > 0 else 0
            )
        else:
            avg_reduction = 0

        # Overdue risks (no plain `status` field — use implementation_status)
        overdue_count = risks_qs.filter(
            due_date__lt=today,
            implementation_status__in=['Open', 'In Progress'],
        ).count()

        # Workflow stage distribution (implementation_status = full stage set).
        # Include 'Planned' and 'Completed' alongside the canonical labels
        # because the seeders + Risk Wizard use the broader vocabulary —
        # without these, the on-screen chart and PDF showed a single bar
        # ("In Progress = 19") while 11 risks (Planned + Completed) silently
        # bucketed into none of the seven slots.
        workflow_stages = [
            'Draft', 'Open', 'Planned', 'In Progress', 'Assessed',
            'Treated', 'Completed', 'Accepted', 'Closed',
        ]
        by_workflow = {
            stage: risks_qs.filter(implementation_status=stage).count()
            for stage in workflow_stages
        }

        # Residual score distribution — matching frontend bands
        by_residual = {
            'very_low':    risks_qs.filter(residual_score__lte=3).count(),
            'low':         risks_qs.filter(residual_score__gte=4, residual_score__lte=9).count(),
            'moderate':    risks_qs.filter(residual_score__gte=10, residual_score__lte=15).count(),
            'high':        risks_qs.filter(residual_score__gte=16, residual_score__lte=20).count(),
            'catastrophic': risks_qs.filter(residual_score__gt=20).count(),
        }

        # ── Treatments ────────────────────────────────────────────────────
        treatments_qs = TreatmentPlan.objects.all()
        total_treatments = treatments_qs.count()
        pending_t = treatments_qs.filter(status='Pending').count()
        in_progress_t = treatments_qs.filter(status='In Progress').count()
        completed_t = treatments_qs.filter(status='Completed').count()
        # pending_tasks matches frontend: treatments where status != 'Completed'
        pending_tasks = total_treatments - completed_t
        completion_rate = round(
            (completed_t / total_treatments * 100) if total_treatments > 0 else 0
        )

        # ── Compliance (ComplianceControl — canonical) ────────────────────
        # `compliance_pct` is sourced from ComplianceControl (the unified
        # table that backs all 11 frameworks).
        #
        # Formula: (compliant + partial * 0.5) / (compliant + partial + non_compliant) * 100
        # Controls with is_applicable=False are excluded from both numerator
        # and denominator — matches calculate_compliance_rate.
        from ..models import ComplianceControl
        from ..compliance_math import calculate_compliance_rate

        cc_applicable = ComplianceControl.objects.filter(is_applicable=True)
        cc_compliant     = cc_applicable.filter(compliance_status='compliant').count()
        cc_partial       = cc_applicable.filter(compliance_status='partial').count()
        cc_not_compliant = cc_applicable.filter(compliance_status='not_compliant').count()
        cc_compliance = calculate_compliance_rate(
            compliant=cc_compliant,
            partial=cc_partial,
            non_compliant=cc_not_compliant,
        )
        # Expected to be low / 0 until controls are actively evaluated —
        # this is the honest signal, not a bug. Render `None` as 0.0 so the
        # payload stays numeric for typed consumers.
        cc_compliance = cc_compliance if cc_compliance is not None else 0.0

        # ── Policies ──────────────────────────────────────────────────────
        from ..models import PolicyDocument
        policy_qs = PolicyDocument.objects.all()
        total_policies = policy_qs.count()
        policy_by_status = {
            e['status']: e['c']
            for e in policy_qs.values('status').annotate(c=Count('id'))
        }

        # ── Audit (graceful: models may not exist in all deployments) ─────
        audit_data = {'plans_in_progress': 0, 'open_findings': 0}
        try:
            from ..models.audit import AuditPlan, AuditFinding
            audit_data['plans_in_progress'] = AuditPlan.objects.filter(
                status='in_progress'
            ).count()
            audit_data['open_findings'] = AuditFinding.objects.filter(
                status='open'
            ).count()
        except Exception:
            pass

        # ── Assets ────────────────────────────────────────────────────────
        assets_qs = Asset.objects.all()
        total_assets = assets_qs.count()

        # ── Recent Activity (last 5 events across risks / treatments / assets) ──
        raw_risks = list(
            risks_qs.filter(created_at__isnull=False)
            .order_by('-created_at')
            .values('risk_unique_id', 'risk_title', 'created_at')[:10]
        )
        raw_treatments = list(
            treatments_qs.filter(created_at__isnull=False)
            .order_by('-created_at')
            .values('action_item', 'created_at')[:10]
        )
        raw_assets = list(
            assets_qs.filter(created_at__isnull=False)
            .order_by('-created_at')
            .values('name', 'created_at')[:10]
        )

        activity = []
        for r in raw_risks:
            activity.append({
                'type':  'risk',
                'label': r['risk_unique_id'] or '',
                'title': r['risk_title'] or '',
                'time':  r['created_at'].isoformat() if r['created_at'] else None,
            })
        for tr in raw_treatments:
            activity.append({
                'type':  'treatment',
                'label': tr['action_item'] or '',
                'time':  tr['created_at'].isoformat() if tr['created_at'] else None,
            })
        for a in raw_assets:
            activity.append({
                'type':  'asset',
                'label': a['name'] or '',
                'time':  a['created_at'].isoformat() if a['created_at'] else None,
            })

        activity.sort(key=lambda x: x.get('time') or '', reverse=True)
        recent_activity = activity[:5]

        # ── Build response payload ────────────────────────────────────────
        data = {
            'risks': {
                'total':              total_risks,
                'high_risks':         high_risks,
                'moderate_risks':     moderate_risks,
                'low_risks':          low_risks,
                'treated_risks':      treated_risks,
                'treatment_rate':     treatment_rate,
                'avg_reduction':      avg_reduction,
                'overdue_count':      overdue_count,
                'avg_inherent_score': round(avg_inh, 1),
                'avg_residual_score': round(avg_res, 1),
                'by_workflow':        by_workflow,
                'by_residual':        by_residual,
            },
            'treatments': {
                'total':           total_treatments,
                'pending':         pending_t,
                'in_progress':     in_progress_t,
                'completed':       completed_t,
                'pending_tasks':   pending_tasks,
                'completion_rate': completion_rate,
            },
            'compliance': {
                'compliance_pct': cc_compliance,   # sourced from ComplianceControl
            },
            'policies': {
                'total':     total_policies,
                'by_status': policy_by_status,
            },
            'audit':           audit_data,
            'assets':          {'total': total_assets},
            'recent_activity': recent_activity,
        }

        # Cache the org-wide (non-user-specific) data
        cache.set(DASHBOARD_CACHE_KEY, data, DASHBOARD_CACHE_TIMEOUT)

        # Add per-user notifications after caching
        data['notifications'] = {
            'unread': Notification.objects.filter(
                recipient=request.user, is_read=False
            ).count()
        }

        return Response(data)
