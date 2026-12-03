import React from 'react';
import { User } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';
import { PrimaryTab } from '../types/meddose.ts';
import { BrandMark } from './BrandMark.tsx';

export function TopNav() {
  const {
    lang,
    activeTab,
    setActiveTab,
    secondaryView,
    setSecondaryView,
    firebaseUser,
    me,
    setAuthModalOpen,
  } = useApp();

  const t = COPY[lang];

  const navItems: { id: PrimaryTab; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'courses', label: t.nav.courses },
    { id: 'exams', label: t.nav.exams },
    { id: 'ai', label: t.nav.ai },
    { id: 'saved', label: t.nav.saved },
  ];

  const handleNavClick = (tab: PrimaryTab) => {
    setSecondaryView('none');
    setActiveTab(tab);
  };

  const displayName =
    me?.profile?.fullName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    t.nav.profile;

  return (
    <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        <BrandMark onClick={() => handleNavClick('home')} />

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = secondaryView === 'none' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isActive
                    ? 'border-[#1D4ED8] text-[#0B1F3A] dark:border-blue-400 dark:text-white font-semibold'
                    : 'border-transparent text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => setSecondaryView(secondaryView === 'profile' ? 'none' : 'profile')}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white dark:bg-blue-700 hover:bg-[#1D4ED8] dark:hover:bg-blue-600 text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {me?.profile?.photoUrl ? (
                <img
                  src={me.profile.photoUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 shrink-0" />
              )}
              <span className="max-w-[120px] truncate">{displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white dark:bg-[#1D4ED8] hover:bg-[#1D4ED8] dark:hover:bg-blue-600 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {t.actions.signIn}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
