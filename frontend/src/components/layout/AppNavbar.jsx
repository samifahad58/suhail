import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, User, Sun, Moon, Languages, LogOut } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useAuth } from '../../context/AuthContext';
import { notificationAPI } from '../../services/api';
import GlobalSearch from './GlobalSearch';

const PAGE_TITLE_KEYS = {
  '/dashboard/main': 'nav.dashboard',
  '/dashboard': 'nav.dashboard',
  '/tasks': 'nav.myTasks',
  '/dashboard/tasks': 'nav.myTasks',
  '/dashboard/governance': 'nav.policies',
  '/dashboard/org-structure': 'nav.orgStructure',
  '/dashboard/strategy': 'nav.strategy',
  '/risks/register': 'nav.riskRegister',
  '/dashboard/risks': 'nav.riskRegister',
  '/risks/matrix': 'nav.riskMatrix',
  '/dashboard/risk-matrix': 'nav.riskMatrix',
  '/risks/library': 'nav.riskLibrary',
  '/dashboard/risk-library': 'nav.riskLibrary',
  '/risks/assessment': 'nav.riskAssessment',
  '/risks/exceptions': 'nav.exceptions',
  '/compliance/frameworks': 'nav.frameworks',
  '/dashboard/frameworks': 'nav.frameworks',
  '/compliance/controls': 'nav.controls',
  '/dashboard/controls': 'nav.controls',
  '/compliance/evidence': 'nav.evidence',
  '/dashboard/evidence': 'nav.evidence',
  '/compliance/audit': 'nav.internalAudit',
  '/dashboard/internal-audit': 'nav.internalAudit',
  '/reports': 'nav.analyticalReports',
  '/dashboard/reports': 'nav.analyticalReports',
  '/audit-logs': 'nav.auditLogs',
  '/dashboard/audit-logs': 'nav.auditLogs',
  '/admin': 'nav.adminDashboard',
  '/admin/dashboard': 'nav.adminDashboard',
  '/admin/users': 'nav.userManagement',
  '/admin/groups': 'nav.groups',
  '/admin/roles': 'nav.rolesPermissions',
  '/admin/permissions': 'nav.rolesPermissions',
  '/admin/departments': 'nav.departments',
  '/admin/backup': 'nav.backup',
  '/admin/health': 'nav.health',
  '/admin/organization': 'nav.orgSettings',
  '/admin/sessions': 'nav.sessions',
  '/admin/settings': 'nav.settings',
  '/notifications': 'nav.notifications',
  '/calendar': 'nav.calendar',
  '/approvals': 'nav.approvals',
  '/risks/history': 'nav.riskHistory',
  '/risks/threats': 'nav.threatLandscape',
  '/governance': 'nav.governance',
  '/governance/structure': 'nav.orgStructure',
  '/governance/strategy': 'nav.strategy',
  '/governance/committees': 'nav.committees',
  '/governance/policies': 'nav.policies',
  '/governance/assets': 'nav.assets',
};

function AppNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, setTheme, lang, setLang, isRtl, t } = useUI();
  const { user, logout } = useAuth();
  const [langOpen, setLangOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef(null);

  // Fetch unread notifications
  const fetchNotifications = () => {
    notificationAPI
      .getAll({ is_read: false })
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setNotifications(list.slice(0, 5));
        setUnreadCount(list.length);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  // Close bell dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkRead = async (id) => {
    await notificationAPI.markRead(id);
    fetchNotifications();
  };

  const handleMarkAllRead = async () => {
    await notificationAPI.markAllRead();
    fetchNotifications();
  };

  const path = location.pathname;
  const title = t(PAGE_TITLE_KEYS[path] || 'nav.dashboard');
  const dropdownClass = isRtl ? 'right-0 left-auto' : 'left-0 right-auto';

  const roleLabel =
    user?.role === 'admin' ? t('nav.systemManager') : user?.role || t('nav.systemManager');

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold text-slate-800 dark:text-white">{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        {/* Language switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setLangOpen((o) => !o);
              setThemeOpen(false);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label={t('language.toggle')}
          >
            <Languages className="h-4 w-4" />
            <span>{lang === 'ar' ? t('language.arabic') : t('language.english')}</span>
          </button>
          {langOpen && (
            <>
              <div className="fixed inset-0 z-10" aria-hidden onClick={() => setLangOpen(false)} />
              <div
                className={`absolute top-full z-20 mt-1 w-32 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 ${dropdownClass}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLang('ar');
                    setLangOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-start text-sm transition ${lang === 'ar' ? 'bg-sky-50 font-semibold text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700'}`}
                >
                  {t('language.arabic')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLang('en');
                    setLangOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-start text-sm transition ${lang === 'en' ? 'bg-sky-50 font-semibold text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700'}`}
                >
                  {t('language.english')}
                </button>
              </div>
            </>
          )}
        </div>
        {/* Theme toggle */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setThemeOpen((o) => !o);
              setLangOpen(false);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label={t('theme.toggle')}
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          {themeOpen && (
            <>
              <div className="fixed inset-0 z-10" aria-hidden onClick={() => setThemeOpen(false)} />
              <div
                className={`absolute top-full z-20 mt-1 w-36 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 ${dropdownClass}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setTheme('light');
                    setThemeOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-sm ${theme === 'light' ? 'bg-sky-50 font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  {t('theme.light')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    setThemeOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-sm ${theme === 'dark' ? 'bg-sky-50 font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  {t('theme.dark')}
                </button>
              </div>
            </>
          )}
        </div>
        <GlobalSearch />

        {/* Notification Bell */}
        <div className="relative" ref={bellRef}>
          <button
            type="button"
            onClick={() => {
              setBellOpen((o) => !o);
              setUserOpen(false);
              setLangOpen(false);
              setThemeOpen(false);
            }}
            className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={t('nav.notifications')}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <>
              <div className="fixed inset-0 z-10" aria-hidden onClick={() => setBellOpen(false)} />
              <div
                className={`absolute top-full z-20 mt-1 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800 ${dropdownClass}`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-700">
                  <span className="font-semibold text-slate-800 dark:text-white text-sm">
                    {t('notifications.title')}
                    {unreadCount > 0 && (
                      <span className="mr-2 rounded-full bg-red-100 px-1.5 py-0.5 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                        {unreadCount}
                      </span>
                    )}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs text-sky-600 hover:underline dark:text-sky-400"
                    >
                      {t('notifications.markAllRead')}
                    </button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-slate-400">
                      {t('notifications.noNotifications')}
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="w-full px-4 py-3 text-start hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {n.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-slate-100 px-4 py-2 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      navigate('/notifications');
                    }}
                    className="w-full rounded-lg py-1.5 text-center text-xs font-medium text-sky-600 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-500/10 transition"
                  >
                    {t('notifications.viewAll')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* User avatar + logout dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setUserOpen((o) => !o);
              setLangOpen(false);
              setThemeOpen(false);
              setBellOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:bg-slate-700"
            aria-label={t('nav.userMenu')}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-cyan-600 text-white text-sm font-bold">
              {user?.full_name?.charAt(0)?.toUpperCase() ||
                user?.username?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
            </div>
            <div className="hidden text-start md:block">
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {user?.full_name || user?.username || t('nav.systemManager')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{roleLabel}</p>
            </div>
          </button>
          {userOpen && (
            <>
              <div className="fixed inset-0 z-10" aria-hidden onClick={() => setUserOpen(false)} />
              <div
                className={`absolute top-full z-20 mt-1 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 ${dropdownClass}`}
              >
                <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-700">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                    {user?.full_name || user?.username}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <LogOut className="h-4 w-4" />
                  {t('auth.logout')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default AppNavbar;
