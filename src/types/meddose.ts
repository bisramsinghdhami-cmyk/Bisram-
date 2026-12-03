export type Language = 'en' | 'ne';
export type ThemeMode = 'light' | 'dark';
export type PrimaryTab = 'home' | 'courses' | 'exams' | 'ai' | 'saved';
export type SecondaryView = 'none' | 'profile' | 'legal' | 'admin';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'CONTENT_MANAGER'
  | 'TEACHER'
  | 'MODERATOR'
  | 'STUDENT';

export interface UserAccount {
  id: number;
  uid: string;
  email: string;
  phone: string | null;
  role: UserRole;
  authProvider: string;
  onboardingCompleted: boolean;
  consentAccepted: boolean;
  createdAt: string;
}

export interface StudentProfile {
  id: number;
  userId: number;
  fullName: string;
  photoUrl: string | null;
  contactEmailOrPhone: string | null;
  programTrack: string;
  college: string;
  academicYear: string;
  semesterOrYear: string;
  targetExam: string;
  preferredLanguage: Language;
  dailyStudyGoalMinutes: number;
  weakSubjects: string[];
  referralCode: string | null;
}

export interface StudentStats {
  enrolmentsCount: number;
  startedTopicsCount: number;
  completedTopicsCount: number;
  bookmarksCount: number;
  examAttemptsCount: number;
  unreadNotificationsCount: number;
}

export interface MeResponse {
  user: UserAccount;
  profile: StudentProfile | null;
  stats: StudentStats;
}

export interface CourseTrack {
  id: number;
  slug: string;
  code: string;
  titleEn: string;
  titleNe: string;
  trackCategory: string;
  overviewEn: string;
  overviewNe: string;
  coverImageUrl: string | null;
  status: string;
  isDemo: boolean;
  isPremium: boolean;
  sortOrder: number;
}

export interface EnrolmentRecord {
  enrolmentId: number;
  status: string;
  enrolledAt: string;
  courseId: number;
  slug: string;
  code: string;
  titleEn: string;
  titleNe: string;
  trackCategory: string;
  overviewEn: string;
  overviewNe: string;
  coverImageUrl: string | null;
  isDemo: boolean;
}

export interface McqOptionItem {
  id: number;
  mcqId: number;
  optionLabel: string;
  optionTextEn: string;
  optionTextNe: string | null;
  isCorrect: boolean;
}

export interface SampleMcq {
  id: number;
  questionEn: string;
  questionNe: string | null;
  explanationEn: string;
  explanationNe: string | null;
  difficulty: string;
  examTrackTag: string | null;
  sourceReference: string | null;
  isDemo: boolean;
  options: McqOptionItem[];
}

export interface AnnouncementItem {
  id: number;
  titleEn: string;
  titleNe: string | null;
  bodyEn: string;
  bodyNe: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface OnboardingFormInput {
  fullName: string;
  photoUrl: string | null;
  contactEmailOrPhone: string;
  programTrack: string;
  college: string;
  academicYear: string;
  semesterOrYear: string;
  targetExam: string;
  preferredLanguage: Language;
  dailyStudyGoalMinutes: number;
  weakSubjects: string[];
  consentAccepted: boolean;
}
