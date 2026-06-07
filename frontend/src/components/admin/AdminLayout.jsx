import React from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES } from '../../constants/roles';
import SuhailLogo from '../common/SuhailLogo';
import {
  Users,
  Settings,
  FileText,
  Shield,
  AlertTriangle,
  Database,
  UserCheck,
  Lock,
  BarChart3,
  TrendingUp,
  Gavel,
} from 'lucide-react';

const AdminLayout = ({ title }) => {
  const { hasPermission, hasRole, logout } = useAuth();
  const location = useLocation();

  // Check if user can access admin features
  const canAccessAdmin = hasPermission('can_access_settings') || hasRole(USER_ROLES.ADMIN);

  const isActive = (path) => location.pathname.includes(path);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 sidebar">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <SuhailLogo size={44} />
            <div>
              <h2 className="text-xl font-bold text-gray-900">سهيل</h2>
              <p className="text-sm text-gray-600">منصة GRC متكاملة</p>
            </div>
          </div>
        </div>

        <nav className="mt-5 px-3">
          <div className="space-y-1">
            <h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              لوحة التحكم
            </h3>
            <Link
              to="/admin"
              className={`sidebar-link flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive('/admin') &&
                !isActive('/admin/users') &&
                !isActive('/admin/groups') &&
                !isActive('/admin/roles') &&
                !isActive('/admin/permissions') &&
                !isActive('/admin/settings') &&
                !isActive('/admin/backups')
                  ? 'active'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Shield className="h-5 w-5 mr-3" />
              Dashboard
            </Link>
            <Link
              to="/admin/users"
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive('/admin/users')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Users className="h-5 w-5 mr-3" />
              User Management
            </Link>
            <Link
              to="/admin/permissions"
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive('/admin/permissions') ||
                isActive('/admin/roles') ||
                isActive('/admin/groups')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Lock className="h-5 w-5 mr-3" />
              الأدوار والصلاحيات
            </Link>
            <Link
              to="/admin/settings"
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive('/admin/settings')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Settings className="h-5 w-5 mr-3" />
              System Settings
            </Link>
            <Link
              to="/admin/backup"
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive('/admin/backup')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Database className="h-5 w-5 mr-3" />
              Backup Management
            </Link>
          </div>

          {/* Risk & Governance Section */}
          <div className="mt-6 px-3">
            <h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              إدارة المخاطر والحوكمة
            </h3>
            <div className="mt-3 space-y-1">
              <Link
                to="/dashboard/risks"
                className={`sidebar-link flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive('/dashboard/risks')
                    ? 'active'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <TrendingUp className="h-5 w-5 mr-3" />
                سجل المخاطر
              </Link>
              <Link
                to="/dashboard/governance"
                className={`sidebar-link flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive('/dashboard/governance')
                    ? 'active'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Gavel className="h-5 w-5 mr-3" />
                الحوكمة
              </Link>
            </div>
          </div>
        </nav>

        {/* Logout Button */}
        <div className="mt-8 px-3">
          <button
            onClick={logout}
            className="w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <svg className="h-5 w-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="header">
          <div className="px-6 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{title || 'لوحة التحكم'}</h2>
                <p className="text-sm text-gray-600">إدارة وتكوين إعدادات منصة سهيل.</p>
              </div>
              <div className="flex items-center space-x-4">
                {canAccessAdmin ? (
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                      color: 'white',
                    }}
                  >
                    مدير النظام
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    {hasRole(USER_ROLES.ADMIN) ? 'مدير' : 'مستخدم'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="content-area">
          <div className="bg-white shadow rounded-lg p-6">
            {canAccessAdmin ? (
              <Outlet />
            ) : (
              <div className="text-center py-12">
                <AlertTriangle className="mx-auto h-12 w-12 text-red-400" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">Access Denied</h3>
                <p className="mt-2 text-sm text-gray-500">
                  You don{"'"}t have permission to access system administration.
                </p>
                <p className="mt-4 text-sm text-gray-600">
                  Please contact your system administrator if you need access to these features.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
