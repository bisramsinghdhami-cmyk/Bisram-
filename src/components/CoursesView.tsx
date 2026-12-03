import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Layers, Search } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';
import { CourseTrack } from '../types/meddose.ts';

export function CoursesView() {
  const {
    lang,
    catalogCourses,
    catalogLoading,
    catalogError,
    enrolments,
    enrolInCourse,
  } = useApp();

  const t = COPY[lang];
  const [search, setSearch] = useState('');
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>('ALL');
  const [enrollingId, setEnrollingId] = useState<number | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<CourseTrack | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const enrolledCourseIds = useMemo(
    () => new Set(enrolments.map((e) => e.courseId)),
    [enrolments]
  );

  const filterCategories = ['ALL', 'Health Assistant (HA)', 'Nursing', 'Pharmacy', 'MBBS', 'CTEVT', 'Health Loksewa', 'CEE Preparation'];

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogCourses.filter((course) => {
      const matchesFilter =
        selectedTrackFilter === 'ALL' || course.trackCategory === selectedTrackFilter;
      const matchesSearch =
        !q ||
        course.titleEn.toLowerCase().includes(q) ||
        course.titleNe.toLowerCase().includes(q) ||
        course.trackCategory.toLowerCase().includes(q) ||
        course.code.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [catalogCourses, search, selectedTrackFilter]);

  const handleEnrol = async (courseId: number) => {
    setEnrollingId(courseId);
    setFeedback(null);
    try {
      const ok = await enrolInCourse(courseId);
      if (ok) {
        setFeedback('Course enrolled and saved to your student dashboard.');
      }
    } catch (err: any) {
      setFeedback(err.message || 'Unable to enrol right now.');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Course → Subject → Chapter → Topic · Sample Catalog (DEMO)
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white">
            {t.nav.courses}
          </h1>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search HA, Nursing, MBBS, CEE..."
            aria-label="Search courses"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterCategories.map((cat) => {
          const active = selectedTrackFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedTrackFilter(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat === 'ALL' ? 'All Tracks' : cat}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs sm:text-sm text-[#0B1F3A] dark:text-blue-200">
          {feedback}
        </div>
      )}

      {catalogError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
          {catalogError}
        </div>
      )}

      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No matching learning tracks found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map((course) => {
            const isEnrolled = enrolledCourseIds.has(course.id);
            return (
              <article
                key={course.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                    {course.coverImageUrl ? (
                      <img
                        src={course.coverImageUrl}
                        alt={course.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-white">
                        <BookOpen className="w-8 h-8" />
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{course.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.trackCategory}</span>
                      {course.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#DC2626] dark:text-red-400">
                            DEMO
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold text-[#0B1F3A] dark:text-white leading-snug">
                      {lang === 'ne' ? course.titleNe : course.titleEn}
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'ne' ? course.overviewNe : course.overviewEn}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedCourse(course)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Structure</span>
                  </button>

                  {isEnrolled ? (
                    <span className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.actions.enrolled}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnrol(course.id)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
                    >
                      {enrollingId === course.id ? 'Enrolling...' : t.actions.enrol}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Course Structure Preview Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedCourse.code} · {selectedCourse.trackCategory} · DEMO Structure
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
                  {lang === 'ne' ? selectedCourse.titleNe : selectedCourse.titleEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'ne' ? selectedCourse.overviewNe : selectedCourse.overviewEn}
            </p>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-[#0B1F3A] dark:text-white">
                Planned Hierarchy (Stage 2 Content Rollout)
              </div>
              <p>Course → Subject → Chapter → Topic</p>
              <p>
                Includes study notes, PDFs, MCQs, mnemonics, viva preparation, practical guides, and previous-year questions published by verified administrators.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
