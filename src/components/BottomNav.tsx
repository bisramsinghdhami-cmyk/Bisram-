import React from 'react';
import { Bookmark, BookOpen, ClipboardCheck, Home, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';
import { PrimaryTab } from '../types/meddose.ts';

export function BottomNav() {
  const { lang, activeTab, setActiveTab, secondaryView, setSecondaryView } = useApp();
  const t = COPY[lang];

  const tabs: { id: PrimaryTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'courses', label: t.nav.courses, icon: BookOpen },
    { id: 'exams', label: t.nav.exams, icon: ClipboardCheck },
    { id: 'ai', label: t.nav.ai, icon: Sparkles },
    { id: 'saved', label: t.nav.saved, icon: Bookmark },
  ];

  return (
    <nav
      aria-label="Mobile Primary Tabs"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
    >
      <div className="grid grid-cols-5 h-full max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = secondaryView === 'none' && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSecondaryView('none');
                setActiveTab(tab.id);
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
                isActive
                  ? 'text-[#1D4ED8] dark:text-blue-400 font-semibold'
                  : 'text-slate-500 hover:text-[#0B1F3A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[10px] leading-tight whitespace-nowrap shrink-0">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
