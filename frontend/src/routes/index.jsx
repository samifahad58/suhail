import React from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuth, AuthProvider } from '../context/AuthContext';
import { AppProvider } from '../context/AppContext';
import { BrandingProvider } from '../context/BrandingContext';
import { UIProvider } from '../context/useUI';
import ErrorBoundary from '../components/ErrorBoundary';
import SessionTimeoutAlert from '../components/ui/SessionTimeoutAlert';
import AppLayout from '../components/layout/AppLayout';
import { lazyWithRetry } from '../utils/lazyWithRetry';

// Auth & Error pages — static (public routes, needed immediately, very small)
import LoginStandalone from '../pages/LoginStandalone';
import LandingPage from '../pages/LandingPage';
import Forbidden403Page from '../pages/Forbidden403Page';
import NotFoundPage from '../pages/NotFoundPage';

// ── Lazy-loaded app pages ──────────────────────────────────────────────────────
const DashboardPage = lazyWithRetry(() => import('../pages/DashboardPage'));
const RisksPage = lazyWithRetry(() => import('../pages/RisksPage'));
const HeatmapPage = lazyWithRetry(() => import('../pages/HeatmapPage'));
const CompliancePage = lazyWithRetry(() => import('../pages/CompliancePage'));
const LibraryPage = lazyWithRetry(() => import('../pages/LibraryPage'));
const AssetsPage = lazyWithRetry(() => import('../pages/AssetsPage'));
const ReportsPage = lazyWithRetry(() => import('../pages/ReportsPage'));
const SettingsPage = lazyWithRetry(() => import('../pages/SettingsPage'));
const RiskRegisterPage = lazyWithRetry(() => import('../pages/RiskRegisterEntity'));
const RiskLibraryPage = lazyWithRetry(() => import('../pages/RiskLibrary'));
const RiskAssessmentPage = lazyWithRetry(() => import('../pages/RiskAssessment'));
const ExceptionsPage = lazyWithRetry(() => import('../pages/ExceptionsPage'));
const NCACompliancePage = lazyWithRetry(() => import('../pages/NCACompliance'));
const MyTasksPage = lazyWithRetry(() => import('../pages/MyTasksPage'));
const AuditLogsPage = lazyWithRetry(() => import('../pages/AuditLogsPage'));
const PolicyManagementPage = lazyWithRetry(() => import('../pages/PolicyManagement'));
const RiskMaturityHistoryPage = lazyWithRetry(() => import('../pages/RiskMaturityHistory'));
const ThreatLandscapeVisualizationPage = lazyWithRetry(
  () => import('../pages/ThreatLandscapeVisualization')
);
const OrgStructurePage = lazyWithRetry(() => import('../pages/OrgStructure'));
const ManagementReviewsPage = lazyWithRetry(() => import('../pages/ManagementReviews'));
const CommitteesPage = lazyWithRetry(() => import('../pages/CommitteesPage'));
const StrategyPage = lazyWithRetry(() => import('../pages/StrategyPage'));
const EvidenceRepositoryPage = lazyWithRetry(() => import('../pages/EvidenceRepository'));
const AuditPage = lazyWithRetry(() => import('../pages/AuditPage'));
const NotificationsPage = lazyWithRetry(() => import('../pages/NotificationsPage'));
const ApprovalsInboxPage = lazyWithRetry(() => import('../pages/ApprovalsInboxPage'));
const GRCCalendarPage = lazyWithRetry(() => import('../pages/GRCCalendarPage'));
const AuditPlanningPage = lazyWithRetry(() => import('../pages/AuditPlanningPage'));
const AuditPlanDetailPage = lazyWithRetry(() => import('../pages/AuditPlanDetailPage'));
const AuditFindingsPage = lazyWithRetry(() => import('../pages/AuditFindingsPage'));
const AuditFindingDetailPage = lazyWithRetry(() => import('../pages/AuditFindingDetailPage'));
const PolicyDetailPage = lazyWithRetry(() => import('../pages/PolicyDetailPage'));
const MyAcknowledgmentsPage = lazyWithRetry(() => import('../pages/MyAcknowledgmentsPage'));
const AcknowledgmentManagementPage = lazyWithRetry(
  () => import('../pages/AcknowledgmentManagementPage')
);
const CommitteeMeetingsPage = lazyWithRetry(() => import('../pages/CommitteeMeetingsPage'));
const CommitteeMeetingDetailPage = lazyWithRetry(
  () => import('../pages/CommitteeMeetingDetailPage')
);
const ExecutiveReportBuilderPage = lazyWithRetry(() => import('../pages/ExecutiveReportBuilder'));
const GapAnalysisDashboardPage = lazyWithRetry(() => import('../pages/GapAnalysisDashboard'));
const TrendAnalyticsPage = lazyWithRetry(() => import('../pages/TrendAnalyticsPage'));
const AuditExecutionPage = lazyWithRetry(() => import('../pages/AuditExecutionPage'));
const KRIDashboardPage = lazyWithRetry(() => import('../pages/KRIDashboardPage'));
const PolicyTemplatesPage = lazyWithRetry(() => import('../pages/PolicyTemplatesPage'));
const TreatmentPlansPage = lazyWithRetry(() => import('../pages/TreatmentPlansPage'));
const AcknowledgmentDashboardPage = lazyWithRetry(
  () => import('../pages/AcknowledgmentDashboardPage')
);
const RiskAppetitePage = lazyWithRetry(() => import('../pages/RiskAppetitePage'));
const SoAPage = lazyWithRetry(() => import('../pages/SoAPage'));

// ── TPRM ──────────────────────────────────────────────────────────────────────
const VendorsPage = lazyWithRetry(() => import('../pages/vendors/VendorsPage'));
const VendorDetailPage = lazyWithRetry(() => import('../pages/vendors/VendorDetailPage'));
const AssessmentWizardPage = lazyWithRetry(() => import('../pages/vendors/AssessmentWizardPage'));
const VendorFindingsPage = lazyWithRetry(() => import('../pages/vendors/VendorFindingsPage'));

// ── Lazy-loaded admin pages ────────────────────────────────────────────────────
const AdminDashboard = lazyWithRetry(() => import('../pages/admin/AdminDashboard'));
const UsersManagement = lazyWithRetry(() => import('../pages/admin/UsersManagement'));
const GroupsManagement = lazyWithRetry(() => import('../pages/admin/GroupsManagement'));
const RoleManagement = lazyWithRetry(() => import('../pages/admin/RoleManagement'));
const PermissionsMatrix = lazyWithRetry(() => import('../pages/admin/PermissionsMatrix'));
const BackupManagementPage = lazyWithRetry(() => import('../pages/admin/BackupManagementPage'));
const OrganizationSettings = lazyWithRetry(() => import('../pages/admin/OrganizationSettings'));
const SystemSettings = lazyWithRetry(() => import('../pages/admin/SystemSettings'));
const DepartmentsManagement = lazyWithRetry(() => import('../pages/admin/DepartmentsManagement'));
const SystemHealthPage = lazyWithRetry(() => import('../pages/admin/SystemHealthPage'));
const SessionManagementPage = lazyWithRetry(() => import('../pages/admin/SessionManagementPage'));
const PermissionsPage = lazyWithRetry(() => import('../pages/admin/PermissionsPage'));

// ─── Shared spinner ────────────────────────────────────────────────────────────
const Spinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
  </div>
);

// ─── Root layout — ONE AuthProvider for ALL routes ────────────────────────────
// This is the key fix: a single shared AuthProvider so that login() state changes
// are visible to ProtectedRoute without a full unmount/remount cycle.
const RootLayout = () => (
  <ErrorBoundary>
    <AuthProvider>
      <BrandingProvider>
        <UIProvider>
          <AppProvider>
            <React.Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center bg-gray-900">
                  <div className="text-center">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-white">Loading application...</p>
                  </div>
                </div>
              }
            >
              <Outlet />
              <SessionTimeoutAlert />
            </React.Suspense>
          </AppProvider>
        </UIProvider>
      </BrandingProvider>
    </AuthProvider>
  </ErrorBoundary>
);

// ─── Auth guard — renders <Outlet /> or redirects to /login ───────────────────
const RequireAuth = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
};

// ─── Admin guard — requires admin role on top of auth ─────────────────────────
const RequireAdmin = () => {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const isAdmin = user?.is_admin === true || user?.is_superuser === true || user?.role === 'admin';
  if (!isAdmin) return <Navigate to="/403" replace />;
  return <Outlet />;
};

// ─── Router ────────────────────────────────────────────────────────────────────
const router = createBrowserRouter([
  {
    // Root layout: shared AuthProvider for every route
    element: <RootLayout />,
    children: [
      // ── Public routes (no auth required) ──────────────────────────────────
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginStandalone /> },
      { path: '/403', element: <Forbidden403Page /> },
      { path: '*', element: <NotFoundPage /> },

      // ── Protected app routes ───────────────────────────────────────────────
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            element: <AppLayout />,
            children: [
              { path: 'dashboard', element: <DashboardPage /> },
              { path: 'tasks', element: <MyTasksPage /> },
              { path: 'approvals', element: <ApprovalsInboxPage /> },
              { path: 'calendar', element: <GRCCalendarPage /> },
              { path: 'risks', element: <RisksPage /> },
              { path: 'risks/register', element: <RiskRegisterPage /> },
              { path: 'risks/new', element: <RisksPage /> },
              { path: 'risks/library', element: <RiskLibraryPage /> },
              { path: 'risks/assessment', element: <RiskAssessmentPage /> },
              { path: 'risks/exceptions', element: <ExceptionsPage /> },
              { path: 'risks/matrix', element: <HeatmapPage /> },
              { path: 'risks/heatmap', element: <HeatmapPage /> },
              { path: 'risks/history', element: <RiskMaturityHistoryPage /> },
              { path: 'risks/threat-landscape', element: <ThreatLandscapeVisualizationPage /> },
              { path: 'compliance', element: <CompliancePage /> },
              { path: 'compliance/ecc', element: <NCACompliancePage /> },
              { path: 'compliance/frameworks', element: <NCACompliancePage /> },
              { path: 'compliance/controls', element: <CompliancePage /> },
              { path: 'compliance/evidence', element: <EvidenceRepositoryPage /> },
              { path: 'compliance/audit', element: <AuditPage /> },
              { path: 'governance/policies', element: <PolicyManagementPage /> },
              { path: 'governance/policies/:id', element: <PolicyDetailPage /> },
              { path: 'governance/structure', element: <OrgStructurePage /> },
              { path: 'governance/strategy', element: <StrategyPage /> },
              { path: 'governance/committees', element: <CommitteesPage /> },
              {
                path: 'governance/committees/:committeeId/meetings',
                element: <CommitteeMeetingsPage />,
              },
              {
                path: 'governance/committees/:committeeId/meetings/:meetingId',
                element: <CommitteeMeetingDetailPage />,
              },
              { path: 'governance/reviews', element: <ManagementReviewsPage /> },
              { path: 'library', element: <LibraryPage /> },
              { path: 'assets', element: <AssetsPage /> },
              { path: 'reports', element: <ReportsPage /> },
              { path: 'audit-logs', element: <AuditLogsPage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'notifications', element: <NotificationsPage /> },
              { path: 'audit-plans', element: <AuditPlanningPage /> },
              { path: 'audit-plans/:id', element: <AuditPlanDetailPage /> },
              { path: 'audit-findings', element: <AuditFindingsPage /> },
              { path: 'audit-findings/:id', element: <AuditFindingDetailPage /> },
              { path: 'my-acknowledgments', element: <MyAcknowledgmentsPage /> },
              { path: 'acknowledgment-management', element: <AcknowledgmentManagementPage /> },
              { path: 'executive-report', element: <ExecutiveReportBuilderPage /> },
              { path: 'gap-analysis', element: <GapAnalysisDashboardPage /> },
              { path: 'trend-analytics', element: <TrendAnalyticsPage /> },
              { path: 'audit-execution/:executionId', element: <AuditExecutionPage /> },
              { path: 'kri-monitoring', element: <KRIDashboardPage /> },
              { path: 'policy-templates', element: <PolicyTemplatesPage /> },
              { path: 'treatment-plans', element: <TreatmentPlansPage /> },
              { path: 'acknowledgment-dashboard', element: <AcknowledgmentDashboardPage /> },
              { path: 'risk-appetite', element: <RiskAppetitePage /> },
              { path: 'soa', element: <SoAPage /> },
              // TPRM
              { path: 'vendors', element: <VendorsPage /> },
              { path: 'vendors/:id', element: <VendorDetailPage /> },
              { path: 'vendors/:id/assess', element: <AssessmentWizardPage /> },
              { path: 'vendor-findings', element: <VendorFindingsPage /> },
            ],
          },
        ],
      },

      // ── Admin routes ───────────────────────────────────────────────────────
      {
        element: <RequireAdmin />,
        children: [
          {
            path: '/admin',
            element: <AppLayout />,
            children: [
              { index: true, element: <Navigate to="/admin/dashboard" replace /> },
              { path: 'dashboard', element: <AdminDashboard /> },
              { path: 'users', element: <UsersManagement /> },
              { path: 'groups', element: <GroupsManagement /> },
              { path: 'roles', element: <RoleManagement /> },
              { path: 'permissions', element: <PermissionsMatrix /> },
              { path: 'backup', element: <BackupManagementPage /> },
              { path: 'settings', element: <SystemSettings /> },
              { path: 'organization', element: <OrganizationSettings /> },
              { path: 'departments', element: <DepartmentsManagement /> },
              { path: 'health', element: <SystemHealthPage /> },
              { path: 'sessions', element: <SessionManagementPage /> },
              { path: 'permissions-map', element: <PermissionsPage /> },
            ],
          },
        ],
      },
    ],
  },
]);

export const AppRoutes = () => router;
