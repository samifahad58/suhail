"""
CRMS RBAC Permissions System
Implements role-based access control for all system components
Role values match CRMSUser.ROLE_CHOICES database keys
"""

from rest_framework import permissions

# Role definitions — values MUST match CRMSUser.ROLE_CHOICES database keys
USER_ROLES = {
    'ADMIN': 'admin',
    'GRC_MANAGER': 'grc_manager',
    'GOVERNANCE_SPECIALIST': 'governance_specialist',
    'RISK_ANALYST': 'risk_analyst',
    'RISK_OWNER': 'risk_owner',
    'COMPLIANCE_SPECIALIST': 'compliance_specialist',
    'AUDITOR': 'auditor',
}


class IsAdminUser(permissions.BasePermission):
    """Allows access only to admin users (is_staff, is_superuser, or role == admin)."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            (
                request.user.is_staff or
                request.user.is_superuser or
                getattr(request.user, 'role', None) == USER_ROLES['ADMIN']
            )
        )


class IsCISOUser(permissions.BasePermission):
    """Allows access to GRC Manager/CISO users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['GRC_MANAGER']
        )


class IsGRCManager(permissions.BasePermission):
    """Allows access to GRC Manager/CISO users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['GRC_MANAGER']
        )


class IsGovernanceSpecialist(permissions.BasePermission):
    """Allows access only to Governance Specialist users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['GOVERNANCE_SPECIALIST']
        )


class IsRiskSpecialist(permissions.BasePermission):
    """Allows access only to Risk Analyst users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['RISK_ANALYST']
        )


class IsRiskOwner(permissions.BasePermission):
    """Allows access only to Risk Owner users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['RISK_OWNER']
        )


class IsComplianceSpecialist(permissions.BasePermission):
    """Allows access only to Compliance Specialist users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['COMPLIANCE_SPECIALIST']
        )


class CanManageEvidence(permissions.BasePermission):
    """
    Write access to evidence linking endpoints (link / unlink / upload /
    bulk-link / review / destroy). Granted to admins, GRC managers and
    compliance specialists; everyone else gets read-only via the parent
    IsAuthenticated check.
    """
    allowed_roles = {
        USER_ROLES['ADMIN'],
        USER_ROLES['GRC_MANAGER'],
        USER_ROLES['COMPLIANCE_SPECIALIST'],
    }

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if user.is_staff or user.is_superuser:
            return True
        return getattr(user, 'role', None) in self.allowed_roles


class IsInternalAuditor(permissions.BasePermission):
    """Allows access only to Auditor users."""
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.role == USER_ROLES['AUDITOR']
        )


class IsLeadershipUser(permissions.BasePermission):
    """Allows access to leadership roles (GRC Manager/CISO)."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role == USER_ROLES['GRC_MANAGER']


class IsSpecialistUser(permissions.BasePermission):
    """Allows access to specialist roles (Risk Analyst, Compliance, Governance)."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in [
            USER_ROLES['RISK_ANALYST'],
            USER_ROLES['COMPLIANCE_SPECIALIST'],
            USER_ROLES['GOVERNANCE_SPECIALIST'],
        ]


class CanReadRisk(permissions.BasePermission):
    """Allows read access to risk data."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.role == USER_ROLES['ADMIN']:
            return True
        if request.user.role == USER_ROLES['GRC_MANAGER']:
            return True
        if request.user.role in [USER_ROLES['RISK_ANALYST'], USER_ROLES['RISK_OWNER']]:
            return True
        return False


class CanWriteRisk(permissions.BasePermission):
    """Allows write/edit access to risk data."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.role == USER_ROLES['ADMIN']:
            return True
        if request.user.role == USER_ROLES['GRC_MANAGER']:
            return True
        if request.user.role in [USER_ROLES['RISK_ANALYST'], USER_ROLES['RISK_OWNER']]:
            return True
        return False


class CanDeleteRisk(permissions.BasePermission):
    """Allows delete access to risk data. Only Admin."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.is_staff or request.user.role == USER_ROLES['ADMIN']


class CanApproveRisk(permissions.BasePermission):
    """Allows approval access to risk data."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff or request.user.role == USER_ROLES['ADMIN']:
            return True
        if request.user.role == USER_ROLES['GRC_MANAGER']:
            return True
        return False


# ── Object-level permissions ───────────────────────────────────────────────────

class RiskObjectPermission(permissions.BasePermission):
    """
    Request-level and object-level permissions for RiskRegister.

    - All authenticated users may issue safe (read) requests;
      the queryset filters what each role can actually see.
    - Only admin/grc_manager/risk_analyst/risk_owner may write.
    - risk_owner may only access risks they are listed on
      (owner_primary or owner_secondary).
    - auditor/governance_specialist/compliance_specialist have read-only access.
    """

    _WRITE_ROLES = frozenset({'admin', 'grc_manager', 'risk_analyst', 'risk_owner'})
    _READ_ALL_ROLES = frozenset({
        'admin', 'grc_manager', 'risk_analyst',
        'governance_specialist', 'compliance_specialist', 'auditor',
    })

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        role = getattr(request.user, 'role', None)
        return request.user.is_staff or role in self._WRITE_ROLES

    def has_object_permission(self, request, view, obj):
        user = request.user
        role = getattr(user, 'role', None)

        if user.is_staff or role == 'admin':
            return True

        is_owner = (
            obj.owner_primary_id == user.id
            or (
                obj.owner_secondary_id is not None
                and obj.owner_secondary_id == user.id
            )
        )

        if request.method in permissions.SAFE_METHODS:
            if role in self._READ_ALL_ROLES:
                return True
            return role == 'risk_owner' and is_owner

        # Write / destructive methods
        if role in {'grc_manager', 'risk_analyst'}:
            return True
        return role == 'risk_owner' and is_owner


class AuditPermission(permissions.BasePermission):
    """
    Audit permissions:
    - admin, grc_manager, auditor: كامل الصلاحيات
    - risk_owner: read-only
    - باقي الأدوار: read-only
    """

    _WRITE_ROLES = frozenset({'admin', 'grc_manager', 'auditor'})

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser or request.user.is_staff:
            return True
        user_role = getattr(request.user, 'role', None)
        if user_role in self._WRITE_ROLES:
            return True
        return request.method in permissions.SAFE_METHODS

    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.is_superuser or user.is_staff:
            return True
        user_role = getattr(user, 'role', None)
        if user_role in self._WRITE_ROLES:
            return True
        return request.method in permissions.SAFE_METHODS


class EvidencePermission(permissions.BasePermission):
    """
    صلاحيات رفع أدلة التدقيق:
    - admin, grc_manager, auditor: كامل الصلاحيات (رفع، حذف، تحميل)
    - risk_owner: رفع الأدلة + حذف أدلته فقط
    - باقي الأدوار: قراءة وتحميل فقط
    """

    _FULL_ACCESS_ROLES = frozenset({'admin', 'grc_manager', 'auditor'})

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.method in permissions.SAFE_METHODS:
            return True

        user = request.user
        if user.is_superuser or user.is_staff:
            return True

        user_role = getattr(user, 'role', None)

        if user_role in self._FULL_ACCESS_ROLES:
            return True

        # risk_owner: رفع أدلة مسموح (POST)
        if user_role == 'risk_owner' and request.method == 'POST':
            return True

        return False

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        user = request.user
        if user.is_superuser or user.is_staff:
            return True

        user_role = getattr(user, 'role', None)
        if user_role in self._FULL_ACCESS_ROLES:
            return True

        # risk_owner يحذف فقط الأدلة التي رفعها بنفسه
        if user_role == 'risk_owner':
            return obj.uploaded_by_id == user.id

        return False


class VendorPermission(permissions.BasePermission):
    """
    TPRM permissions:
    - admin, grc_manager: full CRUD on vendors, contracts, assessments, findings
    - every other authenticated role: read-only
    """

    _WRITE_ROLES = frozenset({'admin', 'grc_manager'})

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser or request.user.is_staff:
            return True
        if request.method in permissions.SAFE_METHODS:
            return True
        return getattr(request.user, 'role', None) in self._WRITE_ROLES

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        user = request.user
        if user.is_superuser or user.is_staff:
            return True
        return getattr(user, 'role', None) in self._WRITE_ROLES


class TreatmentPlanObjectPermission(permissions.BasePermission):
    """
    Request-level and object-level permissions for TreatmentPlan.

    - risk_owner may only access treatment plans for risks they own.
    - auditor/governance_specialist/compliance_specialist have read-only access.
    """

    _WRITE_ROLES = frozenset({'admin', 'grc_manager', 'risk_analyst', 'risk_owner'})
    _READ_ALL_ROLES = frozenset({
        'admin', 'grc_manager', 'risk_analyst',
        'governance_specialist', 'compliance_specialist', 'auditor',
    })

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        role = getattr(request.user, 'role', None)
        return request.user.is_staff or role in self._WRITE_ROLES

    def has_object_permission(self, request, view, obj):
        user = request.user
        role = getattr(user, 'role', None)

        if user.is_staff or role == 'admin':
            return True

        risk = obj.risk
        is_owner = risk is not None and (
            risk.owner_primary_id == user.id
            or (
                risk.owner_secondary_id is not None
                and risk.owner_secondary_id == user.id
            )
        )

        if request.method in permissions.SAFE_METHODS:
            if role in self._READ_ALL_ROLES:
                return True
            return role == 'risk_owner' and is_owner

        # Write / destructive methods
        if role in {'grc_manager', 'risk_analyst'}:
            return True
        return role == 'risk_owner' and is_owner
