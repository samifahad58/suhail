"""
Management Command: take_snapshot
===================================
يحفظ لقطة تاريخية كاملة من سجل المخاطر ومكتبة المخاطر في جدول risk_snapshots.

الاستخدام:
    python manage.py take_snapshot
    python manage.py take_snapshot --period "Q1-2026" --label "الربع الأول 2026" --purpose quarterly_review

يُنصح بجدولته ربع سنوياً عبر Windows Task Scheduler أو cron:
    0 0 1 1,4,7,10 * python manage.py take_snapshot
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db.models import Avg


def build_snapshot_payload(period, label='', purpose='ad_hoc', created_by=None):
    """
    Shared logic used by both the management command and the API endpoint.
    Returns (snapshot_obj, created_bool).
    """
    from risks.models import (
        RiskRegister, RiskLibrary, RiskSnapshot,
        ComplianceFramework, ComplianceControl, AuditFinding,
    )

    today = timezone.now().date()
    qs = RiskRegister.objects.select_related(
        'owner_primary',
        'inherent_impact',
        'inherent_likelihood',
        'residual_impact',
        'residual_likelihood',
    ).all()

    total        = qs.count()
    critical     = qs.filter(inherent_score__gte=16).count()
    high         = qs.filter(inherent_score__gte=10, inherent_score__lte=15).count()
    medium       = qs.filter(inherent_score__gte=5,  inherent_score__lte=9).count()
    low          = qs.filter(inherent_score__lte=4).count()
    open_risks   = qs.filter(implementation_status='Open').count()
    in_progress  = qs.filter(implementation_status='In Progress').count()
    closed_risks = qs.filter(implementation_status='Closed').count()

    avg_inherent = qs.aggregate(avg=Avg('inherent_score'))['avg'] or 0
    avg_residual = qs.aggregate(avg=Avg('residual_score'))['avg'] or 0

    # Full per-risk snapshot — the key data enabling per-risk comparison
    snapshot_risks = [
        {
            'risk_unique_id':        r.risk_unique_id or '',
            'risk_title':            r.risk_title or '',
            'risk_taxonomy':         r.risk_taxonomy or '',
            'inherent_score':        r.inherent_score or 0,
            'residual_score':        r.residual_score or 0,
            'implementation_status': r.implementation_status or '',
            'treatment_strategy':    r.treatment_strategy or '',
            'owner_primary_name':    r.owner_primary.full_name if r.owner_primary else '',
        }
        for r in qs
    ]

    # ── Compliance snapshot ───────────────────────────────────────────────────
    # Sourced from ComplianceControl (canonical for all 11 frameworks).
    # is_applicable=False rows are excluded via calculate_compliance_rate.
    from risks.compliance_math import calculate_compliance_rate
    compliance_data = []
    total_compliance_pct = 0.0
    for fw in ComplianceFramework.objects.filter(is_active=True):
        controls       = ComplianceControl.objects.filter(framework=fw, is_applicable=True)
        total_ctrl     = controls.count()
        implemented    = controls.filter(compliance_status='compliant').count()
        partial        = controls.filter(compliance_status='partial').count()
        not_compliant  = controls.filter(compliance_status='not_compliant').count()
        rate = calculate_compliance_rate(
            compliant=implemented, partial=partial, non_compliant=not_compliant,
        )
        rate = rate if rate is not None else 0.0
        compliance_data.append({
            'framework_id':   fw.id,
            'framework_name': fw.name,
            'total_controls': total_ctrl,
            'implemented':    implemented,
            'partial':        partial,
            'compliance_rate': rate,
        })
        total_compliance_pct += rate

    avg_compliance = (
        round(total_compliance_pct / len(compliance_data), 1)
        if compliance_data else 0.0
    )

    # ── Findings snapshot ─────────────────────────────────────────────────────
    all_findings    = AuditFinding.objects.all()
    total_findings  = all_findings.count()
    open_findings   = all_findings.filter(status__in=['open', 'in_progress']).count()
    closed_findings = all_findings.filter(status__in=['closed', 'verified', 'resolved']).count()
    closure_rate    = round(
        (closed_findings / total_findings * 100) if total_findings > 0 else 0.0,
        1,
    )

    snapshot_data = {
        # Aggregated stats (backward-compatible)
        'breakdown': {
            'critical': critical,
            'high':     high,
            'medium':   medium,
            'low':      low,
        },
        'by_status': {
            'open':        open_risks,
            'in_progress': in_progress,
            'closed':      closed_risks,
        },
        'avg_inherent_score': round(avg_inherent, 2),
        'avg_residual_score': round(avg_residual, 2),
        # Full row-level data for comparison
        'risks':          snapshot_risks,
        'library_count':  RiskLibrary.objects.count(),
        # New: compliance + findings
        'compliance': {
            'average_rate': avg_compliance,
            'frameworks':   compliance_data,
        },
        'findings': {
            'total':        total_findings,
            'open':         open_findings,
            'closed':       closed_findings,
            'closure_rate': closure_rate,
        },
    }

    defaults = {
        'snapshot_date':  today,
        'total_risks':    total,
        'critical_risks': critical,
        'snapshot_data':  snapshot_data,
        'version_label':  label,
        'purpose':        purpose,
    }
    if created_by is not None:
        defaults['created_by'] = created_by

    snapshot, created = RiskSnapshot.objects.get_or_create(
        period_name=period,
        defaults=defaults,
    )

    if not created:
        for k, v in defaults.items():
            setattr(snapshot, k, v)
        snapshot.save()

    return snapshot, created


class Command(BaseCommand):
    help = 'يحفظ لقطة تاريخية كاملة من وضع المخاطر الحالي في risk_snapshots'

    def add_arguments(self, parser):
        parser.add_argument(
            '--period',
            type=str, default=None,
            help='اسم الفترة مثل Q1-2026 (افتراضي: الشهر والسنة الحالية)',
        )
        parser.add_argument(
            '--label',
            type=str, default='',
            help='تسمية بشرية مثل "الربع الأول 2026"',
        )
        parser.add_argument(
            '--purpose',
            type=str, default='ad_hoc',
            choices=['quarterly_review', 'annual_review', 'external_audit', 'internal_audit', 'ad_hoc'],
            help='الغرض من اللقطة (للحوكمة)',
        )

    def handle(self, *args, **options):
        today = timezone.now().date()
        period  = options['period'] or today.strftime('%B-%Y')
        label   = options['label']
        purpose = options['purpose']

        snapshot, created = build_snapshot_payload(period, label=label, purpose=purpose)

        data = snapshot.snapshot_data
        bd   = data.get('breakdown', {})

        verb = 'تم حفظ لقطة جديدة' if created else 'تم تحديث لقطة موجودة'
        self.stdout.write(
            (self.style.SUCCESS if created else self.style.WARNING)(
                f'{verb}: {period}  ({snapshot.total_risks} خطر، {snapshot.critical_risks} حرجة)'
            )
        )
        self.stdout.write(
            f'  Critical: {bd.get("critical",0)}  High: {bd.get("high",0)}  '
            f'Medium: {bd.get("medium",0)}  Low: {bd.get("low",0)}'
        )
        self.stdout.write(
            f'  متوسط الـ Inherent: {data.get("avg_inherent_score",0):.1f}  '
            f'متوسط الـ Residual: {data.get("avg_residual_score",0):.1f}'
        )
        self.stdout.write(
            f'  عدد المخاطر المحفوظة في اللقطة: {len(data.get("risks", []))}'
        )
        comp = data.get('compliance', {})
        fin  = data.get('findings', {})
        self.stdout.write(
            f'  نسبة الامتثال: {comp.get("average_rate", 0):.1f}%  '
            f'الملاحظات: {fin.get("total", 0)} (مغلق: {fin.get("closed", 0)}, '
            f'معدل الإغلاق: {fin.get("closure_rate", 0):.1f}%)'
        )
