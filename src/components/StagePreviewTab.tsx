import React from 'react';
import { Bookmark, ClipboardCheck, Lock, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';

interface StagePreviewTabProps {
  tab: 'exams' | 'ai' | 'saved';
}

export function StagePreviewTab({ tab }: StagePreviewTabProps) {
  const { lang, firebaseUser, me, setAuthModalOpen, setActiveTab } = useApp();
  const t = COPY[lang];

  const meta = {
    exams: {
      icon: ClipboardCheck,
      title: t.nav.exams,
      stageLabel: 'Stage 3 Module',
      summary:
        'Timed examinations, full-length mock tests, negative-marking configuration, CTEVT / HA Loksewa / Nursing / Pharmacy / Lab / CEE tracks, and attempt analytics.',
      guestNote: 'Sign in required for full examination attempts and saved result history.',
    },
    ai: {
      icon: Sparkles,
      title: t.nav.ai,
      stageLabel: 'Stage 4 Module',
      summary:
        'Bilingual English & Nepali medical explanations, topic mnemonics, MCQ generation, viva prep, and clinical case education powered by server-side Gemini API with WHO / MoHP / CTEVT references.',
      guestNote: 'Sign in required for personalized AI study history and daily question quota tracking.',
    },
    saved: {
      icon: Bookmark,
      title: t.nav.saved,
      stageLabel: 'Stage 2 & Stage 6 Module',
      summary:
        'Bookmarked topics, saved MCQs, downloaded study PDFs, and offline study sync when connectivity returns.',
      guestNote: 'Sign in required to save bookmarks and sync downloaded materials across devices.',
    },
  }[tab];

  const Icon = meta.icon;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {meta.stageLabel}
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A] dark:text-white">
              {meta.title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {meta.summary}
        </p>

        {!firebaseUser ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <Lock className="w-4 h-4 text-[#DC2626] mt-0.5 shrink-0" />
              <span>{meta.guestNote}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] dark:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {t.actions.signIn}
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs sm:text-sm text-[#0B1F3A] dark:text-blue-200 space-y-1">
            <div className="font-semibold">
              Signed in as {me?.profile?.fullName || firebaseUser.email}
            </div>
            <p>
              {tab === 'saved'
                ? `Current saved bookmarks in database: ${me?.stats.bookmarksCount ?? 0}.`
                : 'Your student account is synced and ready as subsequent stages are enabled.'}
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {t.actions.exploreCourses}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="min-h-[42px] px-5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Try Sample MCQ on Home
          </button>
        </div>
      </div>
    </div>
  );
}
