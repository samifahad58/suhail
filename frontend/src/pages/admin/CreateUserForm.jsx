import React, { useState } from 'react';
import { Eye, EyeOff, Save, X } from 'lucide-react';
import { userAPI, departmentAPI } from '../../services/systemAPI';
import { Button, LoadingSpinner, ErrorMessage } from '../../components/ui';

export default function CreateUserForm({ onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    confirm_password: '',
    department: '',
    role: '',
    is_active: true,
  });

  const t = (key) => {
    const translations = {
      'createUser.title': 'إضافة مستخدم جديد',
      'createUser.username': 'اسم المستخدم',
      'createUser.email': 'البريد الإلكتروني',
      'createUser.fullName': 'الاسم الكامل',
      'createUser.password': 'كلمة المرور',
      'createUser.confirmPassword': 'تأكيد كلمة المرور',
      'createUser.department': 'القسم',
      'createUser.role': 'الدور',
      'createUser.active': 'نشط',
      'createUser.save': 'حفظ',
      'createUser.cancel': 'إلغاء',
      'createUser.saving': 'جاري الحفظ...',
      'createUser.selectDepartment': 'اختر القسم',
      'createUser.selectRole': 'اختر الدور',
      'createUser.passwordMismatch': 'كلمات المرور غير متطابقة',
      'createUser.required': 'هذا الحقل مطلوب',
      'createUser.emailInvalid': 'البريد الإلكتروني غير صحيح',
      'createUser.success': 'تم إنشاء المستخدم بنجاح',
    };
    return translations[key] || key;
  };

  React.useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const data = await departmentAPI.getDepartments();
      setDepartments(data.results || data);
    } catch (err) {
      console.error('Error loading departments:', err);
    }
  };

  const validateForm = () => {
    if (!formData.username.trim()) {
      setError(t('createUser.required') + ': ' + t('createUser.username'));
      return false;
    }
    if (!formData.email.trim()) {
      setError(t('createUser.required') + ': ' + t('createUser.email'));
      return false;
    }
    if (!formData.email.includes('@')) {
      setError(t('createUser.emailInvalid'));
      return false;
    }
    if (!formData.full_name.trim()) {
      setError(t('createUser.required') + ': ' + t('createUser.fullName'));
      return false;
    }
    if (!formData.password) {
      setError(t('createUser.required') + ': ' + t('createUser.password'));
      return false;
    }
    if (formData.password.length < 8) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return false;
    }
    if (formData.password !== formData.confirm_password) {
      setError(t('createUser.passwordMismatch'));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setLoading(true);
      setError(null);

      const userData = {
        username: formData.username.trim(),
        email: formData.email.trim(),
        full_name: formData.full_name.trim(),
        password: formData.password,
        department: formData.department || null,
        role: formData.role || 'User',
        is_active: formData.is_active,
      };

      await userAPI.createUser(userData);
      alert(t('createUser.success'));
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error creating user:', err);
      setError(err.response?.data?.detail || 'فشل في إنشاء المستخدم');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setError(null);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              {t('createUser.title')}
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.username')} *
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
                placeholder="username123"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.email')} *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
                placeholder="user@example.com"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.fullName')} *
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
                placeholder="أحمد محمد"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.password')} *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
                  placeholder="••••••••"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.confirmPassword')} *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
                  placeholder="••••••••"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.department')}
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
              >
                <option value="">{t('createUser.selectDepartment')}</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t('createUser.role')}
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600"
              >
                <option value="User">مستخدم</option>
                <option value="Manager">مدير قسم</option>
                <option value="Auditor">مدقق</option>
                <option value="Admin">مدير</option>
                <option value="SuperAdmin">مدير النظام</option>
              </select>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="is_active"
                id="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="rounded border-slate-300 dark:border-slate-600 h-4 w-4 text-blue-600 focus:ring-blue-500"
              />
              <label
                htmlFor="is_active"
                className="mr-2 text-sm text-slate-700 dark:text-slate-300"
              >
                {t('createUser.active')}
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                {t('createUser.cancel')}
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    {t('createUser.saving')}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 ml-2" />
                    {t('createUser.save')}
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
