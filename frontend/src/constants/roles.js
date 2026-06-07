// User Roles Constants - Match Backend Django Models
export const USER_ROLES = {
  ADMIN: 'admin',
  GRC_MANAGER: 'grc_manager',
  GOVERNANCE_SPECIALIST: 'governance_specialist',
  RISK_ANALYST: 'risk_analyst',
  RISK_OWNER: 'risk_owner',
  COMPLIANCE_SPECIALIST: 'compliance_specialist',
  AUDITOR: 'auditor',
};

// Unified Role Display Names (Arabic) — single source of truth
export const ROLE_DISPLAY_NAMES = {
  [USER_ROLES.ADMIN]: 'مدير النظام',
  [USER_ROLES.GRC_MANAGER]: 'مدير GRC',
  [USER_ROLES.GOVERNANCE_SPECIALIST]: 'أخصائي حوكمة',
  [USER_ROLES.RISK_ANALYST]: 'محلل المخاطر',
  [USER_ROLES.RISK_OWNER]: 'مالك المخاطر',
  [USER_ROLES.COMPLIANCE_SPECIALIST]: 'أخصائي الامتثال',
  [USER_ROLES.AUDITOR]: 'مدقق',
};

// Role English Names
export const ROLE_ENGLISH_NAMES = {
  [USER_ROLES.ADMIN]: 'System Administrator',
  [USER_ROLES.GRC_MANAGER]: 'GRC Manager / CISO',
  [USER_ROLES.GOVERNANCE_SPECIALIST]: 'Governance Specialist',
  [USER_ROLES.RISK_ANALYST]: 'Risk Analyst',
  [USER_ROLES.RISK_OWNER]: 'Risk Owner',
  [USER_ROLES.COMPLIANCE_SPECIALIST]: 'Compliance Specialist',
  [USER_ROLES.AUDITOR]: 'Auditor',
};

// Role badge colors (Tailwind classes)
export const ROLE_COLORS = {
  [USER_ROLES.ADMIN]: {
    gradient: 'from-red-500 to-red-600',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    text: 'text-red-700 dark:text-red-300',
    badge: 'bg-gradient-to-r from-red-500 to-red-600 text-white border-red-200',
  },
  [USER_ROLES.GRC_MANAGER]: {
    gradient: 'from-blue-500 to-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-700 dark:text-blue-300',
    badge: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-200',
  },
  [USER_ROLES.GOVERNANCE_SPECIALIST]: {
    gradient: 'from-purple-500 to-purple-600',
    bg: 'bg-purple-50 dark:bg-purple-900/20',
    border: 'border-purple-200 dark:border-purple-800',
    text: 'text-purple-700 dark:text-purple-300',
    badge: 'bg-gradient-to-r from-purple-500 to-purple-600 text-white border-purple-200',
  },
  [USER_ROLES.RISK_ANALYST]: {
    gradient: 'from-green-500 to-green-600',
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    text: 'text-green-700 dark:text-green-300',
    badge: 'bg-gradient-to-r from-green-500 to-green-600 text-white border-green-200',
  },
  [USER_ROLES.RISK_OWNER]: {
    gradient: 'from-orange-500 to-orange-600',
    bg: 'bg-orange-50 dark:bg-orange-900/20',
    border: 'border-orange-200 dark:border-orange-800',
    text: 'text-orange-700 dark:text-orange-300',
    badge: 'bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-200',
  },
  [USER_ROLES.COMPLIANCE_SPECIALIST]: {
    gradient: 'from-teal-500 to-teal-600',
    bg: 'bg-teal-50 dark:bg-teal-900/20',
    border: 'border-teal-200 dark:border-teal-800',
    text: 'text-teal-700 dark:text-teal-300',
    badge: 'bg-gradient-to-r from-teal-500 to-teal-600 text-white border-teal-200',
  },
  [USER_ROLES.AUDITOR]: {
    gradient: 'from-slate-500 to-slate-600',
    bg: 'bg-slate-50 dark:bg-slate-800',
    border: 'border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    badge: 'bg-gradient-to-r from-slate-500 to-slate-600 text-white border-slate-200',
  },
};

// Convenience: get Arabic label (returns key as fallback for custom roles)
export const getRoleLabel = (roleKey) => ROLE_DISPLAY_NAMES[roleKey] || roleKey;
export const getRoleColor = (roleKey) => ROLE_COLORS[roleKey] || ROLE_COLORS[USER_ROLES.AUDITOR];

// Role Hierarchy (for permission inheritance)
export const ROLE_HIERARCHY = {
  [USER_ROLES.ADMIN]: 100,
  [USER_ROLES.GRC_MANAGER]: 90,
  [USER_ROLES.GOVERNANCE_SPECIALIST]: 80,
  [USER_ROLES.RISK_ANALYST]: 70,
  [USER_ROLES.COMPLIANCE_SPECIALIST]: 60,
  [USER_ROLES.AUDITOR]: 50,
  [USER_ROLES.RISK_OWNER]: 40,
};

// Permission Levels
export const PERMISSION_LEVELS = {
  READ: 'read',
  WRITE: 'write',
  DELETE: 'delete',
  APPROVE: 'approve',
  ADMIN: 'admin',
};

// Role-based permissions mapping
export const ROLE_PERMISSIONS = {
  [USER_ROLES.ADMIN]: [
    PERMISSION_LEVELS.READ,
    PERMISSION_LEVELS.WRITE,
    PERMISSION_LEVELS.DELETE,
    PERMISSION_LEVELS.APPROVE,
    PERMISSION_LEVELS.ADMIN,
  ],
  [USER_ROLES.GRC_MANAGER]: [
    PERMISSION_LEVELS.READ,
    PERMISSION_LEVELS.WRITE,
    PERMISSION_LEVELS.DELETE,
    PERMISSION_LEVELS.APPROVE,
  ],
  [USER_ROLES.GOVERNANCE_SPECIALIST]: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
  [USER_ROLES.RISK_ANALYST]: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
  [USER_ROLES.RISK_OWNER]: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
  [USER_ROLES.COMPLIANCE_SPECIALIST]: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
  [USER_ROLES.AUDITOR]: [PERMISSION_LEVELS.READ],
};

// Route access control mapping
export const ROUTE_ACCESS = {
  // Workspace - All authenticated users
  '/dashboard': ['all'],
  '/tasks': ['all'],
  '/calendar': ['all'],

  // Governance - Leadership roles
  '/governance': [USER_ROLES.ADMIN, USER_ROLES.GRC_MANAGER, USER_ROLES.GOVERNANCE_SPECIALIST],
  '/governance/structure': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
  ],
  '/governance/assets': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
  ],
  '/governance/policies': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
  ],
  '/governance/strategy': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
  ],
  '/governance/committees': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
  ],

  // Risk Management - Risk specialists and leadership
  '/risks': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],
  '/risks/register': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],
  '/risks/assessment': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],
  '/risks/treatment': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],
  '/risks/matrix': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],
  '/risks/library': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.RISK_OWNER,
  ],

  // Compliance - Compliance specialists and leadership
  '/compliance': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],
  '/compliance/register': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],
  '/compliance/nca': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],
  '/compliance/evidence': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],
  '/compliance/controls': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],
  '/compliance/audit': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.COMPLIANCE_SPECIALIST,
    USER_ROLES.AUDITOR,
  ],

  // Reports - Most roles except Risk Owner and Auditor
  '/reports': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.COMPLIANCE_SPECIALIST,
  ],
  '/reports/executive': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.COMPLIANCE_SPECIALIST,
  ],
  '/reports/compliance': [
    USER_ROLES.ADMIN,
    USER_ROLES.GRC_MANAGER,
    USER_ROLES.GOVERNANCE_SPECIALIST,
    USER_ROLES.RISK_ANALYST,
    USER_ROLES.COMPLIANCE_SPECIALIST,
  ],
  '/audit-logs': [USER_ROLES.ADMIN],

  // System Administration - Admin only
  '/settings': [USER_ROLES.ADMIN],
  '/admin/dashboard': [USER_ROLES.ADMIN],
  '/admin/users': [USER_ROLES.ADMIN],
  '/admin/groups': [USER_ROLES.ADMIN],
  '/admin/roles': [USER_ROLES.ADMIN],
  '/admin/permissions': [USER_ROLES.ADMIN],
  '/admin/backup': [USER_ROLES.ADMIN],
  '/admin/departments': [USER_ROLES.ADMIN],
  '/admin/system': [USER_ROLES.ADMIN],
};
