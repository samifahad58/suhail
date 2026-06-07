import React from 'react';
import { Outlet } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import AppNavbar from './AppNavbar';
import { useUI } from '../../context/useUI';
import { useAuth } from '../../context/AuthContext';
import ImpersonationBanner, { BANNER_HEIGHT } from '../ui/ImpersonationBanner';
import ErrorBoundary from '../ErrorBoundary';

export default function AppLayout() {
  const { isRtl, t } = useUI();
  const { isImpersonating } = useAuth();

  return (
    <>
      {/* T-602: Skip Navigation — visible on keyboard focus only */}
      <a href="#main-content" className="skip-nav">
        {t('a11y.skipToContent') || 'تخطي إلى المحتوى الرئيسي'}
      </a>

      {/* Fixed impersonation warning — renders above everything */}
      <ImpersonationBanner />

      <div
        className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950"
        dir={isRtl ? 'rtl' : 'ltr'}
        style={isImpersonating ? { paddingTop: BANNER_HEIGHT } : undefined}
      >
        <AppSidebar />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex flex-1 flex-col min-w-0 overflow-y-auto focus:outline-none"
        >
          <AppNavbar />
          <div className="flex-1 p-6 pb-20 md:p-8 md:pb-24 bg-slate-50/50 dark:bg-transparent">
            {/* T-603: Page-level ErrorBoundary — catches crashes in any page
                while keeping sidebar + navbar intact */}
            <ErrorBoundary level="page">
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </>
  );
}
