from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings


class Department(models.Model):
    """Administrative departments"""
    name = models.CharField(max_length=100, verbose_name="Department Name")
    code = models.CharField(max_length=20, unique=True, verbose_name="Department Code")
    manager_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Manager Name (legacy)")
    parent = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='children',
        verbose_name='Parent Department',
    )
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='managed_departments',
        verbose_name='Manager',
    )
    description = models.TextField(blank=True, verbose_name='Description')

    class Meta:
        db_table = 'departments'
        verbose_name = "Department"
        verbose_name_plural = "Departments"

    def __str__(self):
        return f"{self.name} ({self.code})"


class CRMSUser(AbstractUser):
    """Extended User model for CRMS system with RBAC"""
    ROLE_CHOICES = [
        ('admin', 'System Administrator'),
        ('grc_manager', 'GRC Manager/CISO'),
        ('governance_specialist', 'Governance Specialist'),
        ('risk_analyst', 'Risk Analyst'),
        ('risk_owner', 'Risk Owner'),
        ('compliance_specialist', 'Compliance Specialist'),
        ('auditor', 'Auditor'),
    ]

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=100, verbose_name="Full Name")
    role = models.CharField(max_length=30, choices=ROLE_CHOICES, default='risk_owner')
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'full_name']

    # Avoid reverse accessor conflicts
    groups = models.ManyToManyField(
        'auth.Group',
        verbose_name='groups',
        blank=True,
        help_text='The groups this user belongs to.',
        related_name="crms_user_set",
        related_query_name="crms_user",
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        verbose_name='user permissions',
        blank=True,
        help_text='Specific permissions for this user.',
        related_name="crms_user_set",
        related_query_name="crms_user",
    )

    class Meta:
        db_table = 'users'
        verbose_name = "User"
        verbose_name_plural = "Users"

    def __str__(self):
        return f"{self.full_name} ({self.email})"


class CustomRole(models.Model):
    """
    Admin-created custom roles beyond the 7 built-in ROLE_CHOICES.
    These extend the system's RBAC without touching CRMSUser.ROLE_CHOICES.
    """
    key = models.CharField(max_length=50, unique=True, verbose_name="Role Key (English)")
    label = models.CharField(max_length=100, verbose_name="Role Label (Arabic)")
    color = models.CharField(max_length=30, default='from-gray-500 to-gray-600', verbose_name="Gradient Color")
    created_by = models.ForeignKey(
        'CRMSUser', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='created_roles',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'custom_roles'
        verbose_name = "Custom Role"
        verbose_name_plural = "Custom Roles"
        ordering = ['label']

    def __str__(self):
        return f"{self.label} ({self.key})"


class PermissionMatrixEntry(models.Model):
    """
    Stores per-role permission grants for the admin permissions matrix.
    Each row = one (role_key, module, action) combination.
    """
    role_key = models.CharField(max_length=50, db_index=True, verbose_name="Role Key")
    module = models.CharField(max_length=100, verbose_name="Module Name")
    action = models.CharField(max_length=50, verbose_name="Action")
    granted = models.BooleanField(default=False, verbose_name="Granted")

    class Meta:
        db_table = 'permission_matrix'
        verbose_name = "Permission Matrix Entry"
        verbose_name_plural = "Permission Matrix Entries"
        unique_together = ['role_key', 'module', 'action']
        indexes = [
            models.Index(fields=['role_key']),
        ]

    def __str__(self):
        status = 'granted' if self.granted else 'denied'
        return f"{self.role_key} | {self.module}.{self.action} → {status}"


class SystemSetting(models.Model):
    """
    Key-value store for system-wide configuration settings.
    """
    key = models.CharField(max_length=100, unique=True, verbose_name="Setting Key")
    value = models.TextField(blank=True, default='', verbose_name="Value")
    label = models.CharField(max_length=200, blank=True, default='', verbose_name="Display Label")
    category = models.CharField(max_length=100, blank=True, default='general', verbose_name="Category")
    description = models.TextField(blank=True, default='', verbose_name="Description")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'system_settings'
        verbose_name = "System Setting"
        verbose_name_plural = "System Settings"
        ordering = ['category', 'key']

    def __str__(self):
        return f"{self.category}/{self.key} = {self.value[:50]}"
