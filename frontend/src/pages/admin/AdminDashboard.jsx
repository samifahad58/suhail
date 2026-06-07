/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Shield,
  Settings,
  Database,
  BarChart3,
  TrendingUp,
  Activity,
  AlertTriangle,
  CheckCircle,
  FileText,
  Plus,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/useUI';
import { userAPI, roleAPI, dashboardAPI, logsAPI } from '../../services/systemAPI';
import { PageCard, ErrorMessage, Button, StatCard } from '../../components/ui';
import { AuditOverviewSkeleton } from '../../components/common/PageSkeletons';

export default function AdminDashboard() {
  useAuth();
  const { t, isRtl } = useUI();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    users: { total: 0, active: 0, inactive: 0, growth: 0 },
    groups: { total: 0, permissions: 0, assignments: 0 },
    system: { backups: 0, logs: 0, health: 'good' },
  });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [usersData, groupsData, activityData, dashboardStats] = await Promise.all([
        userAPI.getUsers(),
        roleAPI.getRoles(),
        logsAPI.getLogs({ limit: 10 }),
        dashboardAPI.getDashboardStats(),
      ]);

      const users = usersData.results || usersData;
      const groups = groupsData.results || groupsData;
      const activity = activityData.results || activityData;

      const activeUsers = users.filter((u) => u.is_active).length;
      const inactiveUsers = users.filter((u) => !u.is_active).length;
      const userGrowth = dashboardStats?.user_growth || 0;

      setStats({
        users: {
          total: users.length,
          active: activeUsers,
          inactive: inactiveUsers,
          growth: userGrowth,
        },
        groups: {
          total: groups.length,
          permissions: dashboardStats?.total_permissions || 0,
          assignments: dashboardStats?.total_assignments || 0,
        },
        system: {
          backups: dashboardStats?.total_backups || 0,
          logs: dashboardStats?.total_logs || 0,
          health: dashboardStats?.system_health || 'good',
        },
      });

      setRecentActivity(activity);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (action) => {
    const icons = {
      user_created: <Users className="h-4 w-4 text-blue-600" />,
      user_updated: <Users className="h-4 w-4 text-orange-600" />,
      role_assigned: <Shield className="h-4 w-4 text-green-600" />,
      role_removed: <Shield className="h-4 w-4 text-red-600" />,
      group_created: <Shield className="h-4 w-4 text-purple-600" />,
      permission_updated: <Settings className="h-4 w-4 text-indigo-600" />,
      backup_created: <Database className="h-4 w-4 text-cyan-600" />,
      settings_updated: <Settings className="h-4 w-4 text-gray-600" />,
    };
    return icons[action] || <Activity className="h-4 w-4 text-gray-600" />;
  };

  const getActivityText = (activity) => {
    const texts = {
      user_created: t('admin.activity.userCreated'),
      user_updated: t('admin.activity.userUpdated'),
      role_assigned: t('admin.activity.roleAssigned'),
      role_removed: t('admin.activity.roleRemoved'),
      group_created: t('admin.activity.groupCreated'),
      permission_updated: t('admin.activity.permissionUpdated'),
      backup_created: t('admin.activity.backupCreated'),
      settings_updated: t('admin.activity.settingsUpdated'),
    };
    return texts[activity.action] || activity.description || activity.action;
  };

  if (loading && stats.users.total === 0) {
    return <AuditOverviewSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <BarChart3 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            {t('admin.dashboard.title')}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{t('admin.dashboard.subtitle')}</p>
        </div>
        <Button onClick={loadDashboardData} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          {t('admin.actions.refresh')}
        </Button>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {/* User Statistics */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('admin.stats.userStats')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label={t('admin.stats.totalUsers')}
            value={stats.users.total}
            icon={Users}
            variant="primary"
            trend={stats.users.growth}
          />
          <StatCard
            label={t('admin.stats.activeUsers')}
            value={stats.users.active}
            icon={CheckCircle}
            variant="success"
            trend={5}
          />
          <StatCard
            label={t('admin.stats.inactiveUsers')}
            value={stats.users.inactive}
            icon={AlertTriangle}
            variant="danger"
            trend={-2}
          />
          <StatCard
            label={t('admin.stats.userGrowth')}
            value={stats.users.growth}
            icon={TrendingUp}
            variant="default"
            trend={stats.users.growth}
          />
        </div>
      </div>

      {/* Groups & Permissions Statistics */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('admin.stats.groupStats')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            label={t('admin.stats.totalGroups')}
            value={stats.groups.total}
            icon={Shield}
            variant="primary"
            trend={2}
          />
          <StatCard
            label={t('admin.stats.permissions')}
            value={stats.groups.permissions}
            icon={Settings}
            variant="warning"
          />
          <StatCard
            label={t('admin.stats.assignments')}
            value={stats.groups.assignments}
            icon={CheckCircle}
            variant="success"
            trend={5}
          />
        </div>
      </div>

      {/* System Statistics */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('admin.stats.systemStats')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            label={t('admin.stats.backups')}
            value={stats.system.backups}
            icon={Database}
            variant="primary"
          />
          <StatCard
            label={t('admin.stats.systemLogs')}
            value={stats.system.logs}
            icon={FileText}
            variant="default"
          />
          <StatCard
            label={t('admin.stats.systemHealth')}
            value={t(`admin.health.${stats.system.health}`)}
            icon={Activity}
            variant={stats.system.health === 'good' ? 'success' : 'danger'}
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
          {t('admin.actions.title')}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Button
            className="flex flex-col items-center gap-2 h-20"
            variant="outline"
            onClick={() => navigate('/admin/users')}
          >
            <Plus className="h-5 w-5" />
            <span className="text-xs">{t('admin.actions.createUser')}</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20"
            variant="outline"
            onClick={() => navigate('/admin/permissions')}
          >
            <Shield className="h-5 w-5" />
            <span className="text-xs">{t('admin.actions.permissions')}</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20"
            variant="outline"
            onClick={() => navigate('/admin/settings')}
          >
            <Settings className="h-5 w-5" />
            <span className="text-xs">{t('admin.actions.settings')}</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20"
            variant="outline"
            onClick={() => navigate('/admin/backup')}
          >
            <Database className="h-5 w-5" />
            <span className="text-xs">{t('admin.actions.backups')}</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20"
            variant="outline"
            onClick={() => navigate('/audit-logs')}
          >
            <FileText className="h-5 w-5" />
            <span className="text-xs">{t('admin.actions.logs')}</span>
          </Button>
        </div>
      </div>

      {/* Recent Activity */}
      <PageCard title={t('admin.activity.recent')} subtitle="">
        <div className="space-y-4">
          {recentActivity.map((activity, index) => (
            <div
              key={activity.id || index}
              className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg"
            >
              <div className="flex-shrink-0">{getActivityIcon(activity.action)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {getActivityText(activity)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activity.user_name} •{' '}
                  {new Date(activity.timestamp).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                </p>
              </div>
              <div className="flex-shrink-0">
                <Button size="sm" variant="outline">
                  <Eye className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}

          {recentActivity.length === 0 && (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400">{t('admin.activity.noRecent')}</p>
            </div>
          )}
        </div>

        {recentActivity.length > 0 && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              className="flex items-center gap-2 mx-auto"
              onClick={() => navigate('/audit-logs')}
            >
              {t('admin.activity.viewAll')}
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        )}
      </PageCard>
    </div>
  );
}
