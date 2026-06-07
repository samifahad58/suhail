"""
Global Search View — T-505
GET /api/search/?q=keyword&module=risks&limit=20
Searches across all major modules and returns categorised results.
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiTypes
from django.db.models import Q


@extend_schema(responses={200: OpenApiTypes.OBJECT})
class GlobalSearchView(APIView):
    """
    GET /api/search/?q=keyword&module=<module>&limit=20
    module options: risks | policies | controls | audit | findings | assets
    Returns: { query, total, results: [...] }
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query        = request.query_params.get('q', '').strip()
        module_filter = request.query_params.get('module', '').strip()
        limit        = min(int(request.query_params.get('limit', 20)), 50)

        if len(query) < 2:
            return Response({
                'query':   query,
                'total':   0,
                'results': [],
            })

        results = []

        if not module_filter or module_filter == 'risks':
            results.extend(self._search_risks(query, limit))

        if not module_filter or module_filter == 'policies':
            results.extend(self._search_policies(query, limit))

        if not module_filter or module_filter == 'controls':
            results.extend(self._search_controls(query, limit))

        if not module_filter or module_filter == 'audit':
            results.extend(self._search_audit_plans(query, limit))

        if not module_filter or module_filter == 'findings':
            results.extend(self._search_findings(query, limit))

        if not module_filter or module_filter == 'assets':
            results.extend(self._search_assets(query, limit))

        # Sort by title length (shorter = closer match), then slice
        results.sort(key=lambda x: len(x.get('title', '')))
        results = results[:limit]

        return Response({
            'query':   query,
            'total':   len(results),
            'results': results,
        })

    # ── module searches ───────────────────────────────────────────────────────

    def _search_risks(self, query, limit):
        from risks.models import RiskRegister
        results = []
        qs = RiskRegister.objects.filter(
            Q(risk_title__icontains=query) |
            Q(description__icontains=query) |
            Q(risk_unique_id__icontains=query) |
            Q(risk_id__icontains=query)
        ).select_related('owner_primary')[:limit]

        for risk in qs:
            desc = (risk.description or '')[:120]
            results.append({
                'id':              risk.id,
                'module':          'risks',
                'module_label':    'المخاطر',
                'module_label_en': 'Risks',
                'title':           risk.risk_title or f'Risk {risk.id}',
                'subtitle':        desc,
                'url':             '/risks/register',
                'icon':            'AlertTriangle',
                'meta': {
                    'risk_id': risk.risk_unique_id or risk.risk_id or '',
                    'score':   risk.inherent_score or 0,
                },
            })
        return results

    def _search_policies(self, query, limit):
        from risks.models import PolicyDocument
        results = []
        qs = PolicyDocument.objects.filter(
            Q(title__icontains=query) |
            Q(description__icontains=query)
        )[:limit]

        for policy in qs:
            desc = (policy.description or '')[:120]
            results.append({
                'id':              policy.id,
                'module':          'policies',
                'module_label':    'السياسات',
                'module_label_en': 'Policies',
                'title':           policy.title,
                'subtitle':        desc,
                'url':             f'/governance/policies/{policy.id}',
                'icon':            'FileText',
                'meta': {
                    'status':  policy.status or '',
                    'version': policy.version or '',
                },
            })
        return results

    def _search_controls(self, query, limit):
        # Canonical source: ComplianceControl (bilingual; covers all 11
        # frameworks). Searches Arabic + English titles/descriptions and
        # the framework-scoped `code`.
        from risks.models import ComplianceControl
        results = []
        qs = ComplianceControl.objects.filter(
            Q(name_en__icontains=query) |
            Q(name_ar__icontains=query) |
            Q(description_en__icontains=query) |
            Q(description_ar__icontains=query) |
            Q(code__icontains=query)
        ).select_related('framework')[:limit]

        for ctrl in qs:
            title_text = ctrl.name_en or ctrl.name_ar or ''
            desc = (ctrl.description_en or ctrl.description_ar or '')[:120]
            results.append({
                'id':              ctrl.id,
                'module':          'controls',
                'module_label':    'الضوابط',
                'module_label_en': 'Controls',
                'title':           f'{ctrl.code} — {title_text}',
                'subtitle':        desc,
                'url':             '/compliance/frameworks',
                'icon':            'Shield',
                'meta': {
                    'framework': ctrl.framework.name if ctrl.framework else '',
                    'status':    ctrl.compliance_status or '',
                },
            })
        return results

    def _search_audit_plans(self, query, limit):
        from risks.models import AuditPlan
        results = []
        try:
            qs = AuditPlan.objects.filter(
                Q(title__icontains=query) |
                Q(scope__icontains=query) |
                Q(objectives__icontains=query)
            )[:limit]

            for plan in qs:
                subtitle = (plan.scope or '')[:120]
                results.append({
                    'id':              plan.id,
                    'module':          'audit',
                    'module_label':    'التدقيق',
                    'module_label_en': 'Audit',
                    'title':           plan.title,
                    'subtitle':        subtitle,
                    'url':             f'/audit-plans/{plan.id}',
                    'icon':            'ClipboardCheck',
                    'meta': {
                        'status': plan.status or '',
                    },
                })
        except Exception:
            pass
        return results

    def _search_findings(self, query, limit):
        from risks.models import AuditFinding
        results = []
        try:
            qs = AuditFinding.objects.filter(
                Q(title__icontains=query) |
                Q(description__icontains=query)
            )[:limit]

            for finding in qs:
                desc = (finding.description or '')[:120]
                results.append({
                    'id':              finding.id,
                    'module':          'findings',
                    'module_label':    'الملاحظات',
                    'module_label_en': 'Findings',
                    'title':           finding.title,
                    'subtitle':        desc,
                    'url':             f'/audit-findings/{finding.id}',
                    'icon':            'AlertCircle',
                    'meta': {
                        'severity': finding.severity or '',
                        'status':   finding.status or '',
                    },
                })
        except Exception:
            pass
        return results

    def _search_assets(self, query, limit):
        from risks.models import Asset
        results = []
        try:
            qs = Asset.objects.filter(
                Q(name__icontains=query) |
                Q(description__icontains=query)
            )[:limit]

            for asset in qs:
                desc = (asset.description or '')[:120]
                results.append({
                    'id':              asset.id,
                    'module':          'assets',
                    'module_label':    'الأصول',
                    'module_label_en': 'Assets',
                    'title':           asset.name,
                    'subtitle':        desc,
                    'url':             '/assets',
                    'icon':            'Server',
                    'meta': {
                        'classification': asset.classification or '',
                        'environment':    asset.environment or '',
                    },
                })
        except Exception:
            pass
        return results
