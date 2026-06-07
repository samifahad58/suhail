/* eslint-disable react-hooks/exhaustive-deps */
import React, { useRef } from 'react';
import {
  Settings,
  Bell,
  Shield,
  Database,
  Upload,
  Image as ImageIcon,
  Clock,
  Lock,
  Eye,
  EyeOff,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  CogIcon as SettingsIcon,
  BellIcon as NotificationIcon,
  ShieldCheckIcon as SecurityIcon,
  ServerIcon as BackupIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/useUI';
import { settingsAPI } from '../services/systemAPI';
import { PageCard, ErrorMessage, Button } from '../components/ui';
import { SettingsSkeleton } from '../components/common/PageSkeletons';

export default function SettingsPage() {
  useAuth();
  const { t } = useUI();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [activeTab, setActiveTab] = React.useState('general');
  const [settings, setSettings] = React.useState({
    organization_name: '',
    organization_logo: '',
    session_timeout: 30,
    backup_enabled: true,
    notifications_enabled: true,
    password_strength: 'medium',
    two_factor_enabled: false,
    email_notifications: true,
    sms_notifications: false,
    system_timezone: 'Africa/Cairo',
    date_format: 'DD/MM/YYYY',
    language: 'ar',
  });

  const tabs = [
    { id: 'general', label: t('settings.general'), icon: <SettingsIcon className="h-4 w-4" /> },
    { id: 'security', label: t('settings.security'), icon: <SecurityIcon className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: t('settings.notifications'),
      icon: <NotificationIcon className="h-4 w-4" />,
    },
    { id: 'backup', label: t('settings.backup'), icon: <BackupIcon className="h-4 w-4" /> },
  ];

  React.useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await settingsAPI.getSettings();
      if (response.results) {
        const settingsData = {};
        response.results.forEach((setting) => {
          settingsData[setting.key] = setting.get_typed_value || setting.value;
        });
        setSettings((prev) => ({ ...prev, ...settingsData }));
      }
    } catch (err) {
      console.error('Error loading settings:', err);
      setError(t('settings.loadError', 'Failed to load settings'));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const settingsArray = Object.entries(settings).map(([key, value]) => ({
        key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value),
        category: 'general',
        data_type:
          typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'integer' : 'string',
      }));

      await settingsAPI.bulkUpdateSettings(settingsArray);

      setTimeout(() => {
        alert(t('settings.saved'));
      }, 100);
    } catch (err) {
      console.error('Error saving settings:', err);
      setError(t('settings.saveError', 'Failed to save settings'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        // 5MB limit
        setError(t('settings.fileSizeError', 'File size must not exceed 5 MB'));
        return;
      }

      try {
        setLoading(true);

        // Convert file to base64
        const reader = new FileReader();
        reader.onload = async (e) => {
          const base64Data = e.target.result;

          // Upload to server
          await settingsAPI.uploadLogo(base64Data);

          // Update local state
          setSettings((prev) => ({ ...prev, organization_logo: base64Data }));

          // Update global branding context if available
          if (window.updateBranding) {
            window.updateBranding({ organization_logo: base64Data });
          }

          alert(t('settings.logoUploadSuccess', 'Logo uploaded successfully'));
        };
        reader.readAsDataURL(file);
      } catch (err) {
        console.error('Error uploading logo:', err);
        setError(t('settings.logoUploadError', 'Failed to upload logo'));
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRemoveLogo = () => {
    setSettings((prev) => ({ ...prev, organization_logo: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const renderGeneralTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t('settings.organization')}
          </label>
          <input
            type="text"
            value={settings.organization_name || ''}
            onChange={(e) => updateSetting('organization_name', e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-800 dark:border-slate-600"
            placeholder={t('settings.orgName', 'Organization name')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t('settings.sessionTimeout')}
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="5"
              max="480"
              value={settings.session_timeout || 30}
              onChange={(e) => updateSetting('session_timeout', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 min-w-[60px]">
              {settings.session_timeout || 30} {t('settings.minute', 'minutes')}
            </span>
          </div>
        </div>
      </div>

      {/* Logo Upload */}
      <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('settings.logo')}
          </h3>
          {settings.organization_logo && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRemoveLogo}
              className="text-red-600 hover:text-red-700"
            >
              {t('settings.removeLogo')}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-6">
          <div className="w-24 h-24 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg flex items-center justify-center bg-slate-50 dark:bg-slate-800">
            {settings.organization_logo ? (
              <img
                src={settings.organization_logo}
                alt="Organization Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <ImageIcon className="h-8 w-8 text-slate-400" />
            )}
          </div>

          <div className="flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {settings.organization_logo ? t('settings.changeLogo') : t('settings.uploadLogo')}
            </Button>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              PNG, JPG, GIF (Max 5MB)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t('settings.timezone')}
          </label>
          <select
            value={settings.system_timezone || 'Africa/Cairo'}
            onChange={(e) => updateSetting('system_timezone', e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-800 dark:border-slate-600"
          >
            <option value="Africa/Cairo">{t('settings.cairoTz', 'Cairo (GMT+2)')}</option>
            <option value="Asia/Riyadh">{t('settings.riyadhTz', 'Riyadh (GMT+3)')}</option>
            <option value="Asia/Dubai">{t('settings.dubaiTz', 'Dubai (GMT+4)')}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {t('settings.dateFormat')}
          </label>
          <select
            value={settings.date_format || 'DD/MM/YYYY'}
            onChange={(e) => updateSetting('date_format', e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-800 dark:border-slate-600"
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderSecurityTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.passwordStrength')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.passwordStrengthDesc', 'Set minimum password strength')}
              </p>
            </div>
            <Lock className="h-5 w-5 text-slate-400" />
          </div>

          <div className="space-y-2">
            {['weak', 'medium', 'strong'].map((strength) => (
              <label key={strength} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="password_strength"
                  value={strength}
                  checked={settings.password_strength === strength}
                  onChange={(e) => updateSetting('password_strength', e.target.value)}
                  className="text-blue-600"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {t(`settings.${strength}`)}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.twoFactor')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.twoFactorDesc', 'Enable two-factor authentication')}
              </p>
            </div>
            <Shield className="h-5 w-5 text-slate-400" />
          </div>

          <button
            onClick={() => updateSetting('two_factor_enabled', !settings.two_factor_enabled)}
            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            style={{ backgroundColor: settings.two_factor_enabled ? '#3b82f6' : '#d1d5db' }}
          >
            <span
              className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
              style={{
                transform: settings.two_factor_enabled
                  ? 'translateX(1.25rem)'
                  : 'translateX(0.25rem)',
              }}
            />
          </button>
        </div>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.emailNotifications')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.emailNotifDesc', 'Receive notifications via email')}
              </p>
            </div>
            <Bell className="h-5 w-5 text-slate-400" />
          </div>

          <button
            onClick={() => updateSetting('email_notifications', !settings.email_notifications)}
            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            style={{ backgroundColor: settings.email_notifications ? '#3b82f6' : '#d1d5db' }}
          >
            <span
              className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
              style={{
                transform: settings.email_notifications
                  ? 'translateX(1.25rem)'
                  : 'translateX(0.25rem)',
              }}
            />
          </button>
        </div>

        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.smsNotifications')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.smsNotifDesc', 'Receive notifications via SMS')}
              </p>
            </div>
            <Bell className="h-5 w-5 text-slate-400" />
          </div>

          <button
            onClick={() => updateSetting('sms_notifications', !settings.sms_notifications)}
            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            style={{ backgroundColor: settings.sms_notifications ? '#3b82f6' : '#d1d5db' }}
          >
            <span
              className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
              style={{
                transform: settings.sms_notifications
                  ? 'translateX(1.25rem)'
                  : 'translateX(0.25rem)',
              }}
            />
          </button>
        </div>
      </div>
    </div>
  );

  const renderBackupTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.backupEnabled')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.autoBackupDesc', 'Enable automatic backup')}
              </p>
            </div>
            <Database className="h-5 w-5 text-slate-400" />
          </div>

          <button
            onClick={() => updateSetting('backup_enabled', !settings.backup_enabled)}
            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            style={{ backgroundColor: settings.backup_enabled ? '#3b82f6' : '#d1d5db' }}
          >
            <span
              className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
              style={{
                transform: settings.backup_enabled ? 'translateX(1.25rem)' : 'translateX(0.25rem)',
              }}
            />
          </button>
        </div>

        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {t('settings.backupSchedule')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('settings.backupScheduleDesc', 'Backup scheduling')}
              </p>
            </div>
            <Clock className="h-5 w-5 text-slate-400" />
          </div>

          <select
            value={settings.backup_schedule || 'daily'}
            onChange={(e) => updateSetting('backup_schedule', e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-800 dark:border-slate-600"
          >
            <option value="daily">{t('settings.daily')}</option>
            <option value="weekly">{t('settings.weekly')}</option>
            <option value="monthly">{t('settings.monthly')}</option>
          </select>
        </div>
      </div>
    </div>
  );

  if (loading && !settings.organization_name) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <SettingsIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            {t('settings.title')}
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{t('settings.subtitle')}</p>
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg transition-all"
        >
          {loading ? <LoadingSpinner size="sm" /> : null}
          {loading ? t('settings.saving') : t('settings.save')}
        </button>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="-mb-px flex space-x-8 rtl:space-x-reverse">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <PageCard>
        {activeTab === 'general' && renderGeneralTab()}
        {activeTab === 'security' && renderSecurityTab()}
        {activeTab === 'notifications' && renderNotificationsTab()}
        {activeTab === 'backup' && renderBackupTab()}
      </PageCard>
    </div>
  );
}
