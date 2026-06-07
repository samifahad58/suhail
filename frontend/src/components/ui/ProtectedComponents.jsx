import React from 'react';
import { NavLink } from 'react-router-dom';
import { useRBAC } from '../../hooks/useRBAC';

/**
 * ProtectedButton - A button that is disabled or hidden based on user permissions
 *
 * @param {string} permission - The permission required to use this button
 * @param {React.ReactNode} children - The button content
 * @param {boolean} disabled - Whether to disable the button (default: false)
 * @param {React.ReactNode} fallback - What to render if user doesn't have permission (default: null)
 * @param {string} tooltip - Tooltip text to show when disabled due to permissions
 * @param {Object} props - Additional button props
 */
export const ProtectedButton = ({
  permission,
  children,
  disabled = false,
  fallback = null,
  tooltip = 'You do not have permission for this action',
  ...props
}) => {
  const { checkPermission } = useRBAC();
  const hasAccess = checkPermission(permission);

  if (!hasAccess) {
    return fallback;
  }

  return (
    <button
      {...props}
      disabled={disabled || !hasAccess}
      title={!hasAccess ? tooltip : props.title}
      className={`${props.className || ''} ${!hasAccess ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );
};

/**
 * ProtectedComponent - A component wrapper that only renders if user has permission
 *
 * @param {string} permission - The permission required to view this component
 * @param {React.ReactNode} children - The component content
 * @param {React.ReactNode} fallback - What to render if user doesn't have permission (default: null)
 * @param {Object} props - Additional wrapper props
 */
export const ProtectedComponent = ({ permission, children, fallback = null, ...props }) => {
  const { checkPermission } = useRBAC();
  const hasAccess = checkPermission(permission);

  if (!hasAccess) {
    return fallback;
  }

  return <div {...props}>{children}</div>;
};

/**
 * ProtectedLink - A link that only renders if user has permission
 *
 * @param {string} permission - The permission required to access this link
 * @param {React.ReactNode} children - The link content
 * @param {React.ReactNode} fallback - What to render if user doesn't have permission (default: null)
 * @param {Object} props - Additional link props
 */
export const ProtectedLink = ({ permission, children, fallback = null, ...props }) => {
  const { checkPermission } = useRBAC();
  const hasAccess = checkPermission(permission);

  if (!hasAccess) {
    return fallback;
  }

  return <a {...props}>{children}</a>;
};

/**
 * ProtectedNavLink - A React Router NavLink that only renders if user has permission
 *
 * @param {string} permission - The permission required to access this route
 * @param {React.ReactNode} children - The link content
 * @param {React.ReactNode} fallback - What to render if user doesn't have permission (default: null)
 * @param {Object} props - Additional NavLink props
 */
export const ProtectedNavLink = ({ permission, children, fallback = null, to, ...props }) => {
  const { checkPermission } = useRBAC();
  const hasAccess = checkPermission(permission);

  if (!hasAccess) {
    return fallback;
  }

  return to ? (
    <NavLink to={to} {...props}>
      {children}
    </NavLink>
  ) : (
    <div {...props}>{children}</div>
  );
};

/**
 * RoleBasedComponent - A component that renders different content based on user role
 *
 * @param {Object} roleComponents - Object mapping roles to components
 * @param {React.ReactNode} defaultComponent - Default component if no role matches
 * @param {Object} props - Additional wrapper props
 */
export const RoleBasedComponent = ({ roleComponents = {}, defaultComponent = null, ...props }) => {
  const { userRole } = useRBAC();

  const Component = roleComponents[userRole] || defaultComponent;

  return Component ? (
    <div {...props}>
      <Component />
    </div>
  ) : null;
};

/**
 * MinimumRoleComponent - A component that only renders if user meets minimum role requirement
 *
 * @param {string} minimumRole - The minimum role required
 * @param {React.ReactNode} children - The component content
 * @param {React.ReactNode} fallback - What to render if user doesn't meet requirement (default: null)
 * @param {Object} props - Additional wrapper props
 */
export const MinimumRoleComponent = ({ minimumRole, children, fallback = null, ...props }) => {
  const { checkMinimumRole } = useRBAC();
  const meetsRequirement = checkMinimumRole(minimumRole);

  if (!meetsRequirement) {
    return fallback;
  }

  return <div {...props}>{children}</div>;
};

export default {
  ProtectedButton,
  ProtectedComponent,
  ProtectedLink,
  ProtectedNavLink,
  RoleBasedComponent,
  MinimumRoleComponent,
};
