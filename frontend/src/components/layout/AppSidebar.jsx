import React, { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import SuhailLogo from '../common/SuhailLogo';
import {
  Shield,
  LayoutDashboard,
  ClipboardList,
  FileCheck,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  AlertTriangle,
  History,
  Calculator,
  Users,
  Settings,
  Archive,
  Database,
  Search,
  TrendingUp,
  Activity,
  Lock,
  FolderOpen,
  KeyRound,
  UsersRound,
  Inbox,
  CalendarDays,
  Building2,
  ClipboardCheck,
  CheckSquare,
  FileText,
  BookOpen,
  Gauge,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useApp } from '../../context/useApp';
import { bandForScore, isAboveAcceptableThreshold, RISK_STATUS } from '../../utils/riskConstants';
import { useAuth } from '../../context/AuthContext';

const NAV_GROUPS = [
  {
    id: 'workspace',
    titleKey: 'nav.workspace',
    collapsible: false,
    items: [
      { to: '/dashboard', icon: LayoutDashboard, titleKey: 'nav.dashboard' },
      { to: '/tasks', icon: ClipboardList, titleKey: 'nav.myTasks', badge: 'tasks' },
      { to: '/approvals', icon: Inbox, titleKey: 'nav.approvals', badge: 'approvals' },
      { to: '/calendar', icon: CalendarDays, titleKey: 'nav.calendar' },
    ],
  },
  {
    id: 'governance',
    titleKey: 'nav.governance',
    collapsible: true,
    items: [
      { to: '/governance/policies', icon: FileCheck, titleKey: 'nav.policies' },
      { to: '/policy-templates', icon: BookOpen, titleKey: 'nav.policyTemplates' },
      { to: '/my-acknowledgments', icon: CheckSquare, titleKey: 'nav.myAcknowledgments' },
      {
        to: '/acknowledgment-management',
        icon: ClipboardCheck,
        titleKey: 'nav.acknowledgmentManagement',
      },
      { to: '/acknowledgment-dashboard', icon: ClipboardCheck, titleKey: 'nav.ackDashboard' },
      { to: '/governance/structure', icon: Users, titleKey: 'nav.orgStructure' },
      { to: '/governance/strategy', icon: Shield, titleKey: 'nav.strategy' },
      { to: '/governance/committees', icon: History, titleKey: 'nav.committees' },
    ],
  },
  {
    id: 'risk',
    titleKey: 'nav.riskManagement',
    collapsible: true,
    items: [
      { to: '/risks/register', icon: ClipboardList, titleKey: 'nav.riskRegister' },
      { to: '/risks/matrix', icon: BarChart3, titleKey: 'nav.riskMatrix' },
      { to: '/risks/library', icon: Database, titleKey: 'nav.riskLibrary' },
      { to: '/risks/assessment', icon: Calculator, titleKey: 'nav.riskAssessment' },
      {
        to: '/risks/exceptions',
        icon: AlertTriangle,
        titleKey: 'nav.exceptions',
        badge: 'exceptions',
        emphasis: true,
      },
      { to: '/risks/history', icon: TrendingUp, titleKey: 'nav.riskHistory' },
      { to: '/risks/threat-landscape', icon: Activity, titleKey: 'nav.threatLandscape' },
      { to: '/kri-monitoring', icon: BarChart3, titleKey: 'nav.kriMonitoring' },
      { to: '/treatment-plans', icon: Shield, titleKey: 'nav.treatmentPlans' },
      { to: '/risk-appetite', icon: Gauge, titleKey: 'nav.riskAppetite' },
      { to: '/vendors', icon: Building2, titleKey: 'nav.vendors' },
    ],
  },
  {
    id: 'compliance',
    titleKey: 'nav.complianceSection',
    collapsible: true,
    items: [
      { to: '/compliance/frameworks', icon: Shield, titleKey: 'nav.frameworks' },
      { to: '/compliance/controls', icon: Lock, titleKey: 'nav.controls' },
      { to: '/compliance/evidence', icon: FolderOpen, titleKey: 'nav.evidence' },
      { to: '/gap-analysis', icon: BarChart3, titleKey: 'nav.gapAnalysis' },
      { to: '/soa', icon: ScrollText, titleKey: 'nav.soa' },
    ],
  },
  {
    id: 'audit',
    titleKey: 'nav.auditSection',
    collapsible: true,
    items: [
      { to: '/audit-plans', icon: ClipboardCheck, titleKey: 'nav.auditPlanning' },
      { to: '/audit-findings', icon: AlertTriangle, titleKey: 'nav.auditFindings' },
      { to: '/compliance/audit', icon: Search, titleKey: 'nav.internalAudit' },
      { to: '/audit-logs', icon: History, titleKey: 'nav.eventLog' },
    ],
  },
  {
    id: 'reports',
    titleKey: 'nav.reports',
    collapsible: true,
    items: [
      { to: '/reports', icon: TrendingUp, titleKey: 'nav.analyticalReports' },
      { to: '/trend-analytics', icon: TrendingUp, titleKey: 'nav.trendAnalytics' },
      { to: '/executive-report', icon: FileText, titleKey: 'nav.executiveReport' },
    ],
  },
];

const ADMIN_GROUP = {
  id: 'system-admin',
  titleKey: 'nav.systemAdmin',
  collapsible: true,
  items: [
    { to: '/admin/dashboard', icon: LayoutDashboard, titleKey: 'nav.adminDashboard' },
    { to: '/admin/users', icon: Users, titleKey: 'nav.userManagement' },
    { to: '/admin/groups', icon: UsersRound, titleKey: 'nav.groups' },
    { to: '/admin/permissions', icon: KeyRound, titleKey: 'nav.rolesPermissions' },
    { to: '/admin/permissions-map', icon: ShieldCheck, titleKey: 'nav.permissionsMap' },
    { to: '/admin/departments', icon: Database, titleKey: 'nav.departments' },
    { to: '/admin/backup', icon: Archive, titleKey: 'nav.backup' },
    { to: '/admin/health', icon: Activity, titleKey: 'nav.health' },
    { to: '/admin/organization', icon: FolderOpen, titleKey: 'nav.orgSettings' },
    { to: '/admin/sessions', icon: Lock, titleKey: 'nav.sessions' },
    { to: '/admin/settings', icon: Settings, titleKey: 'nav.settings' },
  ],
};

function AppSidebar() {
  const [expanded, setExpanded] = useState(true);
  const { isRtl, t } = useUI();
  const { risks, treatments } = useApp();
  const { user } = useAuth();

  // Show admin section only for superuser or role === 'admin' (matches ROLE_CHOICES)
  const isAdmin = user?.is_admin === true || user?.is_superuser === true || user?.role === 'admin';
  const navGroups = isAdmin ? [...NAV_GROUPS, ADMIN_GROUP] : NAV_GROUPS;

  const [openGroups, setOpenGroups] = useState(() =>
    [...NAV_GROUPS, ADMIN_GROUP].reduce((acc, g) => ({ ...acc, [g.id]: true }), {})
  );

  // Count only tasks that are not yet completed (Pending + In Progress)
  const myTasksCount = (treatments || []).filter((t) => t.status !== 'Completed').length;

  // Approvals badge — treatment plans waiting for manager sign-off (Pending only)
  const approvalsCount = (treatments || []).filter((t) => t.status === 'Pending').length;

  const exceptionsCount = useMemo(() => {
    if (!risks?.length) return 0;
    let count = 0;
    risks.forEach((r) => {
      const { level } = bandForScore(r.score ?? 0);
      const isExceptionCandidate =
        isAboveAcceptableThreshold(level) && r.status !== RISK_STATUS.CLOSED;
      if (isExceptionCandidate) count += 1;
    });
    return count;
  }, [risks]);

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const renderBadge = (badge) => {
    if (!badge) return null;
    let value = 0;
    if (badge === 'tasks') value = myTasksCount;
    if (badge === 'exceptions') value = exceptionsCount;
    if (badge === 'approvals') value = approvalsCount;
    if (!value) return null;

    return (
      <span
        aria-hidden="true"
        className="ms-auto inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm"
      >
        {value > 99 ? '99+' : value}
      </span>
    );
  };

  const sideBorderClass = isRtl ? 'border-r' : 'border-l';

  return (
    <aside
      className={`flex shrink-0 flex-col border-slate-200 bg-white/95 backdrop-blur transition-all duration-300 dark:border-slate-800 dark:bg-slate-900/95 ${
        expanded ? `w-64 ${sideBorderClass}` : `w-20 ${sideBorderClass}`
      }`}
      aria-label={t('nav.workspace')}
    >
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        {expanded ? (
          <div className="flex items-center gap-2.5">
            <SuhailLogo size={34} onDark={true} />
            <span className="text-base font-semibold text-slate-900 dark:text-white">سهيل</span>
          </div>
        ) : (
          <SuhailLogo size={30} onDark={true} />
        )}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label={expanded ? t('sidebar.collapse') : t('sidebar.expand')}
        >
          {expanded ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5 rotate-[270deg]" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 overflow-y-auto py-4"
        aria-label={t('nav.mainNavigation') || 'القائمة الرئيسية'}
      >
        {navGroups.map((group) => {
          const isOpen = !!openGroups[group.id];
          const showHeaderChevron = expanded && group.collapsible;

          return (
            <div key={group.id} className="mb-4">
              {expanded && (
                <button
                  type="button"
                  onClick={group.collapsible ? () => toggleGroup(group.id) : undefined}
                  aria-expanded={group.collapsible ? isOpen : undefined}
                  className="flex w-full items-center gap-2 px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <span className="truncate">{t(group.titleKey)}</span>
                  {showHeaderChevron && (
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-3 w-3 transition-transform ${
                        isOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  )}
                </button>
              )}
              {(!group.collapsible || isOpen) && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.to !== '/'}
                          title={!expanded ? t(item.titleKey) : undefined}
                          aria-label={!expanded ? t(item.titleKey) : undefined}
                          className={({ isActive }) => {
                            const baseActive = `bg-blue-50 text-blue-700 border-s-2 border-blue-600 font-semibold dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-500`;
                            const baseInactive =
                              'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-200';
                            const emphasisClasses =
                              !isActive && item.emphasis
                                ? 'border border-amber-500/40 bg-amber-500/5 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/10 dark:text-amber-200'
                                : '';

                            return [
                              'flex items-center gap-3 mx-2 px-3 py-2 text-sm font-medium transition rounded-md',
                              isActive ? baseActive : baseInactive,
                              emphasisClasses,
                              !expanded ? 'justify-center px-0 mx-0' : '',
                            ]
                              .filter(Boolean)
                              .join(' ');
                          }}
                        >
                          <ItemIcon className="h-5 w-5 shrink-0" aria-hidden />
                          {expanded && (
                            <>
                              <span className="truncate">{t(item.titleKey)}</span>
                              {renderBadge(item.badge)}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      {expanded && (
        <div className="border-t border-slate-200 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t('nav.systemVersion')}
        </div>
      )}
    </aside>
  );
}

export default AppSidebar;
