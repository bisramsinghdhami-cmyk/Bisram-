import React, { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Edit3, Plus, Trash2 } from 'lucide-react';
import { PROGRAM_TRACKS } from '../../i18n/translations.ts';

interface TopicNode {
  id: number;
  chapterId: number;
  titleEn: string;
  titleNe: string;
  estimatedMinutes: number;
}

interface ChapterNode {
  id: number;
  subjectId: number;
  titleEn: string;
  titleNe: string;
  summaryEn: string | null;
  topics: TopicNode[];
}

interface SubjectNode {
  id: number;
  courseId: number;
  titleEn: string;
  titleNe: string;
  description: string | null;
  chapters: ChapterNode[];
}

export interface CourseTreeNode {
  id: number;
  slug: string;
  code: string;
  titleEn: string;
  titleNe: string;
  trackCategory: string;
  overviewEn: string;
  overviewNe: string;
  status: string;
  isDemo: boolean;
  isPremium: boolean;
  sortOrder: number;
  subjects: SubjectNode[];
}

interface AdminCoursesPanelProps {
  adminToken: string;
  onChanged: () => void;
}

export function AdminCoursesPanel({ adminToken, onChanged }: AdminCoursesPanelProps) {
  const [tree, setTree] = useState<CourseTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);

  // Course form state
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [code, setCode] = useState('');
  const [trackCategory, setTrackCategory] = useState(PROGRAM_TRACKS[0]);
  const [overviewEn, setOverviewEn] = useState('');
  const [status, setStatus] = useState('published');
  const [isPremium, setIsPremium] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  // Inline child creation states
  const [subjectTitleByCourse, setSubjectTitleByCourse] = useState<Record<number, string>>({});
  const [chapterTitleBySubject, setChapterTitleBySubject] = useState<Record<number, string>>({});
  const [topicTitleByChapter, setTopicTitleByChapter] = useState<Record<number, string>>({});

  // Inline editing states for subjects/chapters
  const [editingSubject, setEditingSubject] = useState<{ id: number; titleEn: string } | null>(
    null
  );
  const [editingChapter, setEditingChapter] = useState<{ id: number; titleEn: string } | null>(
    null
  );

  const loadTree = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/courses/tree', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load courses.');
      setTree(data.courses ?? []);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  const openNewCourse = () => {
    setEditingCourseId(null);
    setTitleEn('');
    setTitleNe('');
    setCode('');
    setTrackCategory(PROGRAM_TRACKS[0]);
    setOverviewEn('');
    setStatus('published');
    setIsPremium(false);
    setIsDemo(false);
    setCourseFormOpen(true);
  };

  const openEditCourse = (c: CourseTreeNode) => {
    setEditingCourseId(c.id);
    setTitleEn(c.titleEn);
    setTitleNe(c.titleNe);
    setCode(c.code);
    setTrackCategory(c.trackCategory);
    setOverviewEn(c.overviewEn);
    setStatus(c.status);
    setIsPremium(c.isPremium);
    setIsDemo(c.isDemo);
    setCourseFormOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const url = editingCourseId
        ? `/api/admin/courses/${editingCourseId}`
        : '/api/admin/courses';
      const method = editingCourseId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          titleEn,
          titleNe,
          code,
          trackCategory,
          overviewEn,
          status,
          isPremium,
          isDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save course.');
      setCourseFormOpen(false);
      await loadTree();
      onChanged();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteCourse = async (id: number, name: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/courses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to delete ${name}.`);
      await loadTree();
      onChanged();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAddSubject = async (courseId: number) => {
    const title = (subjectTitleByCourse[courseId] || '').trim();
    if (!title) return;
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ courseId, titleEn: title }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add subject.');
      setSubjectTitleByCourse((prev) => ({ ...prev, [courseId]: '' }));
      await loadTree();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveSubjectEdit = async () => {
    if (!editingSubject || !editingSubject.titleEn.trim()) return;
    const res = await fetch(`/api/admin/subjects/${editingSubject.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ titleEn: editingSubject.titleEn.trim() }),
    });
    if (res.ok) {
      setEditingSubject(null);
      await loadTree();
    }
  };

  const handleDeleteSubject = async (id: number) => {
    await fetch(`/api/admin/subjects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadTree();
  };

  const handleAddChapter = async (subjectId: number) => {
    const title = (chapterTitleBySubject[subjectId] || '').trim();
    if (!title) return;
    const res = await fetch('/api/admin/chapters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ subjectId, titleEn: title }),
    });
    if (res.ok) {
      setChapterTitleBySubject((prev) => ({ ...prev, [subjectId]: '' }));
      await loadTree();
    }
  };

  const handleSaveChapterEdit = async () => {
    if (!editingChapter || !editingChapter.titleEn.trim()) return;
    const res = await fetch(`/api/admin/chapters/${editingChapter.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ titleEn: editingChapter.titleEn.trim() }),
    });
    if (res.ok) {
      setEditingChapter(null);
      await loadTree();
    }
  };

  const handleDeleteChapter = async (id: number) => {
    await fetch(`/api/admin/chapters/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadTree();
  };

  const handleAddTopic = async (chapterId: number) => {
    const title = (topicTitleByChapter[chapterId] || '').trim();
    if (!title) return;
    const res = await fetch('/api/admin/topics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ chapterId, titleEn: title }),
    });
    if (res.ok) {
      setTopicTitleByChapter((prev) => ({ ...prev, [chapterId]: '' }));
      await loadTree();
    }
  };

  const handleDeleteTopic = async (id: number) => {
    await fetch(`/api/admin/topics/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadTree();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
            Course Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create, edit, publish, and delete Courses → Subjects → Chapters → Topics.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewCourse}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Course</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {courseFormOpen && (
        <form
          onSubmit={handleSaveCourse}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
              {editingCourseId ? 'Edit Course' : 'New Course'}
            </h3>
            <button
              type="button"
              onClick={() => setCourseFormOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Course Code *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. HA-2026"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Track Category *
              </label>
              <select
                value={trackCategory}
                onChange={(e) => setTrackCategory(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {PROGRAM_TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Course Title (English) *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Health Assistant Clinical Medicine"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Course Title (Nepali)
              </label>
              <input
                type="text"
                value={titleNe}
                onChange={(e) => setTitleNe(e.target.value)}
                placeholder="हेल्थ असिस्टेन्ट क्लिनिकल मेडिसिन"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Course Overview *
            </label>
            <textarea
              required
              rows={2}
              value={overviewEn}
              onChange={(e) => setOverviewEn(e.target.value)}
              placeholder="Syllabus scope, target examination, and key outcomes..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Premium Course</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDemo}
                onChange={(e) => setIsDemo(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Mark as Sample / DEMO</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="min-h-[40px] px-5 rounded-xl bg-[#0B1F3A] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              {editingCourseId ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : tree.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          No courses created yet. Click Add Course to create your first track.
        </div>
      ) : (
        <div className="space-y-3">
          {tree.map((course) => {
            const expanded = expandedCourseId === course.id;
            return (
              <div
                key={course.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedCourseId(expanded ? null : course.id)}
                    className="flex items-start gap-2.5 text-left flex-1"
                  >
                    {expanded ? (
                      <ChevronDown className="w-4 h-4 mt-1 shrink-0 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 mt-1 shrink-0 text-slate-500" />
                    )}
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold">{course.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.trackCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {course.subjects.length} subjects
                        </span>
                        {course.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#DC2626] font-semibold">DEMO</span>
                          </>
                        )}
                      </div>
                      <div className="font-display font-bold text-sm sm:text-base text-[#0B1F3A] dark:text-white mt-0.5">
                        {course.titleEn}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCourse(course)}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id, course.titleEn)}
                      className="min-h-[36px] px-3 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5 space-y-4">
                    {/* Add Subject Row */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={subjectTitleByCourse[course.id] || ''}
                        onChange={(e) =>
                          setSubjectTitleByCourse((prev) => ({
                            ...prev,
                            [course.id]: e.target.value,
                          }))
                        }
                        placeholder="Add subject (e.g. Anatomy, Pharmacology)..."
                        className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSubject(course.id)}
                        className="min-h-[40px] px-4 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Add Subject
                      </button>
                    </div>

                    {course.subjects.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No subjects in this course yet. Add a subject above.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {course.subjects.map((subject) => (
                          <div
                            key={subject.id}
                            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              {editingSubject?.id === subject.id ? (
                                <div className="flex items-center gap-2 flex-1">
                                  <input
                                    type="text"
                                    value={editingSubject.titleEn}
                                    onChange={(e) =>
                                      setEditingSubject({
                                        ...editingSubject,
                                        titleEn: e.target.value,
                                      })
                                    }
                                    className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleSaveSubjectEdit}
                                    className="px-3 min-h-[36px] rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold"
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <div className="font-semibold text-sm text-[#0B1F3A] dark:text-white">
                                  Subject: {subject.titleEn}
                                </div>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingSubject({ id: subject.id, titleEn: subject.titleEn })
                                  }
                                  className="px-2.5 py-1 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubject(subject.id)}
                                  className="px-2.5 py-1 rounded-md text-xs text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>

                            {/* Add Chapter Row */}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={chapterTitleBySubject[subject.id] || ''}
                                onChange={(e) =>
                                  setChapterTitleBySubject((prev) => ({
                                    ...prev,
                                    [subject.id]: e.target.value,
                                  }))
                                }
                                placeholder="Add chapter..."
                                className="flex-1 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddChapter(subject.id)}
                                className="min-h-[36px] px-3 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                              >
                                Add Chapter
                              </button>
                            </div>

                            {subject.chapters.length > 0 && (
                              <div className="space-y-2 pl-3 border-l border-slate-200 dark:border-slate-700">
                                {subject.chapters.map((chapter) => (
                                  <div key={chapter.id} className="space-y-2 py-1">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      {editingChapter?.id === chapter.id ? (
                                        <div className="flex items-center gap-2 flex-1">
                                          <input
                                            type="text"
                                            value={editingChapter.titleEn}
                                            onChange={(e) =>
                                              setEditingChapter({
                                                ...editingChapter,
                                                titleEn: e.target.value,
                                              })
                                            }
                                            className="flex-1 min-h-[32px] px-2 rounded border border-slate-300 dark:border-slate-700 text-xs"
                                          />
                                          <button
                                            type="button"
                                            onClick={handleSaveChapterEdit}
                                            className="px-2.5 py-1 rounded bg-[#1D4ED8] text-white text-xs"
                                          >
                                            Save
                                          </button>
                                        </div>
                                      ) : (
                                        <span className="font-medium text-slate-800 dark:text-slate-200">
                                          Chapter: {chapter.titleEn}
                                        </span>
                                      )}
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingChapter({
                                              id: chapter.id,
                                              titleEn: chapter.titleEn,
                                            })
                                          }
                                          className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteChapter(chapter.id)}
                                          className="text-[#DC2626]"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </div>

                                    {/* Topics inside Chapter */}
                                    <div className="flex gap-2">
                                      <input
                                        type="text"
                                        value={topicTitleByChapter[chapter.id] || ''}
                                        onChange={(e) =>
                                          setTopicTitleByChapter((prev) => ({
                                            ...prev,
                                            [chapter.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Add topic..."
                                        className="flex-1 min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddTopic(chapter.id)}
                                        className="min-h-[32px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                      >
                                        + Topic
                                      </button>
                                    </div>

                                    {chapter.topics.length > 0 && (
                                      <ul className="space-y-1 pl-2 text-xs text-slate-600 dark:text-slate-400">
                                        {chapter.topics.map((topic) => (
                                          <li
                                            key={topic.id}
                                            className="flex items-center justify-between gap-2"
                                          >
                                            <span>• {topic.titleEn}</span>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteTopic(topic.id)}
                                              className="text-[11px] text-[#DC2626] hover:underline"
                                            >
                                              Remove
                                            </button>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
