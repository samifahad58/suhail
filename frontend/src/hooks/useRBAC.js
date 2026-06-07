import { useContext } from 'react';
import AuthContext from '../context/AuthContext';
import {
  hasPermission,
  hasAnyPermission,
  hasMinimumRole,
  canAccessResource,
  getAccessibleMenuItems,
  ROLE_DISPLAY_NAMES,
  ROLE_ICONS,
  ROLES,
} from '../constants/rbac';

// Custom hook for RBAC functionality
export const useRBAC = () => {
  const { user, roles, isAuthenticated } = useContext(AuthContext);

  // Get the user's primary role (first role in the array)
  const userRole = roles && roles.length > 0 ? roles[0] : null;

  // Check if user is authenticated and has a role
  const isAuthorized = isAuthenticated && !!userRole;

  // Get user role display information
  const getRoleInfo = () => {
    if (!userRole) return null;

    return {
      role: userRole,
      displayName: ROLE_DISPLAY_NAMES[userRole] || 'Unknown Role',
      icon: ROLE_ICONS[userRole] || '👤',
      level: userRole,
    };
  };

  // Check if user has specific permission
  const checkPermission = (permission) => {
    return isAuthorized && hasPermission(userRole, permission);
  };

  // Check if user has any of the specified permissions
  const checkAnyPermission = (permissions) => {
    return isAuthorized && hasAnyPermission(userRole, permissions);
  };

  // Check if user meets minimum role requirement
  const checkMinimumRole = (minimumRole) => {
    return isAuthorized && hasMinimumRole(userRole, minimumRole);
  };

  // Check if user can access a specific resource with action
  const checkResourceAccess = (resource, action = 'view') => {
    return isAuthorized && canAccessResource(userRole, resource, action);
  };

  // Get accessible menu items based on user role
  const getAccessibleMenus = () => {
    if (!isAuthorized) return {};
    return getAccessibleMenuItems(userRole);
  };

  // Conditional rendering helper
  const can = (permission, fallback = null) => {
    return checkPermission(permission) ? true : fallback;
  };

  // Action button helper
  const canAction = (permission, fallback = false) => {
    return checkPermission(permission) ? true : fallback;
  };

  return {
    // User info
    user,
    roles,
    userRole,
    isAuthorized,

    // Role information
    getRoleInfo,

    // Permission checks
    checkPermission,
    checkAnyPermission,
    checkMinimumRole,
    checkResourceAccess,

    // Menu access
    getAccessibleMenus,

    // Rendering helpers
    can,
    canAction,

    // Constants
    ROLES,
    ROLE_DISPLAY_NAMES,
    ROLE_ICONS,
  };
};

export default useRBAC;
