"""
risks/views/ package — re-exports all public view names so that
`from risks.views import X` and `from .views import X` keep working.
"""

from .auth_views import (
    CustomTokenObtainPairView,
    CookieTokenRefreshView,
    LogoutView,
    CsrfTokenView,
    CurrentUserView,
    TokenVerifyView,
)

from .search_views import GlobalSearchView

from .admin_views import (
    DepartmentViewSet,
    UserViewSet,
    GroupViewSet,
    CustomRoleViewSet,
    PermissionMatrixViewSet,
    SystemSettingViewSet,
    permissions_map,
)

from .risk_register_views import (
    RiskLibraryViewSet,
    RiskViewSet,
    RiskRegisterViewSet,
)
from .treatment_views import (
    TreatmentPlanViewSet,
    EvidenceFileViewSet,
)
from .snapshot_assessment_views import (
    RiskSnapshotViewSet,
    BulkRiskAssessmentView,
    AssessmentListView,
    CalculateRiskScoreView,
    RiskAppetiteViewSet,
)
from .exception_views import (
    RiskExceptionViewSet,
)

from .compliance_views import (
    LegislatorViewSet,
    ComplianceFrameworkViewSet,
    ComplianceDomainViewSet,
    ComplianceSubdomainViewSet,
    ControlListView,
    ControlUpdateView,
    FrameworkDetailView,
    ComplianceStatsView,
    ComplianceControlSoAView,
    GapAnalysisView,
    EvidenceViewSet,
    ComplianceControlEvidenceView,
    ComplianceControlEvidenceLinkView,
    ComplianceControlEvidenceUploadView,
    ComplianceControlEvidenceUnlinkView,
)

from .governance_views import (
    PolicyDocumentViewSet,
    ControlLibraryViewSet,
    StrategicObjectiveViewSet,
    PolicyTemplateViewSet,
)
from .policy_notification_views import PolicyNotificationViewSet
from .policy_version_views import PolicyVersionViewSet, PolicyAcknowledgmentViewSet

from .dashboard_kpi_views import (
    DashboardKPIs,
    ThreatDistributionView,
    DashboardCacheInvalidateView,
)
from .executive_report_views import ExecutiveReportView
from .dashboard_summary_views import DashboardSummaryView

from .common_views import (
    AssetViewSet,
    ImpactCriteriaViewSet,
    LikelihoodCriteriaViewSet,
    RiskMatrixViewSet,
    NotificationViewSet,
    AuditLogViewSet,
    test_assets,
)

from .audit_views import (
    AuditPlanViewSet,
    AuditExecutionViewSet,
    AuditFindingViewSet,
    AuditEvidenceViewSet,
    NonConformityViewSet,
    AuditDashboardView,
    AuditChecklistItemViewSet,
    EvidenceRequestViewSet,
)

from .committee_views import (
    CommitteeViewSet,
    CommitteeMeetingViewSet,
    MeetingDecisionViewSet,
)

from .kri_views import KeyRiskIndicatorViewSet

from .tprm import (
    VendorViewSet,
    VendorContractViewSet,
    VendorAssessmentViewSet,
    VendorFindingViewSet,
)

__all__ = [
    # auth
    'CustomTokenObtainPairView', 'CookieTokenRefreshView', 'LogoutView',
    'CsrfTokenView', 'CurrentUserView', 'TokenVerifyView',
    # admin
    'DepartmentViewSet', 'UserViewSet', 'GroupViewSet',
    'CustomRoleViewSet', 'PermissionMatrixViewSet', 'SystemSettingViewSet',
    # risk
    'RiskLibraryViewSet', 'RiskViewSet', 'RiskRegisterViewSet',
    'TreatmentPlanViewSet', 'EvidenceFileViewSet', 'RiskSnapshotViewSet',
    'BulkRiskAssessmentView', 'AssessmentListView', 'RiskExceptionViewSet',
    'CalculateRiskScoreView',
    # compliance
    'LegislatorViewSet', 'ComplianceFrameworkViewSet',
    'ComplianceDomainViewSet', 'ComplianceSubdomainViewSet',
    'ControlListView', 'ControlUpdateView', 'FrameworkDetailView', 'ComplianceStatsView',
    'ComplianceControlSoAView', 'GapAnalysisView',
    'EvidenceViewSet',
    'ComplianceControlEvidenceView', 'ComplianceControlEvidenceLinkView',
    'ComplianceControlEvidenceUploadView', 'ComplianceControlEvidenceUnlinkView',
    # governance
    'PolicyDocumentViewSet', 'ControlLibraryViewSet', 'StrategicObjectiveViewSet', 'PolicyTemplateViewSet',
    'PolicyNotificationViewSet', 'PolicyVersionViewSet', 'PolicyAcknowledgmentViewSet',
    # dashboard
    'DashboardKPIs', 'ThreatDistributionView',
    'DashboardSummaryView', 'DashboardCacheInvalidateView',
    # common
    'AssetViewSet', 'ImpactCriteriaViewSet', 'LikelihoodCriteriaViewSet',
    'RiskMatrixViewSet', 'NotificationViewSet', 'AuditLogViewSet', 'test_assets',
    # audit
    'AuditPlanViewSet', 'AuditExecutionViewSet', 'AuditFindingViewSet',
    'AuditEvidenceViewSet', 'NonConformityViewSet', 'AuditDashboardView',
    'AuditChecklistItemViewSet', 'EvidenceRequestViewSet',
    # committees
    'CommitteeViewSet', 'CommitteeMeetingViewSet', 'MeetingDecisionViewSet',
    # search
    'GlobalSearchView',
    # kri
    'KeyRiskIndicatorViewSet',
    # tprm
    'VendorViewSet', 'VendorContractViewSet',
    'VendorAssessmentViewSet', 'VendorFindingViewSet',
]
