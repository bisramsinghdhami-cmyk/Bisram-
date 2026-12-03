import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  createUserWithEmailAndPassword,
  googleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from '../lib/firebase.ts';
import {
  AnnouncementItem,
  CourseTrack,
  EnrolmentRecord,
  Language,
  MeResponse,
  OnboardingFormInput,
  PrimaryTab,
  SampleMcq,
  SecondaryView,
  ThemeMode,
} from '../types/meddose.ts';

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Language;
  setLang: (lang: Language) => void;
  activeTab: PrimaryTab;
  setActiveTab: (tab: PrimaryTab) => void;
  secondaryView: SecondaryView;
  setSecondaryView: (view: SecondaryView) => void;

  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  me: MeResponse | null;
  enrolments: EnrolmentRecord[];
  catalogCourses: CourseTrack[];
  sampleMcqs: SampleMcq[];
  announcements: AnnouncementItem[];
  catalogLoading: boolean;
  catalogError: string | null;

  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;

  getAuthToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  resetEmailPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccountData: () => Promise<void>;
  saveOnboarding: (input: OnboardingFormInput) => Promise<void>;
  enrolInCourse: (courseId: number) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('meddose_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('meddose_lang');
    return saved === 'ne' ? 'ne' : 'en';
  });

  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [secondaryView, setSecondaryView] = useState<SecondaryView>('none');

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [enrolments, setEnrolments] = useState<EnrolmentRecord[]>([]);

  const [catalogCourses, setCatalogCourses] = useState<CourseTrack[]>([]);
  const [sampleMcqs, setSampleMcqs] = useState<SampleMcq[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('meddose_theme', theme);
  }, [theme]);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    localStorage.setItem('meddose_lang', nextLang);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const fetchCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const res = await fetch('/api/public/catalog');
      if (!res.ok) {
        throw new Error('Could not load public courses.');
      }
      const data = await res.json();
      setCatalogCourses(data.courses ?? []);
      setSampleMcqs(data.sampleMcqs ?? []);
      setAnnouncements(data.announcements ?? []);
    } catch (err: any) {
      setCatalogError(err.message || 'Unable to reach course catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const getAuthToken = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return null;
    return await current.getIdToken();
  }, []);

  const syncWithBackend = useCallback(async (user: FirebaseUser) => {
    const token = await user.getIdToken();
    const syncRes = await fetch('/api/auth/sync', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!syncRes.ok) {
      throw new Error('Failed to synchronize student account.');
    }

    const meData: MeResponse = await syncRes.json();
    setMe(meData);

    if (meData.profile?.preferredLanguage) {
      setLang(meData.profile.preferredLanguage);
    }

    const enrolRes = await fetch('/api/me/enrolments', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (enrolRes.ok) {
      const enrolData = await enrolRes.json();
      setEnrolments(enrolData.enrolments ?? []);
    }

    if (!meData.user.onboardingCompleted) {
      setOnboardingOpen(true);
    }
  }, [setLang]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await syncWithBackend(user);
        } catch (err) {
          console.error('Auth sync error:', err);
        }
      } else {
        setMe(null);
        setEnrolments([]);
        setOnboardingOpen(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [syncWithBackend]);

  const refreshAccountData = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncWithBackend(auth.currentUser);
  }, [syncWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleAuthProvider);
    setAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
  }, []);

  const registerWithEmail = useCallback(async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
  }, []);

  const resetEmailPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setMe(null);
    setEnrolments([]);
    setSecondaryView('none');
    setActiveTab('home');
  }, []);

  const saveOnboarding = useCallback(
    async (input: OnboardingFormInput) => {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Please sign in first.');
      }
      const res = await fetch('/api/me/onboarding', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save profile.');
      }
      setMe(data);
      setLang(input.preferredLanguage);
      setOnboardingOpen(false);
    },
    [getAuthToken, setLang]
  );

  const enrolInCourse = useCallback(
    async (courseId: number) => {
      const token = await getAuthToken();
      if (!token) {
        setAuthModalOpen(true);
        return false;
      }
      const res = await fetch(`/api/courses/${courseId}/enrol`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to enrol.');
      }
      await refreshAccountData();
      return true;
    },
    [getAuthToken, refreshAccountData]
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        lang,
        setLang,
        activeTab,
        setActiveTab,
        secondaryView,
        setSecondaryView,
        firebaseUser,
        authLoading,
        me,
        enrolments,
        catalogCourses,
        sampleMcqs,
        announcements,
        catalogLoading,
        catalogError,
        authModalOpen,
        setAuthModalOpen,
        onboardingOpen,
        setOnboardingOpen,
        getAuthToken,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetEmailPassword,
        logout,
        refreshAccountData,
        saveOnboarding,
        enrolInCourse,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
