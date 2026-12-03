import React, { useEffect, useState } from 'react';
import { Edit3, LogOut, Shield, User } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';

export function ProfileView() {
  const {
    lang,
    firebaseUser,
    me,
    getAuthToken,
    setOnboardingOpen,
    logout,
    setSecondaryView,
  } = useApp();

  const t = COPY[lang];
  const [adminOverview, setAdminOverview] = useState<{
    role: string;
    totals: { users: number; courses: number; enrolments: number };
  } | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  const isStaff =
    me?.user.role &&
    ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'TEACHER', 'MODERATOR'].includes(me.user.role);

  useEffect(() => {
    let active = true;
    async function loadAdminStats() {
      if (!isStaff) return;
      try {
        const token = await getAuthToken();
        if (!token) return;
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          throw new Error('Unauthorized');
        }
        const data = await res.json();
        if (active) setAdminOverview(data);
      } catch (err: any) {
        if (active) setAdminError(err.message);
      }
    }
    loadAdminStats();
    return () => {
      active = false;
    };
  }, [isStaff, getAuthToken]);

  if (!firebaseUser || !me) return null;

  const p = me.profile;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-[#0B1F3A] dark:text-white">
          {t.nav.profile}
        </h1>
        <button
          type="button"
          onClick={() => setSecondaryView('none')}
          className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          Back to Dashboard
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
              {p?.photoUrl ? (
                <img
                  src={p.photoUrl}
                  alt={p.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-slate-400" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
                {p?.fullName || firebaseUser.displayName || me.user.email}
              </h2>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                <span>{me.user.email}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{me.user.role}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.actions.editProfile}</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-red-200 dark:border-red-900 text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.actions.signOut}</span>
            </button>
          </div>
        </div>

        {p ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Program Track</dt>
              <dd className="mt-1 font-semibold text-[#0B1F3A] dark:text-white">
                {p.programTrack}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">College / Institute</dt>
              <dd className="mt-1 font-semibold text-[#0B1F3A] dark:text-white">{p.college}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Year / Semester</dt>
              <dd className="mt-1 font-semibold text-[#0B1F3A] dark:text-white">
                {p.academicYear} · {p.semesterOrYear}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Target Exam</dt>
              <dd className="mt-1 font-semibold text-[#0B1F3A] dark:text-white">{p.targetExam}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Daily Study Goal</dt>
              <dd className="mt-1 font-semibold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                {p.dailyStudyGoalMinutes} min/day
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Referral Code</dt>
              <dd className="mt-1 font-semibold font-mono text-[#1D4ED8] dark:text-blue-400">
                {p.referralCode || 'Pending'}
              </dd>
            </div>
          </dl>
        ) : (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Your profile details are incomplete. Click Edit Profile to complete onboarding.
            </p>
          </div>
        )}
      </div>

      {/* Role-Protected Staff Admin Overview */}
      {isStaff && (
        <div className="rounded-2xl bg-[#0B1F3A] text-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-300" />
            <h2 className="font-display text-lg font-bold">
              Admin Overview ({me.user.role})
            </h2>
          </div>
          {adminError ? (
            <p className="text-xs text-red-300">{adminError}</p>
          ) : adminOverview ? (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-blue-200">Registered Users</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                  {adminOverview.totals.users}
                </div>
              </div>
              <div>
                <div className="text-xs text-blue-200">Course Tracks</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                  {adminOverview.totals.courses}
                </div>
              </div>
              <div>
                <div className="text-xs text-blue-200">Active Enrolments</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                  {adminOverview.totals.enrolments}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-blue-200">Loading authorized metrics...</p>
          )}
        </div>
      )}
    </div>
  );
}
