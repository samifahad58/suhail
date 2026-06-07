import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useRBAC } from '../hooks/useRBAC';
import { ROLE_DISPLAY_NAMES, ROLE_ICONS } from '../constants/rbac';
import {
  User,
  Shield,
  Settings,
  Clock,
  Mail,
  Phone,
  MapPin,
  Building,
  Briefcase,
} from 'lucide-react';

const UserProfilePage = () => {
  const { user } = useAuth();
  const { getRoleInfo, checkPermission } = useRBAC();

  const roleInfo = getRoleInfo();

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">الملف الشخصي</h1>
          <p className="text-gray-400">إدارة معلومات حسابك وصلاحياتك</p>
        </div>

        {/* User Information Card */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center text-2xl font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="ml-6">
              <h2 className="text-2xl font-bold">{user?.name || 'Unknown'}</h2>
              <p className="text-gray-400">{user?.email || 'No email'}</p>
              <div className="flex items-center mt-2">
                <span className="text-2xl mr-2">{roleInfo?.icon || '👤'}</span>
                <span className="text-lg font-medium">
                  {roleInfo?.displayName || 'Unknown Role'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <Mail className="w-5 h-5 text-blue-400 mr-2" />
                <span className="text-sm text-gray-300">البريد الإلكتروني</span>
              </div>
              <p className="text-white">{user?.email || 'Not provided'}</p>
            </div>

            <div className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <Phone className="w-5 h-5 text-green-400 mr-2" />
                <span className="text-sm text-gray-300">رقم الهاتف</span>
              </div>
              <p className="text-white">{user?.phone || 'Not provided'}</p>
            </div>

            <div className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <Building className="w-5 h-5 text-purple-400 mr-2" />
                <span className="text-sm text-gray-300">القسم</span>
              </div>
              <p className="text-white">{user?.department || 'Not specified'}</p>
            </div>
          </div>

          <div className="bg-gray-700 rounded-lg p-4">
            <div className="flex items-center mb-2">
              <Clock className="w-5 h-5 text-yellow-400 mr-2" />
              <span className="text-sm text-gray-300">تاريخ الإنشاء</span>
            </div>
            <p className="text-white">
              {user?.created_at ? new Date(user.created_at).toLocaleDateString('ar-SA') : 'Unknown'}
            </p>
          </div>

          <div className="bg-gray-700 rounded-lg p-4">
            <div className="flex items-center mb-2">
              <Clock className="w-5 h-5 text-blue-400 mr-2" />
              <span className="text-sm text-gray-300">آخر تسجيل دخول</span>
            </div>
            <p className="text-white">
              {user?.last_login ? new Date(user.last_login).toLocaleDateString('ar-SA') : 'Unknown'}
            </p>
          </div>
        </div>

        {/* Permissions Overview */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Shield className="w-6 h-6 text-green-400 mr-2" />
            الصلاحيات المتاحة
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Asset Management */}
            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3 text-blue-400">إدارة الأصول</h4>
              <div className="space-y-2 text-sm">
                <div
                  className={`flex items-center ${checkPermission('assets.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('assets.view') ? '✓' : '✗'} عرض الأصول
                </div>
                <div
                  className={`flex items-center ${checkPermission('assets.create') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('assets.create') ? '✓' : '✗'} إنشاء أصول
                </div>
                <div
                  className={`flex items-center ${checkPermission('assets.edit') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('assets.edit') ? '✓' : '✗'} تعديل الأصول
                </div>
                <div
                  className={`flex items-center ${checkPermission('assets.delete') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('assets.delete') ? '✓' : '✗'} حذف الأصول
                </div>
              </div>
            </div>

            {/* Risk Management */}
            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3 text-orange-400">إدارة المخاطر</h4>
              <div className="space-y-2 text-sm">
                <div
                  className={`flex items-center ${checkPermission('risks.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('risks.view') ? '✓' : '✗'} عرض المخاطر
                </div>
                <div
                  className={`flex items-center ${checkPermission('risks.create') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('risks.create') ? '✓' : '✗'} إنشاء مخاطر
                </div>
                <div
                  className={`flex items-center ${checkPermission('risks.edit') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('risks.edit') ? '✓' : '✗'} تعديل المخاطر
                </div>
                <div
                  className={`flex items-center ${checkPermission('risks.approve') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('risks.approve') ? '✓' : '✗'} اعتماد معالجة المخاطر
                </div>
              </div>
            </div>

            {/* Compliance */}
            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3 text-purple-400">الامتثال</h4>
              <div className="space-y-2 text-sm">
                <div
                  className={`flex items-center ${checkPermission('compliance.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('compliance.view') ? '✓' : '✗'} عرض الامتثال
                </div>
                <div
                  className={`flex items-center ${checkPermission('compliance.manage') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('compliance.manage') ? '✓' : '✗'} إدارة الامتثال
                </div>
                <div
                  className={`flex items-center ${checkPermission('evidence.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('evidence.view') ? '✓' : '✗'} عرض الأدلة
                </div>
              </div>
            </div>

            {/* Reports */}
            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3 text-green-400">التقارير</h4>
              <div className="space-y-2 text-sm">
                <div
                  className={`flex items-center ${checkPermission('reports.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('reports.view') ? '✓' : '✗'} عرض التقارير
                </div>
                <div
                  className={`flex items-center ${checkPermission('reports.generate') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('reports.generate') ? '✓' : '✗'} إنشاء تقارير
                </div>
                <div
                  className={`flex items-center ${checkPermission('reports.export') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('reports.export') ? '' : '✗'} تصدير التقارير
                </div>
              </div>
            </div>

            {/* User Management */}
            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="font-semibold mb-3 text-red-400">إدارة المستخدمين</h4>
              <div className="space-y-2 text-sm">
                <div
                  className={`flex items-center ${checkPermission('users.view') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('users.view') ? '✓' : '✗'} عرض المستخدمين
                </div>
                <div
                  className={`flex items-center ${checkPermission('users.create') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('users.create') ? '✓' : '✗'} إنشاء مستخدمين
                </div>
                <div
                  className={`flex items-center ${checkPermission('users.edit') ? 'text-green-400' : 'text-red-400'}`}
                >
                  {checkPermission('users.edit') ? '✓' : '✗'} تعديل المستخدمين
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-xl font-bold mb-4">إجراءات سريعة</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
              <Settings className="w-5 h-5 mr-2 inline" />
              تعديل الملف الشخصي
            </button>
            <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors">
              <Shield className="w-5 h-5 mr-2 inline" />
              تغيير كلمة المرور
            </button>
            <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors">
              <User className="w-5 h-5 mr-2 inline" />
              إعدادات الإشعارات
            </button>
            <button className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition-colors">
              <MapPin className="w-5 h-5 mr-2 inline" />
              تفضيلات اللغة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfilePage;
