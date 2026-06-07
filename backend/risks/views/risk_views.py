"""
Risk Views — thin re-export stub.

All logic has been moved to:
  - risk_register_views.py        →  RiskLibraryViewSet, RiskViewSet, RiskRegisterViewSet
  - treatment_views.py            →  TreatmentPlanViewSet, EvidenceFileViewSet
  - snapshot_assessment_views.py  →  RiskSnapshotViewSet, BulkRiskAssessmentView,
                                     AssessmentListView, CalculateRiskScoreView, RiskAppetiteViewSet
  - exception_views.py            →  RiskExceptionViewSet
"""

from .risk_register_views import RiskLibraryViewSet, RiskViewSet, RiskRegisterViewSet  # noqa: F401
from .treatment_views import TreatmentPlanViewSet, EvidenceFileViewSet  # noqa: F401
from .snapshot_assessment_views import (  # noqa: F401
    RiskSnapshotViewSet, BulkRiskAssessmentView,
    AssessmentListView, CalculateRiskScoreView, RiskAppetiteViewSet,
)
from .exception_views import RiskExceptionViewSet  # noqa: F401

__all__ = [
    'RiskLibraryViewSet', 'RiskViewSet', 'RiskRegisterViewSet',
    'TreatmentPlanViewSet', 'EvidenceFileViewSet',
    'RiskSnapshotViewSet', 'BulkRiskAssessmentView',
    'AssessmentListView', 'CalculateRiskScoreView', 'RiskAppetiteViewSet',
    'RiskExceptionViewSet',
]
