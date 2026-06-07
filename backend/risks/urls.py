"""
URL configuration for risks app
Comprehensive GRC API endpoints with JWT Auth and User Profile
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenVerifyView

from .views import (
    DepartmentViewSet, UserViewSet, AssetViewSet,
    ImpactCriteriaViewSet, LikelihoodCriteriaViewSet, RiskMatrixViewSet,
    RiskViewSet, RiskRegisterViewSet, TreatmentPlanViewSet, RiskLibraryViewSet,
    EvidenceFileViewSet, AuditLogViewSet, NotificationViewSet, RiskSnapshotViewSet,
    DashboardKPIs, CurrentUserView, CustomTokenObtainPairView,
    CookieTokenRefreshView, LogoutView, CsrfTokenView,
    LegislatorViewSet,
    ComplianceFrameworkViewSet, PolicyDocumentViewSet,
    ComplianceDomainViewSet, ComplianceSubdomainViewSet,
    ThreatDistributionView,
    BulkRiskAssessmentView,
    AssessmentListView,
    ControlLibraryViewSet,
    GroupViewSet, CustomRoleViewSet, PermissionMatrixViewSet,
    SystemSettingViewSet, permissions_map,
    # ECC-2024 dedicated views
    ControlListView, ControlUpdateView, FrameworkDetailView, ComplianceStatsView,
    ComplianceControlSoAView,
    RiskExceptionViewSet,
    CalculateRiskScoreView,
    AuditPlanViewSet, AuditExecutionViewSet, AuditFindingViewSet,
    AuditEvidenceViewSet, NonConformityViewSet, AuditDashboardView,
    AuditChecklistItemViewSet, EvidenceRequestViewSet,
    KeyRiskIndicatorViewSet,
    PolicyTemplateViewSet,
    RiskAppetiteViewSet,
    VendorViewSet, VendorContractViewSet,
    VendorAssessmentViewSet, VendorFindingViewSet,
    PolicyNotificationViewSet,
    PolicyVersionViewSet,
    PolicyAcknowledgmentViewSet,
    StrategicObjectiveViewSet,
    CommitteeViewSet, CommitteeMeetingViewSet, MeetingDecisionViewSet,
    ExecutiveReportView,
    GapAnalysisView,
    EvidenceViewSet,
    ComplianceControlEvidenceView,
    ComplianceControlEvidenceLinkView,
    ComplianceControlEvidenceUploadView,
    ComplianceControlEvidenceUnlinkView,
    GlobalSearchView,
    DashboardSummaryView,
    DashboardCacheInvalidateView,
)

router = DefaultRouter()
router.register(r'departments', DepartmentViewSet, basename='department')
router.register(r'users', UserViewSet, basename='user')
router.register(r'assets', AssetViewSet, basename='asset')
router.register(r'impact-criteria', ImpactCriteriaViewSet, basename='impact-criteria')
router.register(r'likelihood-criteria', LikelihoodCriteriaViewSet, basename='likelihood-criteria')
router.register(r'risk-matrix', RiskMatrixViewSet, basename='risk-matrix')
router.register(r'risks-basic', RiskViewSet, basename='risk')
router.register(r'risks', RiskRegisterViewSet, basename='risk-register')
router.register(r'treatment-plans', TreatmentPlanViewSet, basename='treatment-plan')
router.register(r'risk-library', RiskLibraryViewSet, basename='risk-library')
router.register(r'evidence', EvidenceFileViewSet, basename='evidence-file')
router.register(r'audit-logs', AuditLogViewSet, basename='audit-log')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'risk-snapshots', RiskSnapshotViewSet, basename='risk-snapshot')
router.register(r'legislators', LegislatorViewSet, basename='legislator')
router.register(r'compliance-frameworks', ComplianceFrameworkViewSet, basename='compliance-framework')
router.register(r'compliance-domains', ComplianceDomainViewSet, basename='compliance-domain')
router.register(r'compliance-subdomains', ComplianceSubdomainViewSet, basename='compliance-subdomain')
router.register(r'policies', PolicyDocumentViewSet, basename='policy-document')
router.register(r'control-library', ControlLibraryViewSet, basename='control-library')
router.register(r'groups', GroupViewSet, basename='group')
router.register(r'custom-roles', CustomRoleViewSet, basename='custom-role')
router.register(r'permission-matrix', PermissionMatrixViewSet, basename='permission-matrix')
router.register(r'system/settings', SystemSettingViewSet, basename='system-setting')
router.register(r'exceptions', RiskExceptionViewSet, basename='risk-exception')
router.register(r'audits/plans', AuditPlanViewSet, basename='audit-plan')
router.register(r'audits/executions', AuditExecutionViewSet, basename='audit-execution')
router.register(r'audits/findings', AuditFindingViewSet, basename='audit-finding')
router.register(r'audits/evidence', AuditEvidenceViewSet, basename='audit-evidence')
router.register(r'audits/non-conformities', NonConformityViewSet, basename='non-conformity')
router.register(r'audits/dashboard', AuditDashboardView, basename='audit-dashboard')
router.register(r'policy-notifications', PolicyNotificationViewSet, basename='policy-notification')
router.register(r'policy-versions', PolicyVersionViewSet, basename='policy-version')
router.register(r'policy-acknowledgments', PolicyAcknowledgmentViewSet, basename='policy-acknowledgment')
router.register(r'strategic-objectives', StrategicObjectiveViewSet, basename='strategic-objective')
router.register(r'committees',        CommitteeViewSet,        basename='committee')
router.register(r'committee-meetings', CommitteeMeetingViewSet, basename='committee-meeting')
router.register(r'meeting-decisions',  MeetingDecisionViewSet,  basename='meeting-decision')
router.register(r'compliance-evidence', EvidenceViewSet,        basename='compliance-evidence')
router.register(r'audit-checklist',    AuditChecklistItemViewSet, basename='audit-checklist')
router.register(r'evidence-requests',  EvidenceRequestViewSet,    basename='evidence-request')
router.register(r'kris',               KeyRiskIndicatorViewSet,   basename='kri')
router.register(r'policy-templates',   PolicyTemplateViewSet,     basename='policy-template')
router.register(r'risk-appetite',      RiskAppetiteViewSet,       basename='risk-appetite')

# ── TPRM (Third-Party Risk Management) ───────────────────────────────────────
router.register(r'vendors',            VendorViewSet,             basename='vendor')
router.register(r'vendor-contracts',   VendorContractViewSet,     basename='vendor-contract')
router.register(r'vendor-assessments', VendorAssessmentViewSet,   basename='vendor-assessment')
router.register(r'vendor-findings',    VendorFindingViewSet,      basename='vendor-finding')

urlpatterns = [
    # ── Authentication (cookie-based) ──────────────────────────────────────────
    path('api/auth/token/',         CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', CookieTokenRefreshView.as_view(),    name='token_refresh'),
    path('api/auth/token/verify/',  TokenVerifyView.as_view(),           name='token_verify'),
    path('api/auth/logout/',        LogoutView.as_view(),                 name='logout'),
    path('api/auth/csrf/',          CsrfTokenView.as_view(),              name='csrf_token'),

    # Legacy direct paths (also cookie-based now)
    path('api/token/',         CustomTokenObtainPairView.as_view(), name='token_obtain_pair_direct'),
    path('api/token/refresh/', CookieTokenRefreshView.as_view(),    name='token_refresh_direct'),
    path('api/token/verify/',  TokenVerifyView.as_view(),           name='token_verify_direct'),

    # User profile
    path('api/auth/user/', CurrentUserView.as_view(), name='current_user'),
    path('api/user/', CurrentUserView.as_view(), name='current_user_direct'),

    # Risk Engine — must be BEFORE router.urls to avoid router capturing 'calculate-score' as a pk
    path('api/risks/calculate-score/', CalculateRiskScoreView.as_view(), name='calculate-risk-score'),

    # Main API
    path('api/', include(router.urls)),

    # Versioned API — /api/v1/ mirrors /api/ for forward compatibility
    path('api/v1/', include(router.urls)),

    # Dashboard
    path('api/dashboard/kpis/', DashboardKPIs.as_view(), name='dashboard-kpis'),
    path('api/dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('api/dashboard/invalidate-cache/', DashboardCacheInvalidateView.as_view(), name='dashboard-invalidate-cache'),

    # Threat Landscape
    path('api/threat-distribution/', ThreatDistributionView.as_view(), name='threat-distribution'),

    # Risk Assessment wizard — bulk create
    path('api/risk-assessments/', BulkRiskAssessmentView.as_view(), name='bulk-risk-assessment'),

    # Assessment list — all wizard-submitted batches
    path('api/assessments/', AssessmentListView.as_view(), name='assessment-list'),

    # Executive Report Builder
    path('api/executive-report/', ExecutiveReportView.as_view(), name='executive-report'),

    # Gap Analysis Dashboard (T-501)
    path('api/gap-analysis/', GapAnalysisView.as_view(), name='gap-analysis'),

    # ECC-2024 ComplianceControl endpoints
    path('api/ecc-controls/',           ControlListView.as_view(),     name='ecc-control-list'),
    path('api/ecc-controls/<int:pk>/',  ControlUpdateView.as_view(),   name='ecc-control-update'),
    path('api/ecc-frameworks/<int:pk>/', FrameworkDetailView.as_view(), name='ecc-framework-detail'),
    path('api/ecc-stats/',              ComplianceStatsView.as_view(),  name='ecc-stats'),

    # Statement of Applicability (sourced from ComplianceControl)
    path('api/compliance-controls/soa/',
         ComplianceControlSoAView.as_view(),
         name='compliance-control-soa'),

    # Compliance Control ↔ Evidence linking (per-control nested endpoints)
    path('api/compliance-controls/<int:control_id>/evidence/',
         ComplianceControlEvidenceView.as_view(),
         name='compliance-control-evidence-list'),
    path('api/compliance-controls/<int:control_id>/evidence/link/',
         ComplianceControlEvidenceLinkView.as_view(),
         name='compliance-control-evidence-link'),
    path('api/compliance-controls/<int:control_id>/evidence/upload/',
         ComplianceControlEvidenceUploadView.as_view(),
         name='compliance-control-evidence-upload'),
    path('api/compliance-controls/<int:control_id>/evidence/<int:evidence_id>/',
         ComplianceControlEvidenceUnlinkView.as_view(),
         name='compliance-control-evidence-unlink'),

    # Global Search (T-505)
    path('api/search/', GlobalSearchView.as_view(), name='global-search'),

    # Permissions Map — read-only visual map for admin (F-10)
    path('api/permissions-map/', permissions_map, name='permissions-map'),
]
