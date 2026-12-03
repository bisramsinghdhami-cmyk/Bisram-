import React from 'react';
import { Globe, Moon, ShieldCheck, Sun, UserCog } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';

export function WorkspaceBar() {
  const {
    theme,
    toggleTheme,
    lang,
    setLang,
    me,
    secondaryView,
    setSecondaryView,
  } = useApp();

  const t = COPY[lang];
  const isStaff =
    me?.user.role &&
    ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'TEACHER', 'MODERATOR'].includes(me.user.role);

  return (
    <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-600 dark:text-slate-300 font-medium tracking-wide">
          {t.tagline}
        </span>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label="Language selector"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400 mx-1.5 shrink-0" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`min-h-[30px] px-2.5 rounded-md font-semibold whitespace-nowrap shrink-0 transition-colors ${
                lang === 'en'
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('ne')}
              className={`min-h-[30px] px-2.5 rounded-md font-semibold whitespace-nowrap shrink-0 transition-colors ${
                lang === 'ne'
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              नेपाली
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#0B1F3A]" />
                <span>Dark</span>
              </>
            )}
          </button>

          {/* Privacy & Terms */}
          <button
            type="button"
            onClick={() => setSecondaryView(secondaryView === 'legal' ? 'none' : 'legal')}
            className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" />
            <span className="hidden sm:inline">{t.actions.privacyTerms}</span>
          </button>

          {isStaff && (
            <button
              type="button"
              onClick={() => {
                window.history.pushState({}, '', '/admin');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="min-h-[34px] px-3 rounded-lg bg-[#0B1F3A] text-white dark:bg-blue-700 inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0"
            >
              <UserCog className="w-3.5 h-3.5" />
              <span>{t.actions.adminPanel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
