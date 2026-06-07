"""
Admin views — User management, Departments, Groups, Custom Roles, Permission Matrix.
"""

from rest_framework import viewsets, filters, status
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes as drf_permission_classes
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework_simplejwt.tokens import RefreshToken

from ..models import CRMSUser, Department, CustomRole, PermissionMatrixEntry, SystemSetting
from django.contrib.auth.models import Group
from ..serializers import (
    DepartmentSerializer, UserSerializer, UserCreateSerializer,
    UserUpdateSerializer, ChangePasswordSerializer,
    GroupSerializer, CustomRoleSerializer, PermissionMatrixEntrySerializer,
    SystemSettingSerializer,
)
from ..permissions import IsAdminUser


class DepartmentViewSet(viewsets.ModelViewSet):
    """ViewSet for Department model"""
    queryset = Department.objects.select_related('parent', 'manager').all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'name': ['exact', 'icontains'],
        'code': ['exact', 'icontains'],
        'manager_name': ['icontains'],
        'parent': ['exact'],
    }
    search_fields = ['name', 'code', 'manager_name', 'description']
    ordering_fields = ['name', 'code']
    ordering = ['name']

    @action(detail=False, methods=['get'], url_path='tree')
    def tree(self, request):
        """GET /api/departments/tree/ — nested department tree"""
        departments = self.get_queryset()
        serializer = self.get_serializer(departments, many=True)

        dept_map = {d['id']: {**d, 'children': []} for d in serializer.data}
        roots = []
        for d in dept_map.values():
            parent_id = d.get('parent')
            if parent_id and parent_id in dept_map:
                dept_map[parent_id]['children'].append(d)
            else:
                roots.append(d)

        return Response(roots)


class UserViewSet(viewsets.ModelViewSet):
    """
    ViewSet for CRMSUser model — admin only.
    Provides CRUD operations with filtering and search.
    Extra actions: change_password, roles_summary, bulk_status_update, bulk_assign_role
    """
    permission_classes = [IsAuthenticated, IsAdminUser]
    queryset = CRMSUser.objects.select_related('department').all()
    serializer_class = UserSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'username': ['exact', 'icontains'],
        'email': ['exact', 'icontains'],
        'full_name': ['icontains'],
        'role': ['exact'],
        'department': ['exact'],
        'department__name': ['icontains'],
        'is_active': ['exact'],
    }
    search_fields = ['username', 'email', 'full_name', 'role']
    ordering_fields = ['username', 'full_name', 'email', 'created_at']
    ordering = ['username']

    def get_permissions(self):
        """List/retrieve: any authenticated user (needed for owner dropdowns).
           Write operations: admin only."""
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        if self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        if self.action == 'change_password':
            return ChangePasswordSerializer
        return UserSerializer

    @action(detail=True, methods=['post'], url_path='change_password')
    def change_password(self, request, pk=None):
        user = self.get_object()
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])
        return Response({'status': 'تم تغيير كلمة المرور بنجاح'})

    @action(detail=False, methods=['get'], url_path='roles_summary')
    def roles_summary(self, request):
        """Return user count per role without loading all users."""
        from django.db.models import Count
        summary = (
            CRMSUser.objects
            .values('role')
            .annotate(user_count=Count('id'))
            .order_by('role')
        )
        role_map = {r[0]: {'id': r[0], 'name_en': r[1], 'user_count': 0} for r in CRMSUser.ROLE_CHOICES}
        for row in summary:
            key = row['role']
            if key in role_map:
                role_map[key]['user_count'] = row['user_count']
            else:
                role_map[key] = {'id': key, 'name_en': key, 'user_count': row['user_count']}

        for cr in CustomRole.objects.all():
            if cr.key not in role_map:
                count = CRMSUser.objects.filter(role=cr.key).count()
                role_map[cr.key] = {'id': cr.key, 'name_en': cr.label, 'user_count': count, 'is_custom': True}

        return Response(list(role_map.values()))

    @action(detail=False, methods=['post'], url_path='bulk_status_update')
    def bulk_status_update(self, request):
        """Activate or deactivate multiple users at once."""
        user_ids = request.data.get('user_ids', [])
        is_active = request.data.get('is_active', True)
        if not user_ids:
            return Response({'error': 'user_ids مطلوبة'}, status=status.HTTP_400_BAD_REQUEST)
        updated = CRMSUser.objects.filter(id__in=user_ids).update(is_active=is_active)
        return Response({'updated': updated})

    @action(detail=False, methods=['post'], url_path='bulk_assign_role')
    def bulk_assign_role(self, request):
        """Assign the same role to multiple users."""
        user_ids = request.data.get('user_ids', [])
        role = request.data.get('role', '')
        if not user_ids or not role:
            return Response({'error': 'user_ids و role مطلوبة'}, status=status.HTTP_400_BAD_REQUEST)
        updated = CRMSUser.objects.filter(id__in=user_ids).update(role=role)
        return Response({'updated': updated})

    @action(detail=True, methods=['post'], url_path='impersonate')
    def impersonate(self, request, pk=None):
        """
        Allow a superuser to obtain JWT tokens scoped to another (non-admin)
        user for permission troubleshooting purposes.
        """
        if not request.user.is_superuser:
            return Response(
                {'error': 'Only superusers can use impersonation'},
                status=status.HTTP_403_FORBIDDEN,
            )

        target = self.get_object()

        if target.id == request.user.id:
            return Response(
                {'error': 'Cannot impersonate yourself'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if target.is_superuser or target.role == 'admin':
            return Response(
                {'error': 'Cannot impersonate admin users'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        refresh = RefreshToken.for_user(target)

        return Response({
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
            'user':    UserSerializer(target, context={'request': request}).data,
        })


class GroupViewSet(viewsets.ModelViewSet):
    """ViewSet for Django auth.Group (RBAC groups)."""
    queryset = Group.objects.prefetch_related('permissions').all()
    serializer_class = GroupSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    pagination_class = None
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']


class CustomRoleViewSet(viewsets.ModelViewSet):
    """CRUD for admin-created custom roles."""
    queryset = CustomRole.objects.all()
    serializer_class = CustomRoleSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    pagination_class = None

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class PermissionMatrixViewSet(viewsets.ModelViewSet):
    """
    CRUD for Permission Matrix entries.
    Extra action: bulk_save — replaces all entries for given roles in one POST.
    """
    queryset = PermissionMatrixEntry.objects.all()
    serializer_class = PermissionMatrixEntrySerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    pagination_class = None
    filter_backends = [DjangoFilterBackend]
    filterset_fields = {
        'role_key': ['exact'],
        'module': ['exact'],
        'action': ['exact'],
        'granted': ['exact'],
    }

    @action(detail=False, methods=['post'], url_path='bulk_save')
    def bulk_save(self, request):
        """
        Replace all permission entries.
        Body: { "entries": [ {"role_key":"admin","module":"risks","action":"view","granted":true}, ... ] }
        """
        entries = request.data.get('entries', [])
        if not isinstance(entries, list):
            return Response({'error': 'entries must be a list'}, status=status.HTTP_400_BAD_REQUEST)

        role_keys = set(e.get('role_key') for e in entries if e.get('role_key'))
        PermissionMatrixEntry.objects.filter(role_key__in=role_keys).delete()

        objs = [
            PermissionMatrixEntry(
                role_key=e['role_key'],
                module=e['module'],
                action=e['action'],
                granted=e.get('granted', False),
            )
            for e in entries
            if e.get('role_key') and e.get('module') and e.get('action')
        ]
        PermissionMatrixEntry.objects.bulk_create(objs, ignore_conflicts=True)
        return Response({'saved': len(objs)})


class SystemSettingViewSet(viewsets.ModelViewSet):
    """
    CRUD for system-wide key-value settings.
    POST /system/settings/bulk_update/ → upsert multiple settings at once.
    """
    queryset = SystemSetting.objects.all()
    serializer_class = SystemSettingSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        qs = SystemSetting.objects.all()
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)
        return qs

    @action(detail=False, methods=['post'], url_path='bulk_update')
    def bulk_update(self, request):
        settings_data = request.data.get('settings', [])
        updated = []
        for item in settings_data:
            key = item.get('key')
            if not key:
                continue
            obj, _ = SystemSetting.objects.update_or_create(
                key=key,
                defaults={
                    'value':       item.get('value', ''),
                    'label':       item.get('label', ''),
                    'category':    item.get('category', 'general'),
                    'description': item.get('description', ''),
                },
            )
            updated.append(obj)
        return Response(SystemSettingSerializer(updated, many=True).data)


# ── Default permissions template (mirrors PermissionsMatrix.jsx DEFAULT_TEMPLATES) ──
_DEFAULT_MATRIX = {
    'admin':                {m: {'view': True, 'add': True, 'change': True, 'delete': True}
                             for m in ['users', 'risks', 'compliance', 'governance', 'reports', 'audit', 'settings', 'backup']},
    'grc_manager':          {'users': {'view': True,  'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True,  'add': True,  'change': True,  'delete': False},
                             'compliance': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'governance': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'reports': {'view': True, 'add': True, 'change': False, 'delete': False},
                             'audit': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
    'governance_specialist':{'users': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'compliance': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'governance': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'reports': {'view': True, 'add': True, 'change': False, 'delete': False},
                             'audit': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
    'risk_analyst':         {'users': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'compliance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'governance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'reports': {'view': True, 'add': True, 'change': False, 'delete': False},
                             'audit': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
    'risk_owner':           {'users': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True, 'add': False, 'change': True, 'delete': False},
                             'compliance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'governance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'reports': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'audit': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
    'compliance_specialist':{'users': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'compliance': {'view': True, 'add': True, 'change': True, 'delete': False},
                             'governance': {'view': True, 'add': True, 'change': False, 'delete': False},
                             'reports': {'view': True, 'add': True, 'change': False, 'delete': False},
                             'audit': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
    'auditor':              {'users': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'risks': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'compliance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'governance': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'reports': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'audit': {'view': True, 'add': False, 'change': False, 'delete': False},
                             'settings': {'view': False, 'add': False, 'change': False, 'delete': False},
                             'backup': {'view': False, 'add': False, 'change': False, 'delete': False}},
}

_ROLE_META = {
    'admin':                 {'name_ar': 'مدير النظام',           'name_en': 'System Administrator',   'level': 'full'},
    'grc_manager':           {'name_ar': 'مدير GRC / CISO',       'name_en': 'GRC Manager / CISO',      'level': 'executive'},
    'governance_specialist': {'name_ar': 'متخصص الحوكمة',        'name_en': 'Governance Specialist',   'level': 'specialist'},
    'risk_analyst':          {'name_ar': 'محلل المخاطر',          'name_en': 'Risk Analyst',            'level': 'specialist'},
    'risk_owner':            {'name_ar': 'مالك المخاطر',          'name_en': 'Risk Owner',              'level': 'owner'},
    'compliance_specialist': {'name_ar': 'متخصص الامتثال',       'name_en': 'Compliance Specialist',   'level': 'specialist'},
    'auditor':               {'name_ar': 'المدقق الداخلي',        'name_en': 'Internal Auditor',        'level': 'specialist'},
}

_MODULES_META = {
    'users':      {'name_ar': 'المستخدمون',   'name_en': 'Users',       'icon': 'Users'},
    'risks':      {'name_ar': 'المخاطر',       'name_en': 'Risks',       'icon': 'Shield'},
    'compliance': {'name_ar': 'الامتثال',      'name_en': 'Compliance',  'icon': 'BookOpen'},
    'governance': {'name_ar': 'الحوكمة',       'name_en': 'Governance',  'icon': 'Building2'},
    'reports':    {'name_ar': 'التقارير',      'name_en': 'Reports',     'icon': 'BarChart3'},
    'audit':      {'name_ar': 'التدقيق',       'name_en': 'Audit',       'icon': 'FileText'},
    'settings':   {'name_ar': 'الإعدادات',    'name_en': 'Settings',    'icon': 'Settings'},
    'backup':     {'name_ar': 'النسخ الاحتياطي', 'name_en': 'Backup',   'icon': 'Database'},
}

_ACTIONS_META = {
    'view':   {'name_ar': 'عرض',   'name_en': 'View',   'icon': 'Eye'},
    'add':    {'name_ar': 'إنشاء', 'name_en': 'Create', 'icon': 'Plus'},
    'change': {'name_ar': 'تعديل', 'name_en': 'Edit',   'icon': 'Pencil'},
    'delete': {'name_ar': 'حذف',   'name_en': 'Delete', 'icon': 'Trash2'},
}


@api_view(['GET'])
@drf_permission_classes([IsAuthenticated, IsAdminUser])
def permissions_map(request):
    """
    GET /api/permissions-map/
    Returns the full role-permission map merged with live DB overrides and user counts.
    Read-only — editing is done through /api/permission-matrix/.
    """
    # Load live DB entries and build a lookup: {role_key: {module: {action: granted}}}
    db_entries = PermissionMatrixEntry.objects.all()
    db_matrix = {}
    for entry in db_entries:
        db_matrix.setdefault(entry.role_key, {}).setdefault(entry.module, {})[entry.action] = entry.granted

    # Live user counts per role
    builtin_role_keys = list(_ROLE_META.keys())
    role_counts = {}
    for row in (
        CRMSUser.objects
        .filter(role__in=builtin_role_keys, is_active=True)
        .values('role')
    ):
        role_counts[row['role']] = role_counts.get(row['role'], 0) + 1

    # Build response — merge defaults with DB overrides
    roles_out = {}
    for role_key, meta in _ROLE_META.items():
        default_modules = _DEFAULT_MATRIX.get(role_key, {})
        db_modules = db_matrix.get(role_key, {})

        # Merge: DB takes precedence over defaults
        merged = {}
        for mod_key in _MODULES_META:
            merged[mod_key] = dict(default_modules.get(mod_key, {'view': False, 'add': False, 'change': False, 'delete': False}))
            if mod_key in db_modules:
                merged[mod_key].update(db_modules[mod_key])

        roles_out[role_key] = {
            **meta,
            'user_count': role_counts.get(role_key, 0),
            'modules': merged,
        }

    return Response({
        'roles': roles_out,
        'modules': _MODULES_META,
        'actions': _ACTIONS_META,
    })
