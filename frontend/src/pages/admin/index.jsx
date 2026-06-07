import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES } from '../../constants/roles';
import UserManagement from './UserManagement';
import SystemSettings from './SystemSettings';
import { UsersIcon, CogIcon, DocumentTextIcon } from '@heroicons/react/24/outline';

const AdminDashboard = () => {
  const { hasPermission, hasRole } = useAuth();
  const [activeTab, setActiveTab] = React.useState('users');

  // Check if user can access admin features
  const canAccessAdmin = hasPermission('can_access_settings') || hasRole(USER_ROLES.ADMIN);

  if (!canAccessAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
          <p className="mt-1 text-sm text-gray-500">
            You don{"'"}t have permission to access system administration.
          </p>
        </div>
      </div>
    );
  }

  const tabs = [
    {
      id: 'users',
      name: 'User Management',
      icon: UsersIcon,
      component: UserManagement,
    },
    {
      id: 'settings',
      name: 'System Settings',
      icon: CogIcon,
      component: SystemSettings,
    },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-semibold text-gray-900">System Administration</h1>
          <p className="mt-2 text-sm text-gray-700">
            Complete system administration and configuration management.
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mt-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
              >
                <tab.icon className="h-5 w-5 mr-2" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {activeTab === 'users' && <UserManagement />}
        {activeTab === 'settings' && <SystemSettings />}
      </div>
    </div>
  );
};

export default AdminDashboard;
