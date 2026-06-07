/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, X, Save, Users, Shield } from 'lucide-react';
import { roleAPI } from '../../services/systemAPI';
import { Button, LoadingSpinner, ErrorMessage } from '../../components/ui';

export default function AssignRolesModal({ user, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [groups, setGroups] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);

  const t = (key) => {
    const translations = {
      'assignRoles.title': 'تعيين أدور للمستخدم',
      'assignRoles.user': 'المستخدم',
      'assignRoles.selectRoles': 'اختر الأدوار',
      'assignRoles.save': 'حفظ',
      'assignRoles.cancel': 'إلغاء',
      'assignRoles.saving': 'جاري الحفظ...',
      'assignRoles.success': 'تم تعيين الأدوار بنجاح',
      'assignRoles.noGroups': 'لا توجد مجموعات متاحة',
      'assignRoles.loading': 'جاري تحميل الأدوار...',
    };
    return translations[key] || key;
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [groupsData] = await Promise.all([
        roleAPI.getRoles(),
        user ? roleAPI.getUserGroups(user.id) : Promise.resolve([]),
      ]);

      setGroups(groupsData.results || groupsData);
      setUserGroups(userGroups.results || userGroups);
      setSelectedGroups((userGroups.results || userGroups).map((g) => g.id));
    } catch (err) {
      console.error('Error loading data:', err);
      setError('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleGroup = (groupId) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);

      // Remove user from groups that are not selected
      for (const userGroup of userGroups) {
        if (!selectedGroups.includes(userGroup.id)) {
          await roleAPI.removeRole(user.id, userGroup.id);
        }
      }

      // Add user to newly selected groups
      for (const groupId of selectedGroups) {
        if (!userGroups.some((g) => g.id === groupId)) {
          await roleAPI.assignRole(user.id, groupId);
        }
      }

      alert(t('assignRoles.success'));
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error saving roles:', err);
      setError('فشل في حفظ الأدوار');
    } finally {
      setLoading(false);
    }
  };

  const getGroupBadge = (groupName) => {
    const colors = {
      SuperAdmin: 'bg-gradient-to-r from-red-500 to-red-600 text-white border-red-200',
      Admin: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-200',
      Manager: 'bg-gradient-to-r from-purple-500 to-purple-600 text-white border-purple-200',
      Auditor: 'bg-gradient-to-r from-green-500 to-green-600 text-white border-green-200',
      RiskOwner: 'bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-200',
      User: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white border-gray-200',
    };

    return (
      <span
        className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border ${colors[groupName] || colors.User}`}
      >
        <Shield className="h-4 w-4" />
        {groupName}
      </span>
    );
  };

  if (loading && groups.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
          <div className="flex items-center justify-center">
            <LoadingSpinner />
            <span className="mr-3">{t('assignRoles.loading')}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              {t('assignRoles.title')}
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

          {user && (
            <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {user.full_name || user.username}
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{user.email}</div>
                </div>
              </div>
            </div>
          )}

          {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

          <div className="space-y-3 mb-6">
            <h4 className="font-medium text-slate-900 dark:text-white mb-3">
              {t('assignRoles.selectRoles')}
            </h4>

            {groups.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 dark:text-slate-400">{t('assignRoles.noGroups')}</p>
              </div>
            ) : (
              groups.map((group) => (
                <label
                  key={group.id}
                  className="flex items-center gap-3 p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleGroup(group.id)}
                    className="flex-shrink-0"
                  >
                    {selectedGroups.includes(group.id) ? (
                      <CheckSquare className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400" />
                    )}
                  </button>

                  <div className="flex-1">
                    <div className="font-medium text-slate-900 dark:text-white">{group.name}</div>
                    {group.description && (
                      <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {group.description}
                      </div>
                    )}
                    {group.user_count !== undefined && (
                      <div className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {group.user_count} مستخدم
                      </div>
                    )}
                  </div>

                  {getGroupBadge(group.name)}
                </label>
              ))
            )}
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1">
              {t('assignRoles.cancel')}
            </Button>
            <Button onClick={handleSave} disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <LoadingSpinner size="sm" />
                  {t('assignRoles.saving')}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 ml-2" />
                  {t('assignRoles.save')}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
