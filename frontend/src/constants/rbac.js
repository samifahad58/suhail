// Role-Based Access Control (RBAC) System
// ==========================================

// Role definitions with permissions
export const ROLES = {
  ADMIN: 'admin',
  CISO: 'ciso',
  GRC_MANAGER: 'grc_manager',
  GOVERNANCE_SPECIALIST: 'governance_specialist',
  RISK_ANALYST: 'risk_analyst',
  RISK_OWNER: 'risk_owner',
  COMPLIANCE_SPECIALIST: 'compliance_specialist',
  AUDITOR: 'auditor',
  VIEWER: 'viewer',
};

// Role hierarchy for permission inheritance
export const ROLE_HIERARCHY = {
  [ROLES.ADMIN]: 100,
  [ROLES.CISO]: 90,
  [ROLES.GRC_MANAGER]: 80,
  [ROLES.GOVERNANCE_SPECIALIST]: 70,
  [ROLES.RISK_ANALYST]: 60,
  [ROLES.RISK_OWNER]: 50,
  [ROLES.COMPLIANCE_SPECIALIST]: 40,
  [ROLES.AUDITOR]: 30,
  [ROLES.VIEWER]: 10,
};

// Permission definitions
export const PERMISSIONS = {
  // Asset Management
  'assets.view': 'View assets',
  'assets.create': 'Create assets',
  'assets.edit': 'Edit assets',
  'assets.delete': 'Delete assets',
  'assets.criticality': 'Modify asset criticality',

  // Risk Management
  'risks.view': 'View risks',
  'risks.create': 'Create risks',
  'risks.edit': 'Edit risks',
  'risks.delete': 'Delete risks',
  'risks.approve': 'Approve risk mitigations',
  'risks.assess': 'Conduct risk assessments',

  // Risk Assessment
  'assessments.view': 'View assessments',
  'assessments.create': 'Create assessments',
  'assessments.edit': 'Edit assessments',
  'assessments.delete': 'Delete assessments',
  'assessments.approve': 'Approve assessments',

  // Compliance & Audit
  'compliance.view': 'View compliance data',
  'compliance.manage': 'Manage compliance frameworks',
  'compliance.audit': 'Conduct audits',
  'evidence.view': 'View evidence',
  'evidence.upload': 'Upload evidence',
  'evidence.delete': 'Delete evidence',

  // User Management
  'users.view': 'View users',
  'users.create': 'Create users',
  'users.edit': 'Edit users',
  'users.delete': 'Delete users',
  'users.roles': 'Manage user roles',
  'users.activate': 'Activate/deactivate users',

  // System Administration
  'system.settings': 'Access system settings',
  'system.backup': 'Manage system backups',
  'system.logs': 'View system logs',
  'system.maintenance': 'System maintenance',

  // Reports
  'reports.view': 'View reports',
  'reports.generate': 'Generate reports',
  'reports.export': 'Export reports',
  'reports.audit': 'Access audit reports',

  // Dashboard Access
  'dashboard.admin': 'Access admin dashboard',
  'dashboard.reports': 'Access reports dashboard',
  'dashboard.analytics': 'Access analytics dashboard',
};

// Role permissions mapping — stores permission KEYS (e.g. 'reports.export')
// so that hasPermission(role, 'reports.export') matches correctly.
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    // All permissions
    ...Object.keys(PERMISSIONS),
  ],

  [ROLES.CISO]: [
    // Asset Management
    'assets.view',
    'assets.create',
    'assets.edit',
    'assets.delete',
    'assets.criticality',
    // Risk Management
    'risks.view',
    'risks.create',
    'risks.edit',
    'risks.delete',
    'risks.approve',
    'risks.assess',
    // Risk Assessment
    'assessments.view',
    'assessments.create',
    'assessments.edit',
    'assessments.delete',
    'assessments.approve',
    // Compliance & Audit
    'compliance.view',
    'compliance.manage',
    'compliance.audit',
    'evidence.view',
    'evidence.upload',
    'evidence.delete',
    // User Management
    'users.view',
    'users.create',
    'users.edit',
    'users.roles',
    'users.activate',
    // Reports
    'reports.view',
    'reports.generate',
    'reports.export',
    'reports.audit',
    // Dashboard
    'dashboard.admin',
    'dashboard.reports',
    'dashboard.analytics',
    // System
    'system.settings',
    'system.backup',
    'system.logs',
  ],

  [ROLES.GRC_MANAGER]: [
    // Asset Management
    'assets.view',
    'assets.create',
    'assets.edit',
    'assets.criticality',
    // Risk Management
    'risks.view',
    'risks.create',
    'risks.edit',
    'risks.approve',
    'risks.assess',
    // Risk Assessment
    'assessments.view',
    'assessments.create',
    'assessments.edit',
    'assessments.approve',
    // Compliance & Audit
    'compliance.view',
    'compliance.manage',
    'evidence.view',
    'evidence.upload',
    // User Management
    'users.view',
    // Reports
    'reports.view',
    'reports.generate',
    'reports.export',
    // Dashboard
    'dashboard.admin',
    'dashboard.reports',
  ],

  [ROLES.GOVERNANCE_SPECIALIST]: [
    // Asset Management
    'assets.view',
    'assets.create',
    'assets.edit',
    // Risk Management
    'risks.view',
    'risks.create',
    'risks.edit',
    // Risk Assessment
    'assessments.view',
    'assessments.create',
    'assessments.edit',
    // Compliance & Audit
    'compliance.view',
    'compliance.manage',
    'evidence.view',
    'evidence.upload',
  ],

  [ROLES.RISK_ANALYST]: [
    // Asset Management
    'assets.view',
    // Risk Management
    'risks.view',
    'risks.create',
    'risks.edit',
    'risks.assess',
    // Risk Assessment
    'assessments.view',
    'assessments.create',
    'assessments.edit',
    // Reports
    'reports.view',
  ],

  [ROLES.RISK_OWNER]: [
    // Asset Management
    'assets.view',
    // Risk Management
    'risks.view',
    'risks.create',
    'risks.edit',
    // Risk Assessment
    'assessments.view',
    'assessments.create',
    'assessments.edit',
  ],

  [ROLES.COMPLIANCE_SPECIALIST]: [
    // Asset Management
    'assets.view',
    // Risk Management
    'risks.view',
    'risks.edit',
    // Compliance & Audit
    'compliance.view',
    'compliance.manage',
    'evidence.view',
    'evidence.upload',
    'evidence.delete',
    // Reports
    'reports.view',
    'reports.generate',
  ],

  [ROLES.AUDITOR]: [
    // Asset Management
    'assets.view',
    // Risk Management
    'risks.view',
    // Compliance & Audit
    'compliance.view',
    'compliance.audit',
    'evidence.view',
    // Reports
    'reports.view',
    'reports.audit',
  ],

  [ROLES.VIEWER]: [
    // Read-only access to most areas
    'assets.view',
    'risks.view',
    'assessments.view',
    'compliance.view',
    'evidence.view',
    'reports.view',
    'dashboard.admin',
  ],
};

// Role display names
export const ROLE_DISPLAY_NAMES = {
  [ROLES.ADMIN]: 'System Administrator',
  [ROLES.CISO]: 'Chief Information Security Officer',
  [ROLES.GRC_MANAGER]: 'GRC Manager',
  [ROLES.GOVERNANCE_SPECIALIST]: 'Governance Specialist',
  [ROLES.RISK_ANALYST]: 'Risk Analyst',
  [ROLES.RISK_OWNER]: 'Risk Owner',
  [ROLES.COMPLIANCE_SPECIALIST]: 'Compliance Specialist',
  [ROLES.AUDITOR]: 'Internal Auditor',
  [ROLES.VIEWER]: 'Viewer',
};

// Role icons for UI
export const ROLE_ICONS = {
  [ROLES.ADMIN]: '👑',
  [ROLES.CISO]: '🛡️',
  [ROLES.GRC_MANAGER]: '📊',
  [ROLES.GOVERNANCE_SPECIALIST]: '📋',
  [ROLES.RISK_ANALYST]: '⚠️',
  [ROLES.RISK_OWNER]: '🎯',
  [ROLES.COMPLIANCE_SPECIALIST]: '✅',
  [ROLES.AUDITOR]: '🔍',
  [ROLES.VIEWER]: '👁️',
};

// Helper functions
export const hasPermission = (userRole, permission) => {
  if (!userRole || !permission) return false;

  const userPermissions = ROLE_PERMISSIONS[userRole] || [];
  return userPermissions.includes(permission);
};

export const hasAnyPermission = (userRole, permissions) => {
  if (!userRole || !permissions || !Array.isArray(permissions)) return false;

  const userPermissions = ROLE_PERMISSIONS[userRole] || [];
  return permissions.some((permission) => userPermissions.includes(permission));
};

export const hasMinimumRole = (userRole, minimumRole) => {
  if (!userRole || !minimumRole) return false;

  const userLevel = ROLE_HIERARCHY[userRole] || 0;
  const minimumLevel = ROLE_HIERARCHY[minimumRole] || 0;

  return userLevel >= minimumLevel;
};

export const canAccessResource = (userRole, resource, action = 'view') => {
  const permissionKey = `${resource}.${action}`;
  return hasPermission(userRole, permissionKey);
};

export const getAccessibleMenuItems = (userRole) => {
  return {
    // Workspace items
    workspace: {
      dashboard: hasPermission(userRole, 'dashboard.admin'),
      tasks: hasPermission(userRole, 'risks.view'),
      calendar: hasPermission(userRole, 'dashboard.admin'),
    },

    // Governance & Strategy
    governance: {
      policy: hasPermission(userRole, 'compliance.manage'),
      'org-structure': hasPermission(userRole, 'users.view'),
      strategy: hasPermission(userRole, 'compliance.view'),
    },

    // Risk Management
    riskManagement: {
      risks: hasPermission(userRole, 'risks.view'),
      'risk-matrix': hasPermission(userRole, 'risks.view'),
      'risk-assessment': hasPermission(userRole, 'assessments.view'),
      'risk-library': hasPermission(userRole, 'risks.view'),
    },

    // Compliance & Audit
    compliance: {
      frameworks: hasPermission(userRole, 'compliance.view'),
      controls: hasPermission(userRole, 'compliance.manage'),
      evidence: hasPermission(userRole, 'evidence.view'),
      'internal-audit': hasPermission(userRole, 'compliance.audit'),
    },

    // Reports
    reports: {
      analytics: hasPermission(userRole, 'reports.view'),
      'audit-logs': hasPermission(userRole, 'reports.audit'),
    },

    // Administration
    administration: {
      users: hasPermission(userRole, 'users.view'),
      settings: hasPermission(userRole, 'system.settings'),
      backups: hasPermission(userRole, 'system.backup'),
    },
  };
};

export default {
  ROLES,
  ROLE_HIERARCHY,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLE_DISPLAY_NAMES,
  ROLE_ICONS,
  hasPermission,
  hasAnyPermission,
  hasMinimumRole,
  canAccessResource,
  getAccessibleMenuItems,
};
