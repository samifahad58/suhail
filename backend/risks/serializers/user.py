"""
User, Department, Asset, Role & System serializers.
"""

from rest_framework import serializers
from django.contrib.auth.models import Group
from ..models import (
    Department, CRMSUser, Asset,
    StrategicObjective,
    CustomRole, PermissionMatrixEntry, SystemSetting,
)


class DepartmentSerializer(serializers.ModelSerializer):
    """Serializer for Department model"""
    parent_name = serializers.CharField(source='parent.name', read_only=True, default='')
    effective_manager_name = serializers.SerializerMethodField()
    children_count = serializers.SerializerMethodField()
    members_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            'id', 'name', 'code', 'description',
            'parent', 'parent_name',
            'manager', 'effective_manager_name',
            'manager_name',
            'children_count', 'members_count',
        ]
        read_only_fields = ['id']

    def get_effective_manager_name(self, obj) -> str:
        if obj.manager_id:
            return obj.manager.full_name
        return obj.manager_name or ''

    def get_children_count(self, obj) -> int:
        return obj.children.count()

    def get_members_count(self, obj) -> int:
        return CRMSUser.objects.filter(department=obj).count()


class StrategicObjectiveSerializer(serializers.ModelSerializer):
    """Serializer for StrategicObjective model"""
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    owner_name = serializers.SerializerMethodField()
    related_risks_count = serializers.SerializerMethodField()

    class Meta:
        model = StrategicObjective
        fields = [
            'id', 'title', 'title_en', 'description',
            'status', 'status_display', 'priority', 'priority_display',
            'progress', 'target_date', 'owner', 'owner_name',
            'related_risks', 'related_risks_count',
            'kpis', 'order', 'created_at', 'updated_at', 'created_by',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by']

    def get_owner_name(self, obj) -> str:
        return obj.owner.full_name if obj.owner_id else ''

    def get_related_risks_count(self, obj) -> int:
        return obj.related_risks.count()

class UserSerializer(serializers.ModelSerializer):
    """Serializer for CRMSUser model"""
    department_name = serializers.CharField(source='department.name', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = CRMSUser
        fields = [
            'id', 'username', 'email', 'full_name', 'role',
            'department', 'department_name', 'role_display',
            'phone', 'is_active', 'date_joined', 'is_staff'
        ]
        read_only_fields = ['id', 'date_joined']

class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer لإنشاء مستخدمين جدد عبر الإدارة"""
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = CRMSUser
        fields = ['username', 'password', 'email', 'full_name', 'role', 'department', 'is_active']

    def create(self, validated_data):
        # استخدام create_user لضمان تشفير كلمة المرور بشكل صحيح
        user = CRMSUser.objects.create_user(**validated_data)
        return user

class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer لتحديث بيانات المستخدمين"""
    class Meta:
        model = CRMSUser
        fields = ['username', 'email', 'full_name', 'role', 'department', 'phone', 'is_active']

class GroupSerializer(serializers.ModelSerializer):
    """Serializer لإدارة الأدوار والصلاحيات (RBAC)"""
    permissions_count = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ['id', 'name', 'permissions', 'permissions_count']

    def get_permissions_count(self, obj) -> int:
        return obj.permissions.count()

class AssetSerializer(serializers.ModelSerializer):
    """Serializer for Asset model"""
    class Meta:
        model = Asset
        fields = '__all__'
        read_only_fields = ['id']


class CustomRoleSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()

    def get_created_by_name(self, obj) -> str:
        if obj.created_by:
            return obj.created_by.full_name
        return ''

    class Meta:
        model = CustomRole
        fields = ['id', 'key', 'label', 'color', 'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['id', 'created_at', 'created_by']


class PermissionMatrixEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = PermissionMatrixEntry
        fields = ['id', 'role_key', 'module', 'action', 'granted']
        read_only_fields = ['id']


class ChangePasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(required=True, min_length=6)


class SystemSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSetting
        fields = ['id', 'key', 'value', 'label', 'category', 'description', 'updated_at']
        read_only_fields = ['id', 'updated_at']
