/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './contexts/AppContext.tsx';
import { TopNav } from './components/TopNav.tsx';
import { WorkspaceBar } from './components/WorkspaceBar.tsx';
import { BottomNav } from './components/BottomNav.tsx';
import { HomeView } from './components/HomeView.tsx';
import { CoursesView } from './components/CoursesView.tsx';
import { StagePreviewTab } from './components/StagePreviewTab.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { LegalView } from './components/LegalView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { OnboardingModal } from './components/OnboardingModal.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';

function AppShell() {
  const { activeTab, secondaryView, setSecondaryView, setActiveTab } = useApp();
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.pathname === '/admin'
  );

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname === '/admin');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openAdminPortal = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
  };

  const exitAdminPortal = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setSecondaryView('none');
  };

  if (isAdminRoute) {
    return <AdminDashboard onExitToSite={exitAdminPortal} />;
  }

  const renderMainContent = () => {
    if (secondaryView === 'profile') {
      return <ProfileView />;
    }
    if (secondaryView === 'legal') {
      return <LegalView />;
    }

    switch (activeTab) {
      case 'home':
        return <HomeView />;
      case 'courses':
        return <CoursesView />;
      case 'exams':
        return <StagePreviewTab tab="exams" />;
      case 'ai':
        return <StagePreviewTab tab="ai" />;
      case 'saved':
        return <StagePreviewTab tab="saved" />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopNav />
      <WorkspaceBar />

      <main className="flex-1 pb-24 md:pb-12">{renderMainContent()}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mb-16 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            © {new Date().getFullYear()} MedDoseOfficial · Your Medical Study Partner.
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setSecondaryView('none');
                setActiveTab('courses');
              }}
              className="hover:text-[#0B1F3A] dark:hover:text-white"
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => setSecondaryView('legal')}
              className="hover:text-[#0B1F3A] dark:hover:text-white"
            >
              Privacy Policy & Terms
            </button>
            <button
              type="button"
              onClick={openAdminPortal}
              className="hover:text-[#0B1F3A] dark:hover:text-white font-medium"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>

      <BottomNav />
      <AuthModal />
      <OnboardingModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
