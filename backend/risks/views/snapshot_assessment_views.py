"""
Snapshot & Assessment Views — سهيل GRC Platform

Handles risk snapshots (trend/compare), bulk risk assessment wizard,
assessment list, and risk score calculation.
"""

from rest_framework import viewsets, filters, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiTypes
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone

from ..models import (
    RiskRegister, RiskSnapshot,
    ImpactCriteria, LikelihoodCriteria, Asset,
    RiskAppetite,
)
from ..serializers import (
    RiskSnapshotSerializer,
    RiskAppetiteSerializer,
)


class RiskSnapshotViewSet(viewsets.ModelViewSet):
    """
    ViewSet for RiskSnapshot — CRUD + compare + trend actions.

    Actions:
      - create_snapshot: manually create a period snapshot
      - compare: diff current state vs a historical snapshot
      - trend: time-series data across N months of snapshots
      - generate_current: auto-create snapshot for current month
    """

    queryset = RiskSnapshot.objects.all()
    serializer_class = RiskSnapshotSerializer
    pagination_class = None
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'period_name': ['exact', 'icontains'],
        'snapshot_date': ['exact', 'gte', 'lte'],
    }
    search_fields = ['period_name', 'version_label']
    ordering_fields = ['snapshot_date', 'period_name', 'created_at']
    ordering = ['-snapshot_date']

    @action(detail=False, methods=['post'], url_path='create_snapshot')
    def create_snapshot(self, request):
        """POST /api/risk-snapshots/create_snapshot/"""
        from risks.management.commands.take_snapshot import build_snapshot_payload

        period = request.data.get('period') or timezone.now().date().strftime('%B-%Y')
        label = request.data.get('label', '')
        purpose = request.data.get('purpose', 'ad_hoc')

        try:
            snapshot, created = build_snapshot_payload(
                period, label=label, purpose=purpose,
                created_by=request.user,
            )
        except Exception as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(snapshot)
        code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=code)

    @action(detail=True, methods=['get'], url_path='compare')
    def compare(self, request, pk=None):
        """GET /api/risk-snapshots/{id}/compare/ — diff vs current state."""
        snapshot = self.get_object()
        historical_list = snapshot.snapshot_data.get('risks', [])
        historical = {r['risk_unique_id']: r for r in historical_list if r.get('risk_unique_id')}

        current_qs = RiskRegister.objects.select_related('owner_primary').values(
            'risk_unique_id', 'risk_title', 'risk_taxonomy',
            'inherent_score', 'residual_score',
            'implementation_status', 'treatment_strategy',
            'owner_primary__full_name',
        )
        current = {r['risk_unique_id']: r for r in current_qs if r['risk_unique_id']}

        all_ids = set(historical) | set(current)
        risks_diff = []
        counters = {'improved': 0, 'worsened': 0, 'closed': 0,
                    'new_risks': 0, 'removed': 0, 'unchanged': 0}

        for uid in sorted(all_ids):
            h = historical.get(uid)
            c = current.get(uid)

            if h and c:
                snap_residual = h.get('residual_score') or 0
                curr_residual = c.get('residual_score') or 0
                snap_status = h.get('implementation_status', '')
                curr_status = c.get('implementation_status', '')
                delta = curr_residual - snap_residual

                if curr_status == 'Closed' and snap_status != 'Closed':
                    change_type = 'closed'
                elif delta < 0:
                    change_type = 'improved'
                elif delta > 0:
                    change_type = 'worsened'
                else:
                    change_type = 'unchanged'

                counters[change_type] += 1
                risks_diff.append({
                    'risk_unique_id':    uid,
                    'risk_title':        c.get('risk_title') or h.get('risk_title', ''),
                    'risk_taxonomy':     c.get('risk_taxonomy') or h.get('risk_taxonomy', ''),
                    'snapshot_inherent': h.get('inherent_score', 0),
                    'snapshot_residual': snap_residual,
                    'current_inherent':  c.get('inherent_score', 0),
                    'current_residual':  curr_residual,
                    'snapshot_status':   snap_status,
                    'current_status':    curr_status,
                    'score_delta':       delta,
                    'change_type':       change_type,
                    'owner':             c.get('owner_primary__full_name') or h.get('owner_primary_name', ''),
                })
            elif h and not c:
                counters['removed'] += 1
                risks_diff.append({
                    'risk_unique_id':    uid,
                    'risk_title':        h.get('risk_title', ''),
                    'risk_taxonomy':     h.get('risk_taxonomy', ''),
                    'snapshot_inherent': h.get('inherent_score', 0),
                    'snapshot_residual': h.get('residual_score', 0),
                    'current_inherent':  None,
                    'current_residual':  None,
                    'snapshot_status':   h.get('implementation_status', ''),
                    'current_status':    None,
                    'score_delta':       None,
                    'change_type':       'removed',
                    'owner':             h.get('owner_primary_name', ''),
                })
            else:
                counters['new_risks'] += 1
                risks_diff.append({
                    'risk_unique_id':    uid,
                    'risk_title':        c.get('risk_title', ''),
                    'risk_taxonomy':     c.get('risk_taxonomy', ''),
                    'snapshot_inherent': None,
                    'snapshot_residual': None,
                    'current_inherent':  c.get('inherent_score', 0),
                    'current_residual':  c.get('residual_score', 0),
                    'snapshot_status':   None,
                    'current_status':    c.get('implementation_status', ''),
                    'score_delta':       None,
                    'change_type':       'new_risks',
                    'owner':             c.get('owner_primary__full_name', ''),
                })

        return Response({
            'snapshot': {
                'id':             snapshot.id,
                'period_name':    snapshot.period_name,
                'version_label':  snapshot.version_label,
                'snapshot_date':  snapshot.snapshot_date,
                'purpose':        snapshot.purpose,
                'purpose_display': snapshot.get_purpose_display(),
                'created_by_name': snapshot.created_by.full_name if snapshot.created_by else None,
            },
            'summary': {
                **counters,
                'total_snapshot': len(historical),
                'total_current':  len(current),
            },
            'risks': risks_diff,
        })

    @action(detail=False, methods=['get'], url_path='trend', permission_classes=[IsAuthenticated])
    def trend(self, request):
        """
        GET /api/risk-snapshots/trend/?months=6
        Returns trend data for the last N months of snapshots.
        """
        from datetime import timedelta

        months = min(int(request.query_params.get('months', 6)), 24)
        cutoff = timezone.now().date() - timedelta(days=months * 30)
        snaps = RiskSnapshot.objects.filter(snapshot_date__gte=cutoff).order_by('snapshot_date')

        risk_trend = []
        compliance_trend = []
        findings_trend = []
        summary_trend = []

        for snap in snaps:
            data = snap.snapshot_data or {}
            breakdown = data.get('breakdown', {})
            compliance = data.get('compliance', {})
            findings = data.get('findings', {})
            label = snap.snapshot_date.strftime('%Y-%m')

            risk_trend.append({
                'date':     label,
                'period':   snap.period_name,
                'critical': breakdown.get('critical', snap.critical_risks or 0),
                'high':     breakdown.get('high', 0),
                'medium':   breakdown.get('medium', 0),
                'low':      breakdown.get('low', 0),
                'total':    snap.total_risks or 0,
            })
            compliance_trend.append({
                'date':         label,
                'period':       snap.period_name,
                'average_rate': compliance.get('average_rate', 0),
                'frameworks':   compliance.get('frameworks', []),
            })
            findings_trend.append({
                'date':         label,
                'period':       snap.period_name,
                'total':        findings.get('total', 0),
                'open':         findings.get('open', 0),
                'closed':       findings.get('closed', 0),
                'closure_rate': findings.get('closure_rate', 0),
            })
            summary_trend.append({
                'date':                  label,
                'period':                snap.period_name,
                'total_risks':           snap.total_risks or 0,
                'critical_risks':        snap.critical_risks or 0,
                'compliance_rate':       compliance.get('average_rate', 0),
                'findings_closure_rate': findings.get('closure_rate', 0),
            })

        # Fall back to live data when no snapshots exist
        if not snaps.exists():
            from risks.management.commands.take_snapshot import build_snapshot_payload
            today = timezone.now().date()
            period = today.strftime('%Y-%m')
            try:
                snap_obj, _ = build_snapshot_payload(period, label='الحالي', purpose='ad_hoc')
                d = snap_obj.snapshot_data or {}
                breakdown = d.get('breakdown', {})
                compliance = d.get('compliance', {})
                findings = d.get('findings', {})
                risk_trend.append({
                    'date': period, 'period': 'الحالي',
                    'critical': breakdown.get('critical', 0),
                    'high':     breakdown.get('high', 0),
                    'medium':   breakdown.get('medium', 0),
                    'low':      breakdown.get('low', 0),
                    'total':    snap_obj.total_risks or 0,
                })
                compliance_trend.append({
                    'date': period, 'period': 'الحالي',
                    'average_rate': compliance.get('average_rate', 0),
                    'frameworks':   compliance.get('frameworks', []),
                })
                findings_trend.append({
                    'date': period, 'period': 'الحالي',
                    'total': findings.get('total', 0),
                    'open':  findings.get('open', 0),
                    'closed': findings.get('closed', 0),
                    'closure_rate': findings.get('closure_rate', 0),
                })
                summary_trend.append({
                    'date': period, 'period': 'الحالي',
                    'total_risks':           snap_obj.total_risks or 0,
                    'critical_risks':        snap_obj.critical_risks or 0,
                    'compliance_rate':       compliance.get('average_rate', 0),
                    'findings_closure_rate': findings.get('closure_rate', 0),
                })
            except Exception:
                pass

        return Response({
            'risk_trend':       risk_trend,
            'compliance_trend': compliance_trend,
            'findings_trend':   findings_trend,
            'summary_trend':    summary_trend,
        })

    @action(detail=False, methods=['post'], url_path='generate-current', permission_classes=[IsAuthenticated])
    def generate_current(self, request):
        """
        POST /api/risk-snapshots/generate-current/
        Creates a snapshot for the current month (or returns existing one).
        """
        from risks.management.commands.take_snapshot import build_snapshot_payload

        today = timezone.now().date()
        period = today.strftime('%Y-%m')

        existing = RiskSnapshot.objects.filter(
            snapshot_date__year=today.year,
            snapshot_date__month=today.month,
        ).first()
        if existing:
            return Response({
                'message': f'يوجد snapshot لهذا الشهر بالفعل (ID: {existing.id})',
                'id':      existing.id,
                'created': False,
            })

        try:
            snapshot, created = build_snapshot_payload(
                period,
                label=f'Auto-{period}',
                purpose='quarterly_review',
                created_by=request.user,
            )
        except Exception as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': 'تم إنشاء snapshot للشهر الحالي',
            'id':      snapshot.id,
            'period':  period,
            'created': created,
        })


class BulkRiskAssessmentView(APIView):
    """
    POST /api/assessments/
    Accepts the 6-step wizard payload and creates one RiskRegister row per risk.
    Also creates a TreatmentPlan row when the risk has suggested_controls + target_date.
    """

    permission_classes = [IsAuthenticated]

    _DECISION_MAP = {
        'reduce':   'Mitigate',
        'avoid':    'Avoid',
        'transfer': 'Transfer',
        'accept':   'Accept',
        'escalate': 'Mitigate',
    }

    @staticmethod
    def _resolve_criteria(val, default, Model):
        try:
            return Model.objects.get(pk=int(val))
        except Exception:
            try:
                return Model.objects.get(pk=int(default))
            except Exception:
                return None

    @extend_schema(responses={201: OpenApiTypes.OBJECT})
    def post(self, request):
        from ..models import TreatmentPlan as TP
        data = request.data
        risks_data = data.get('risks', [])

        if not isinstance(risks_data, list) or len(risks_data) == 0:
            return Response(
                {'detail': 'The "risks" array must contain at least one entry.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        asset = None
        asset_id = data.get('asset_id')
        if asset_id:
            try:
                asset = Asset.objects.get(pk=int(asset_id))
            except (Asset.DoesNotExist, ValueError, TypeError):
                pass

        created_ids = []
        errors = []

        for idx, r in enumerate(risks_data):
            try:
                scenario = (r.get('risk_scenario') or '').strip()
                risk_title = (
                    scenario[:100]
                    or f"Risk #{idx + 1} — {data.get('assessment_type', 'Assessment')}"
                )

                inh_impact = self._resolve_criteria(r.get('inherent_impact',    3), 3, ImpactCriteria)
                inh_like   = self._resolve_criteria(r.get('inherent_likelihood', 3), 3, LikelihoodCriteria)
                res_impact = self._resolve_criteria(r.get('residual_impact',     2), 2, ImpactCriteria)
                res_like   = self._resolve_criteria(r.get('residual_likelihood', 2), 2, LikelihoodCriteria)

                treatment = self._DECISION_MAP.get(r.get('risk_decision', 'reduce'), 'Mitigate')

                description = (
                    f"Assessed by: {data.get('cyber_member_name', '')}\n"
                    f"Asset Owner: {data.get('asset_owner', '')}\n"
                    f"Department: {data.get('asset_department_name', '')}\n"
                    f"Assessment Date: {data.get('assessment_date', '')}"
                )

                rr = RiskRegister(
                    risk_title                  = risk_title,
                    risk_area                   = data.get('assessment_type', ''),
                    risk_scenario               = scenario,
                    associated_vulnerability    = (r.get('vulnerability')    or '').strip(),
                    vulnerability               = (r.get('vulnerability')    or '').strip(),
                    associated_threats          = (r.get('threat')           or '').strip(),
                    threat_source               = (r.get('threat')           or '').strip(),
                    description                 = description,
                    inherent_impact             = inh_impact,
                    inherent_likelihood         = inh_like,
                    current_control_description = (r.get('current_controls') or '').strip(),
                    residual_impact             = res_impact,
                    residual_likelihood         = res_like,
                    action_plan                 = (r.get('suggested_controls') or '').strip(),
                    treatment_strategy          = treatment,
                    due_date                    = r.get('target_date') or None,
                    assessor                    = data.get('cyber_member_name', ''),
                    implementation_status       = 'Open',
                )
                rr.save()

                if asset:
                    rr.assets.add(asset)

                suggested = (r.get('suggested_controls') or '').strip()
                target = r.get('target_date')
                if suggested and target:
                    try:
                        TP.objects.create(
                            risk=rr,
                            action_item=suggested[:255],
                            deadline=target,
                            status='Pending',
                        )
                    except Exception:
                        pass

                created_ids.append(rr.id)

            except Exception as exc:
                errors.append({'index': idx, 'detail': str(exc)})

        if not created_ids:
            return Response(
                {'detail': 'All risks failed to save.', 'errors': errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        response_data = {'created': created_ids, 'count': len(created_ids)}
        if errors:
            response_data['partial_errors'] = errors

        return Response(response_data, status=status.HTTP_201_CREATED)


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class AssessmentListView(APIView):
    """
    GET /api/assessments/
    Returns all risks that originated from the Assessment Wizard,
    grouped by assessment_batch.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        risks_qs = (
            RiskRegister.objects
            .filter(source='assessment')
            .order_by('-created_at')
            .values(
                'id', 'risk_title', 'risk_area', 'assessor',
                'inherent_score', 'residual_score',
                'treatment_strategy', 'implementation_status',
                'assessment_batch', 'created_at',
            )
        )

        batches: dict = {}
        for r in risks_qs:
            batch_key = r['assessment_batch'] or f"legacy-{r['id']}"
            if batch_key not in batches:
                batches[batch_key] = {
                    'batch':           batch_key,
                    'assessment_type': r['risk_area'] or '',
                    'assessor':        r['assessor'] or '',
                    'date':            r['created_at'],
                    'risk_count':      0,
                    'risks':           [],
                }
            batches[batch_key]['risk_count'] += 1
            batches[batch_key]['risks'].append({
                'id':                   r['id'],
                'risk_title':           r['risk_title'],
                'inherent_score':       r['inherent_score'],
                'residual_score':       r['residual_score'],
                'treatment_strategy':   r['treatment_strategy'],
                'implementation_status': r['implementation_status'],
            })

        return Response(list(batches.values()), status=status.HTTP_200_OK)


class CalculateRiskScoreView(APIView):
    """
    POST /api/risks/calculate-score/
    Body: { "likelihood": 1-5, "impact": 1-5, "control_effectiveness": 0-100 (optional) }
    Returns the authoritative risk score and band from the backend risk engine.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def post(self, request):
        from ..risk_engine import calculate_risk, calculate_residual_score

        try:
            likelihood = int(request.data.get('likelihood', 1))
            impact = int(request.data.get('impact', 1))
        except (TypeError, ValueError):
            return Response(
                {'error': 'likelihood and impact must be integers between 1 and 5'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        result = calculate_risk(likelihood, impact)

        control_eff = request.data.get('control_effectiveness')
        if control_eff is not None:
            try:
                result['residual'] = calculate_residual_score(result['score'], float(control_eff))
            except (TypeError, ValueError):
                pass

        return Response(result)


class RiskAppetiteViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Risk Appetite settings.

    Only one active appetite record at a time (enforced in perform_create).
    """

    permission_classes = [IsAuthenticated]
    serializer_class = RiskAppetiteSerializer
    queryset = RiskAppetite.objects.all()
    pagination_class = None

    def perform_create(self, serializer):
        RiskAppetite.objects.filter(is_active=True).update(is_active=False)
        serializer.save(created_by=self.request.user, is_active=True)

    def perform_update(self, serializer):
        serializer.save()

    @action(detail=False, methods=['get'], url_path='active')
    def active(self, request):
        """GET /api/risk-appetite/active/"""
        appetite = RiskAppetite.get_active()
        if not appetite:
            return Response({'message': 'لم يتم تحديد شهية المخاطر بعد'}, status=404)
        return Response(RiskAppetiteSerializer(appetite).data)

    @action(detail=False, methods=['get'], url_path='violations')
    def violations(self, request):
        """GET /api/risk-appetite/violations/"""
        appetite = RiskAppetite.get_active()
        if not appetite:
            return Response({'violations': [], 'message': 'لم يتم تحديد شهية المخاطر'})
        return Response({
            'violations': appetite.check_violations(),
            'appetite': RiskAppetiteSerializer(appetite).data,
        })
