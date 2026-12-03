import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileText, Plus, Trash2, Upload, Video } from 'lucide-react';
import type { CourseTreeNode } from './AdminCoursesPanel.tsx';

interface MaterialRow {
  id: number;
  courseId: number | null;
  subjectId: number | null;
  materialType: string;
  titleEn: string;
  titleNe: string | null;
  contentMarkdown: string | null;
  resourceUrl: string | null;
  durationSeconds: number | null;
  isDownloadable: boolean;
  isPremium: boolean;
  isDemo: boolean;
  sourceReference: string | null;
  courseTitle: string | null;
  subjectTitle: string | null;
  createdAt: string;
}

interface McqRow {
  id: number;
  questionEn: string;
  explanationEn: string;
  difficulty: string;
  examTrackTag: string | null;
  sourceReference: string | null;
  isFreeSample: boolean;
  isPreviousYear: boolean;
  isDemo: boolean;
  options: { id: number; optionLabel: string; optionTextEn: string; isCorrect: boolean }[];
}

export function AdminStudyMaterialsPanel({
  adminToken,
  mode,
  onChanged,
}: {
  adminToken: string;
  mode: 'notes' | 'video';
  onChanged: () => void;
}) {
  const [items, setItems] = useState<MaterialRow[]>([]);
  const [courses, setCourses] = useState<CourseTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [courseId, setCourseId] = useState<number>(0);
  const [materialType, setMaterialType] = useState(mode === 'video' ? 'video' : 'pdf');
  const [titleEn, setTitleEn] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [uploadedFileId, setUploadedFileId] = useState<number | null>(null);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [sourceReference, setSourceReference] = useState('');
  const [isDownloadable, setIsDownloadable] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [matRes, treeRes] = await Promise.all([
        fetch(`/api/admin/materials?kind=${mode}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
        fetch('/api/admin/courses/tree', {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
      ]);
      const matData = await matRes.json();
      const treeData = await treeRes.json();
      setItems(matData.materials ?? []);
      setCourses(treeData.courses ?? []);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken, mode]);

  useEffect(() => {
    setMaterialType(mode === 'video' ? 'video' : 'pdf');
    loadData();
  }, [mode, loadData]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('File size must be under 12 MB.');
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setUploadedFileId(data.file.id);
      setResourceUrl(data.url);
      if (!titleEn) setTitleEn(file.name.replace(/\.[^.]+$/, ''));
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          courseId: courseId || null,
          materialType: mode === 'video' ? 'video' : materialType,
          titleEn,
          titleNe,
          contentMarkdown,
          resourceUrl: resourceUrl || null,
          uploadedFileId,
          durationSeconds: durationMinutes ? Number(durationMinutes) * 60 : null,
          sourceReference,
          isDownloadable,
          isPremium,
          isDemo: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save material.');
      setTitleEn('');
      setTitleNe('');
      setContentMarkdown('');
      setResourceUrl('');
      setUploadedFileId(null);
      setDurationMinutes('');
      setSourceReference('');
      await loadData();
      onChanged();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/materials/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadData();
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
          {mode === 'video' ? 'Video Management' : 'Study Notes & PDF Uploads'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {mode === 'video'
            ? 'Upload educational MP4/WEBM videos or link verified video lectures.'
            : 'Upload handwritten note scans, PDF study guides, or written revision notes.'}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Course Track
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(Number(e.target.value))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value={0}>General / All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titleEn}
                </option>
              ))}
            </select>
          </div>

          {mode === 'notes' ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Material Format
              </label>
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="pdf">PDF Document</option>
                <option value="note">Handwritten Note / Study Note</option>
                <option value="revision_sheet">Revision Sheet</option>
                <option value="mnemonic">Mnemonic</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="e.g. 25"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Source Reference
            </label>
            <input
              type="text"
              value={sourceReference}
              onChange={(e) => setSourceReference(e.target.value)}
              placeholder="e.g. CTEVT / WHO / Textbook"
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Title (English) *
            </label>
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={
                mode === 'video' ? 'Cardiovascular Physiology Lecture 1' : 'Pharmacology Antibiotics Notes'
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Title (Nepali)
            </label>
            <input
              type="text"
              value={titleNe}
              onChange={(e) => setTitleNe(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {mode === 'video'
                ? 'Upload Video (MP4/WEBM <= 12MB) or Paste URL'
                : 'Upload PDF / Handwritten Note Image (<= 12MB)'}
            </label>
            <label className="cursor-pointer min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Upload className="w-4 h-4 text-[#1D4ED8]" />
              <span>{uploading ? 'Uploading...' : 'Choose File'}</span>
              <input
                type="file"
                accept={
                  mode === 'video'
                    ? 'video/mp4,video/webm'
                    : 'application/pdf,image/png,image/jpeg,image/webp'
                }
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Resource URL (auto-filled on upload or paste https:// link)
            </label>
            <input
              type="text"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="/api/files/... or https://..."
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>
        </div>

        {mode === 'notes' && (
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Written Note Content / Summary
            </label>
            <textarea
              rows={3}
              value={contentMarkdown}
              onChange={(e) => setContentMarkdown(e.target.value)}
              placeholder="Write high-yield exam bullet points or description..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDownloadable}
                onChange={(e) => setIsDownloadable(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Allow Offline Download</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Premium Only</span>
            </label>
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="min-h-[42px] px-5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{mode === 'video' ? 'Publish Video' : 'Publish Study Material'}</span>
          </button>
        </div>
      </form>

      {/* Published Materials Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading materials...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No {mode === 'video' ? 'videos' : 'study notes or PDFs'} uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  {item.materialType === 'video' ? (
                    <Video className="w-4 h-4 mt-1 text-[#1D4ED8] shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 mt-1 text-[#1D4ED8] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.materialType.toUpperCase()} · {item.courseTitle || 'General'} ·{' '}
                      {item.isPremium ? 'Premium' : 'Free'}
                    </div>
                    <div className="font-semibold text-sm text-[#0B1F3A] dark:text-white truncate">
                      {item.titleEn}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.resourceUrl && (
                    <a
                      href={item.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="min-h-[34px] px-3 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminMcqsPanel({
  adminToken,
  onChanged,
}: {
  adminToken: string;
  onChanged: () => void;
}) {
  const [mcqsList, setMcqsList] = useState<McqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [questionEn, setQuestionEn] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctLabel, setCorrectLabel] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [explanationEn, setExplanationEn] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [examTrackTag, setExamTrackTag] = useState('Health Loksewa / HA');
  const [sourceReference, setSourceReference] = useState('');
  const [isFreeSample, setIsFreeSample] = useState(false);

  const loadMcqs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/mcqs', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setMcqsList(data.mcqs ?? []);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadMcqs();
  }, [loadMcqs]);

  const handleCreateMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/mcqs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          questionEn,
          explanationEn,
          difficulty,
          examTrackTag,
          sourceReference,
          isFreeSample,
          isDemo: false,
          correctLabel,
          options: [
            { textEn: optA },
            { textEn: optB },
            { textEn: optC },
            { textEn: optD },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save MCQ.');
      setQuestionEn('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanationEn('');
      await loadMcqs();
      onChanged();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteMcq = async (id: number) => {
    await fetch(`/api/admin/mcqs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadMcqs();
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
          MCQ Management
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Add four-option MCQs with verified correct answers, detailed explanations, and track tags.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleCreateMcq}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Question Stem *
          </label>
          <textarea
            required
            rows={2}
            value={questionEn}
            onChange={(e) => setQuestionEn(e.target.value)}
            placeholder="Enter the clinical or exam MCQ..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={optA}
            onChange={(e) => setOptA(e.target.value)}
            placeholder="Option A *"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            required
            value={optB}
            onChange={(e) => setOptB(e.target.value)}
            placeholder="Option B *"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            required
            value={optC}
            onChange={(e) => setOptC(e.target.value)}
            placeholder="Option C *"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            required
            value={optD}
            onChange={(e) => setOptD(e.target.value)}
            placeholder="Option D *"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Correct Option *
            </label>
            <select
              value={correctLabel}
              onChange={(e) => setCorrectLabel(e.target.value as 'A' | 'B' | 'C' | 'D')}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Exam Track Tag
            </label>
            <input
              type="text"
              value={examTrackTag}
              onChange={(e) => setExamTrackTag(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Detailed Explanation *
          </label>
          <textarea
            required
            rows={2}
            value={explanationEn}
            onChange={(e) => setExplanationEn(e.target.value)}
            placeholder="Explain why the correct answer is right and others are excluded..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <input
              type="text"
              value={sourceReference}
              onChange={(e) => setSourceReference(e.target.value)}
              placeholder="Reference (e.g. WHO / CTEVT)"
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFreeSample}
                onChange={(e) => setIsFreeSample(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Show in Free Public Sample</span>
            </label>
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add MCQ</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading MCQs...</div>
        ) : mcqsList.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
            No MCQs found.
          </div>
        ) : (
          mcqsList.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {q.examTrackTag || 'General'} · {q.difficulty}
                    {q.isDemo ? ' · DEMO' : ''}
                  </div>
                  <div className="font-semibold text-sm text-[#0B1F3A] dark:text-white mt-0.5">
                    {q.questionEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMcq(q.id)}
                  className="min-h-[34px] px-3 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] text-xs font-semibold shrink-0"
                >
                  Delete
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {q.options.map((opt) => (
                  <div
                    key={opt.id}
                    className={`px-2.5 py-1.5 rounded-lg border ${
                      opt.isCorrect
                        ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 font-semibold'
                        : 'border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.optionLabel}. {opt.optionTextEn}
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Explanation: {q.explanationEn}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
