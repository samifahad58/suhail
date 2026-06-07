import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { settingsAPI, logsAPI, backupAPI } from '../../services/systemAPI';
import { USER_ROLES } from '../../constants/roles.js';
import { Settings, Server, Shield, Download } from 'lucide-react';
import SettingsTab from './settings/SettingsTab';
import LogsTab from './settings/LogsTab';
import BackupsTab from './settings/BackupsTab';
import SettingModal from './settings/SettingModal';

const SystemSettings = () => {
  const { hasPermission, hasRole } = useAuth();
  const [settings, setSettings] = useState([]);
  const [logs, setLogs] = useState([]);
  const [backups, setBackups] = useState([]);
  const [_loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('settings');
  const [editingSetting, setEditingSetting] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const canAccessSettings = hasPermission('can_access_settings') || hasRole(USER_ROLES.ADMIN);

  useEffect(() => {
    if (canAccessSettings) {
      fetchSettings();
      fetchLogs();
      fetchBackups();
    }
  }, [canAccessSettings]);

  const fetchSettings = async () => {
    try {
      const data = await settingsAPI.getSettings();
      setSettings(data.results || data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const data = await logsAPI.getLogs();
      setLogs(data.results || data);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  const fetchBackups = async () => {
    try {
      const data = await backupAPI.getBackups();
      setBackups(data.results || data);
    } catch (error) {
      console.error('Error fetching backups:', error);
    }
  };

  const handleUpdateSetting = async (_settingId, settingData) => {
    try {
      await settingsAPI.updateSetting(settingData);
      fetchSettings();
      setEditingSetting(null);
    } catch (error) {
      console.error('Error updating setting:', error);
    }
  };

  const handleCreateSetting = async (settingData) => {
    try {
      await settingsAPI.createSetting(settingData);
      fetchSettings();
      setShowCreateModal(false);
    } catch (error) {
      console.error('Error creating setting:', error);
    }
  };

  const handleCreateBackup = async (backupType) => {
    try {
      await backupAPI.createBackup({ backup_type: backupType });
      fetchBackups();
    } catch (error) {
      console.error('Error creating backup:', error);
    }
  };

  const handleDownloadBackup = async (backupId) => {
    try {
      const response = await backupAPI.downloadBackup(backupId);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup_${new Date().toISOString().split('T')[0]}.sql`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Error downloading backup:', error);
    }
  };

  const handleExportSettings = async () => {
    try {
      const data = await settingsAPI.getSettings();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `system_settings_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting settings:', error);
    }
  };

  if (!canAccessSettings) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
          <p className="mt-1 text-sm text-gray-500">
            You don{"'"}t have permission to access system settings.
          </p>
        </div>
      </div>
    );
  }

  const settingsByCategory = settings.reduce((acc, setting) => {
    if (!acc[setting.category]) {
      acc[setting.category] = [];
    }
    acc[setting.category].push(setting);
    return acc;
  }, {});

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-semibold text-gray-900">System Settings</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage system configuration, logs, and backups.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <button
            onClick={handleExportSettings}
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Settings
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'settings', name: 'Settings', icon: Settings },
              { id: 'logs', name: 'System Logs', icon: Server },
              { id: 'backups', name: 'Backups', icon: Download },
            ].map((tab) => (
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

      {activeTab === 'settings' && (
        <SettingsTab
          settingsByCategory={settingsByCategory}
          setEditingSetting={setEditingSetting}
          setShowCreateModal={setShowCreateModal}
        />
      )}

      {activeTab === 'logs' && <LogsTab logs={logs} />}

      {activeTab === 'backups' && (
        <BackupsTab
          backups={backups}
          handleCreateBackup={handleCreateBackup}
          handleDownloadBackup={handleDownloadBackup}
        />
      )}

      {(showCreateModal || editingSetting) && (
        <SettingModal
          setting={editingSetting}
          onClose={() => {
            setShowCreateModal(false);
            setEditingSetting(null);
          }}
          onSubmit={editingSetting ? handleUpdateSetting : handleCreateSetting}
        />
      )}
    </div>
  );
};

export default SystemSettings;
