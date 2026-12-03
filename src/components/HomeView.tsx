import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Megaphone,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';

export function HomeView() {
  const {
    lang,
    firebaseUser,
    authLoading,
    me,
    enrolments,
    catalogCourses,
    sampleMcqs,
    announcements,
    catalogLoading,
    setActiveTab,
    setAuthModalOpen,
    setOnboardingOpen,
  } = useApp();

  const t = COPY[lang];
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const sampleQuestion = sampleMcqs[0] ?? null;
  const selectedOption =
    sampleQuestion?.options.find((opt) => opt.id === selectedOptionId) ?? null;

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-44 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
      {/* Authenticated Student Dashboard vs Guest Landing Hero */}
      {firebaseUser && me ? (
        <section className="space-y-6">
          {/* Personalized Student Header */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{me.profile?.programTrack || 'Student Account'}</span>
                {me.profile?.targetExam && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{me.profile.targetExam}</span>
                  </>
                )}
                {me.profile?.college && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{me.profile.college}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white">
                {me.profile?.fullName
                  ? `${t.dashboard.welcomeBack}, ${me.profile.fullName}`
                  : t.dashboard.welcomeTitle}
              </h1>

              {me.profile ? (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t.dashboard.studyGoal}:{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#0B1F3A] dark:text-white">
                    {me.profile.dailyStudyGoalMinutes} min/day
                  </span>
                  {me.profile.weakSubjects.length > 0 && (
                    <>
                      {' · '}
                      <span>Focus: {me.profile.weakSubjects.slice(0, 3).join(', ')}</span>
                    </>
                  )}
                </p>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Complete your onboarding profile to personalize your learning tracks.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!me.user.onboardingCompleted && (
                <button
                  type="button"
                  onClick={() => setOnboardingOpen(true)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  Complete Onboarding
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{t.actions.exploreCourses}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Real Enrolment & Empty State Section */}
          {enrolments.length === 0 ? (
            <div className="rounded-2xl bg-[#0B1F3A] text-white p-6 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-2xl font-bold text-balance">
                  {t.dashboard.welcomeTitle}
                </h2>
                <p className="text-blue-100 text-base">{t.dashboard.welcomeSubtitle}</p>
                <p className="text-xs text-blue-200/90 pt-1">
                  {t.dashboard.noEnrolmentsNotice}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className="min-h-[46px] px-6 py-3 rounded-xl bg-white text-[#0B1F3A] hover:bg-blue-50 font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t.actions.exploreCourses}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A] dark:text-white">
                  {t.dashboard.myCourses}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {t.actions.exploreCourses}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {enrolments.map((item) => (
                  <div
                    key={item.enrolmentId}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{item.trackCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{item.code}</span>
                        {item.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#DC2626] dark:text-red-400">
                              DEMO
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold text-[#0B1F3A] dark:text-white">
                        {lang === 'ne' ? item.titleNe : item.titleEn}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {lang === 'ne' ? item.overviewNe : item.overviewEn}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Enrolled {new Date(item.enrolledAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('courses')}
                        className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
                      >
                        Open Track
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Genuine Progress Notice (only shown when genuine progress exists) */}
          {me.stats.startedTopicsCount > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] dark:text-white">
                {t.dashboard.continueLearning}
              </h2>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Topics Started</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                    {me.stats.startedTopicsCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Completed</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8] dark:text-blue-400">
                    {me.stats.completedTopicsCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Bookmarks</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                    {me.stats.bookmarksCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Exam Attempts</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                    {me.stats.examAttemptsCount}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Guest Hero Split */
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
              <div className="text-xs font-semibold tracking-wide text-[#DC2626] dark:text-red-400">
                {t.philosophy}
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-[#0B1F3A] dark:text-white leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                {t.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {t.hero.subhead}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="min-h-[46px] px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>{t.actions.exploreCourses}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="min-h-[46px] px-6 py-3 rounded-xl border border-[#0B1F3A] dark:border-slate-600 text-[#0B1F3A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-sm whitespace-nowrap shrink-0 transition-colors"
                >
                  {t.actions.signIn} / {t.actions.register}
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                {t.hero.guestNotice}
              </p>
            </div>

            <div className="lg:col-span-5 bg-slate-100 dark:bg-slate-800 min-h-[240px] relative">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_medical_study_1796275871334.jpg"
                  alt="Medical anatomy, textbook, and clinical diagnostics illustration"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-white">
                  <Stethoscope className="w-12 h-12 mb-3 opacity-90" />
                  <p className="font-display font-bold text-lg">MedDoseOfficial</p>
                  <p className="text-xs text-blue-100 mt-1">{t.tagline}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Sample MCQ & Announcements Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sample MCQ Interactive Widget (Clearly Marked DEMO) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A] dark:text-white">
              {t.dashboard.dailyChallenge}
            </h2>
            <span className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
              {t.dashboard.demoLabel}
            </span>
          </div>

          {catalogLoading ? (
            <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : sampleQuestion ? (
            <div className="space-y-4">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                <span>{sampleQuestion.examTrackTag || 'Medical Sciences'}</span>
                <span aria-hidden="true">·</span>
                <span>Difficulty: {sampleQuestion.difficulty}</span>
              </div>

              <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                {lang === 'ne' && sampleQuestion.questionNe
                  ? sampleQuestion.questionNe
                  : sampleQuestion.questionEn}
              </p>

              <div className="space-y-2">
                {sampleQuestion.options.map((opt) => {
                  const isPicked = selectedOptionId === opt.id;
                  const showState = selectedOptionId !== null;
                  let btnStyle =
                    'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200';
                  if (showState && opt.isCorrect) {
                    btnStyle =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                  } else if (showState && isPicked && !opt.isCorrect) {
                    btnStyle =
                      'border-[#DC2626] bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-left text-sm flex items-center justify-between gap-3 transition-colors ${btnStyle}`}
                    >
                      <span>
                        <span className="font-mono font-semibold mr-2">{opt.optionLabel}.</span>
                        {lang === 'ne' && opt.optionTextNe ? opt.optionTextNe : opt.optionTextEn}
                      </span>
                      {showState && opt.isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {showState && isPicked && !opt.isCorrect && (
                        <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm space-y-1.5">
                  <div className="font-semibold text-[#0B1F3A] dark:text-white">
                    {selectedOption.isCorrect ? 'Correct Answer' : 'Review Explanation'}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'ne' && sampleQuestion.explanationNe
                      ? sampleQuestion.explanationNe
                      : sampleQuestion.explanationEn}
                  </p>
                  {sampleQuestion.sourceReference && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Reference: {sampleQuestion.sourceReference}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No sample questions loaded yet.
            </p>
          )}
        </div>

        {/* Announcements & Learning Tracks Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
                <span>{t.dashboard.announcements}</span>
              </h2>
            </div>

            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No announcements published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {announcements.map((item) => (
                  <div
                    key={item.id}
                    className="pb-3 last:pb-0 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      {item.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#DC2626] dark:text-red-400">
                            DEMO
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {lang === 'ne' && item.titleNe ? item.titleNe : item.titleEn}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'ne' && item.bodyNe ? item.bodyNe : item.bodyEn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
                <span>11 Medical & Exam Tracks</span>
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {catalogCourses.length} tracks
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Organized as Course → Subject → Chapter → Topic across HA, Nursing, Lab Assistant, Pharmacy, MBBS, BDS, Public Health, Ophthalmology, CTEVT, Health Loksewa, and CEE.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-[#0B1F3A] dark:text-white inline-flex items-center gap-2 transition-colors"
            >
              <span>Browse All Tracks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
