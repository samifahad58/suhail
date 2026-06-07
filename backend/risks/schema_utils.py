"""
drf-spectacular custom AutoSchema + authentication extension.
"""
from drf_spectacular.extensions import OpenApiAuthenticationExtension
from drf_spectacular.openapi import AutoSchema


class CookieJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    """Tell drf-spectacular how to document CookieJWTAuthentication."""
    target_class = 'risks.authentication.CookieJWTAuthentication'
    name = 'cookieAuth'

    def get_security_definition(self, auto_schema):
        return {
            'type': 'apiKey',
            'in': 'cookie',
            'name': 'access_token',
        }

# Ordered longest-prefix-first so more specific prefixes match before generic ones.
_TAG_MAP = [
    ('/api/auth/', 'Authentication'),
    ('/api/token/', 'Authentication'),
    ('/api/users/', 'Users'),
    ('/api/user/', 'Users'),
    ('/api/groups/', 'Users'),
    ('/api/custom-roles/', 'Users'),
    ('/api/permission-matrix/', 'Users'),
    ('/api/departments/', 'Users'),
    ('/api/notifications/', 'Users'),
    ('/api/system/', 'Users'),
    ('/api/treatment-plans/', 'Treatment Plans'),
    ('/api/risk-snapshots/', 'Reports'),
    ('/api/risk-assessments/', 'Risks'),
    ('/api/risk-library/', 'Risks'),
    ('/api/risk-matrix/', 'Risks'),
    ('/api/risks-basic/', 'Risks'),
    ('/api/risks/', 'Risks'),
    ('/api/assessments/', 'Risks'),
    ('/api/impact-criteria/', 'Risks'),
    ('/api/likelihood-criteria/', 'Risks'),
    ('/api/evidence/', 'Risks'),
    ('/api/exceptions/', 'Risks'),
    ('/api/threat-distribution/', 'Risks'),
    ('/api/assets/', 'Risks'),
    ('/api/compliance-frameworks/', 'Compliance'),
    ('/api/compliance-domains/', 'Compliance'),
    ('/api/compliance-subdomains/', 'Compliance'),
    ('/api/control-library/', 'Compliance'),
    ('/api/gap-analysis/', 'Compliance'),
    ('/api/legislators/', 'Compliance'),
    ('/api/ecc-controls/', 'Compliance'),
    ('/api/ecc-frameworks/', 'Compliance'),
    ('/api/ecc-stats/', 'Compliance'),
    ('/api/audits/', 'Audit'),
    ('/api/audit-logs/', 'Audit'),
    ('/api/audit-checklist/', 'Audit'),
    ('/api/evidence-requests/', 'Audit'),
    ('/api/policies/', 'Governance'),
    ('/api/policy-', 'Governance'),
    ('/api/strategic-objectives/', 'Governance'),
    ('/api/committees/', 'Committees'),
    ('/api/committee-meetings/', 'Committees'),
    ('/api/meeting-decisions/', 'Committees'),
    ('/api/dashboard/', 'Dashboard'),
    ('/api/executive-report/', 'Reports'),
    ('/api/kris/', 'KRI'),
    ('/api/search/', 'Search'),
    # Legacy URL outside /api/ prefix
    ('/dashboard/', 'Dashboard'),
]


class TaggedAutoSchema(AutoSchema):
    """AutoSchema subclass that assigns tags based on URL prefix."""

    def get_tags(self):
        path = self.path  # e.g. '/api/risks/{id}/'
        for prefix, tag in _TAG_MAP:
            if path.startswith(prefix):
                return [tag]
        return super().get_tags()
