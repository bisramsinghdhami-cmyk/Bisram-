import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  Sparkles,
  Sun,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { AdminLoginView, AdminSession } from './AdminLoginView.tsx';
import { AdminCoursesPanel } from './AdminCoursesPanel.tsx';
import { AdminMcqsPanel, AdminStudyMaterialsPanel } from './AdminContentPanels.tsx';
import {
  AdminAiReviewPanel,
  AdminAnnouncementsPanel,
  AdminPremiumPanel,
  AdminStudentsPanel,
} from './AdminOperationsPanels.tsx';

type AdminSection =
  | 'overview'
  | 'courses'
  | 'notes'
  | 'mcqs'
  | 'videos'
  | 'students'
  | 'premium'
  | 'announcements'
  | 'ai_review';

interface OverviewResponse {
  role: string;
  totals: {
    students: number;
    users: number;
    courses: number;
    publishedCourses: number;
    notes: number;
    videos: number;
    mcqs: number;
    enrolments: number;
    verifiedRevenueNpr: number;
    pendingPayments: number;
    pendingAiReview: number;
  };
  recentLogs: {
    id: number;
    action: string;
    targetEntity: string;
    targetId: string | null;
    createdAt: string;
    detailsJson: Record<string, unknown> | null;
  }[];
}

const SECTIONS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'notes', label: 'Study Notes', icon: FileText },
  { id: 'mcqs', label: 'MCQs', icon: CheckSquare },
  { id: 'videos', label: 'Videos', icon: Video },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'premium', label: 'Premium', icon: CreditCard },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'ai_review', label: 'AI Review', icon: Sparkles },
];

export function AdminDashboard({ onExitToSite }: { onExitToSite: () => void }) {
  const { theme, toggleTheme } = useApp();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!session) return;
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.status === 401 || res.status === 403) {
        setSession(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } finally {
      setLoadingOverview(false);
    }
  }, [session]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (!session) {
    return (
      <AdminLoginView
        onAuthenticated={(newSession) => setSession(newSession)}
        onExitToSite={onExitToSite}
      />
    );
  }

  const activeSectionLabel =
    SECTIONS.find((s) => s.id === activeSection)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="font-display text-base font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Med<span className="text-[#1D4ED8] dark:text-blue-400">Dose</span>
            <span className="text-[#DC2626] dark:text-red-400">Admin</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin Sections">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="truncate font-semibold text-[#0B1F3A] dark:text-white">
            {session.email}
          </div>
          <div className="font-mono text-slate-500 dark:text-slate-400">{session.role}</div>
          <button
            type="button"
            onClick={onExitToSite}
            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            View Student Site
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1-2 actions on right */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
            <span>MedDoseOfficial Admin</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[#0B1F3A] dark:text-white">
              {activeSectionLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#0B1F3A]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSession(null)}
              className="min-h-[38px] px-3.5 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Mobile Section Switcher */}
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                    : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* Section Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#0B1F3A] dark:text-white">
                  Platform Overview
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live database metrics across students, curriculum, assessments, and verified payments.
                </p>
              </div>

              {loadingOverview && !overview ? (
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : overview ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Total Students</div>
                      <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                        {overview.totals.students}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                        {overview.totals.enrolments} enrolments
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Courses</div>
                      <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                        {overview.totals.courses}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                        {overview.totals.publishedCourses} published
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Study Notes</div>
                      <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8] dark:text-blue-400">
                        {overview.totals.notes}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                        {overview.totals.videos} videos
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                      <div className="text-xs text-slate-500 dark:text-slate-400">MCQs</div>
                      <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                        {overview.totals.mcqs}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                        {overview.totals.pendingAiReview} AI pending
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 col-span-2 sm:col-span-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Verified Revenue
                      </div>
                      <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        NPR {overview.totals.verifiedRevenueNpr.toFixed(0)}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                        {overview.totals.pendingPayments} pending payments
                      </div>
                    </div>
                  </div>

                  {/* Quick Jump Actions */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveSection('courses')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-left hover:border-[#1D4ED8]"
                    >
                      Manage Courses & Chapters →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('notes')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-left hover:border-[#1D4ED8]"
                    >
                      Upload Notes & PDFs →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('mcqs')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-left hover:border-[#1D4ED8]"
                    >
                      Add Exam MCQs →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('announcements')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-left hover:border-[#1D4ED8]"
                    >
                      Publish Announcement →
                    </button>
                  </div>

                  {/* Admin Activity Audit Log */}
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                    <h2 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
                      Recent Admin Activity Logs
                    </h2>
                    {overview.recentLogs.length === 0 ? (
                      <p className="text-xs text-slate-500">No admin actions logged yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {overview.recentLogs.map((log) => (
                          <div
                            key={log.id}
                            className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-mono font-semibold text-[#0B1F3A] dark:text-white">
                                {log.action}
                              </span>
                              <span className="text-slate-500 mx-1.5">·</span>
                              <span className="text-slate-600 dark:text-slate-300">
                                {log.targetEntity}
                                {log.targetId ? ` #${log.targetId}` : ''}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums text-slate-400">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}

          {activeSection === 'courses' && (
            <AdminCoursesPanel adminToken={session.token} onChanged={loadOverview} />
          )}

          {activeSection === 'notes' && (
            <AdminStudyMaterialsPanel
              adminToken={session.token}
              mode="notes"
              onChanged={loadOverview}
            />
          )}

          {activeSection === 'mcqs' && (
            <AdminMcqsPanel adminToken={session.token} onChanged={loadOverview} />
          )}

          {activeSection === 'videos' && (
            <AdminStudyMaterialsPanel
              adminToken={session.token}
              mode="video"
              onChanged={loadOverview}
            />
          )}

          {activeSection === 'students' && <AdminStudentsPanel adminToken={session.token} />}

          {activeSection === 'premium' && (
            <AdminPremiumPanel adminToken={session.token} onChanged={loadOverview} />
          )}

          {activeSection === 'announcements' && (
            <AdminAnnouncementsPanel adminToken={session.token} />
          )}

          {activeSection === 'ai_review' && (
            <AdminAiReviewPanel adminToken={session.token} onChanged={loadOverview} />
          )}
        </main>
      </div>
    </div>
  );
}
