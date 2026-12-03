import React, { useEffect, useState } from 'react';
import { AlertCircle, Camera, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import {
  ACADEMIC_YEARS,
  COMMON_MEDICAL_SUBJECTS,
  COPY,
  PROGRAM_TRACKS,
  TARGET_EXAMS,
} from '../i18n/translations.ts';
import { Language } from '../types/meddose.ts';

export function OnboardingModal() {
  const {
    lang,
    firebaseUser,
    me,
    onboardingOpen,
    setOnboardingOpen,
    saveOnboarding,
  } = useApp();

  const isEditing = Boolean(me?.user.onboardingCompleted);
  const t = COPY[lang];

  const [fullName, setFullName] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [contactEmailOrPhone, setContactEmailOrPhone] = useState('');
  const [programTrack, setProgramTrack] = useState(PROGRAM_TRACKS[0]);
  const [college, setCollege] = useState('');
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0]);
  const [semesterOrYear, setSemesterOrYear] = useState('1st Year / Semester I');
  const [targetExam, setTargetExam] = useState(TARGET_EXAMS[0]);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(lang);
  const [dailyStudyGoalMinutes, setDailyStudyGoalMinutes] = useState(60);
  const [weakSubjects, setWeakSubjects] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!onboardingOpen) return;
    const p = me?.profile;
    setFullName(p?.fullName || firebaseUser?.displayName || '');
    setPhotoUrl(p?.photoUrl || firebaseUser?.photoURL || null);
    setContactEmailOrPhone(
      p?.contactEmailOrPhone || firebaseUser?.email || firebaseUser?.phoneNumber || ''
    );
    setProgramTrack(p?.programTrack || PROGRAM_TRACKS[0]);
    setCollege(p?.college || '');
    setAcademicYear(p?.academicYear || ACADEMIC_YEARS[0]);
    setSemesterOrYear(p?.semesterOrYear || '1st Year / Semester I');
    setTargetExam(p?.targetExam || TARGET_EXAMS[0]);
    setPreferredLanguage(p?.preferredLanguage || lang);
    setDailyStudyGoalMinutes(p?.dailyStudyGoalMinutes || 60);
    setWeakSubjects(p?.weakSubjects || []);
    setConsentAccepted(Boolean(me?.user.consentAccepted));
    setErrorMsg(null);
  }, [onboardingOpen, me, firebaseUser, lang]);

  if (!onboardingOpen || !firebaseUser) return null;

  const toggleWeakSubject = (subject: string) => {
    setWeakSubjects((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject]
    );
  };

  const handleAddCustomSubject = () => {
    const trimmed = customSubject.trim();
    if (!trimmed) return;
    if (!weakSubjects.includes(trimmed)) {
      setWeakSubjects((prev) => [...prev, trimmed]);
    }
    setCustomSubject('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setErrorMsg('Please select an image smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing && !consentAccepted) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveOnboarding({
        fullName,
        photoUrl,
        contactEmailOrPhone,
        programTrack,
        college,
        academicYear,
        semesterOrYear,
        targetExam,
        preferredLanguage,
        dailyStudyGoalMinutes,
        weakSubjects,
        consentAccepted: isEditing ? true : consentAccepted,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
    >
      <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="onboarding-modal-title"
                className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white"
              >
                {isEditing ? t.onboarding.editTitle : t.onboarding.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {t.onboarding.subtitle}
              </p>
            </div>
            {isEditing && (
              <button
                type="button"
                onClick={() => setOnboardingOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close profile editor"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Profile Photo + Full Name */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-4 shrink-0">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={fullName || 'Student profile'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="cursor-pointer min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.onboarding.uploadPhoto}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.fullName} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your real full name"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Contact & Program */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.contactLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={contactEmailOrPhone}
                  onChange={(e) => setContactEmailOrPhone(e.target.value)}
                  placeholder="Email or +977 phone number"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.programLabel} *
                </label>
                <select
                  value={programTrack}
                  onChange={(e) => setProgramTrack(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                >
                  {PROGRAM_TRACKS.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* College & Academic Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.collegeLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. IOM Maharajgunj / CTEVT Institute"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.academicYearLabel} *
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Semester & Target Exam */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.semesterLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={semesterOrYear}
                  onChange={(e) => setSemesterOrYear(e.target.value)}
                  placeholder="e.g. Semester II / 2nd Year"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.targetExamLabel} *
                </label>
                <select
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                >
                  {TARGET_EXAMS.map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Preferred Language & Daily Study Goal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.languageLabel}
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      preferredLanguage === 'en'
                        ? 'bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ne')}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      preferredLanguage === 'ne'
                        ? 'bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    नेपाली
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.onboarding.studyGoalLabel}
                </label>
                <div className="flex items-center gap-2">
                  {[30, 60, 90, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDailyStudyGoalMinutes(mins)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold tabular-nums border transition-colors ${
                        dailyStudyGoalMinutes === mins
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                  <input
                    type="number"
                    min={10}
                    max={720}
                    value={dailyStudyGoalMinutes}
                    onChange={(e) => setDailyStudyGoalMinutes(Number(e.target.value) || 60)}
                    aria-label="Custom daily goal minutes"
                    className="w-20 min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* Weak Subjects */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                {t.onboarding.weakSubjectsLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                {COMMON_MEDICAL_SUBJECTS.map((subj) => {
                  const selected = weakSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleWeakSubject(subj)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white dark:bg-[#1D4ED8] dark:border-[#1D4ED8]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Add another subject..."
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSubject}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Consent */}
            {!isEditing && (
              <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#1D4ED8]"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.onboarding.consentText}
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={() => setOnboardingOpen(false)}
                  className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  {t.actions.cancel}
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving...' : t.actions.saveProfile}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
