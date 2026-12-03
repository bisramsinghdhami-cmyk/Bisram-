import React, { useEffect, useRef, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Lock, Mail, Phone, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';
import { COPY } from '../i18n/translations.ts';
import { auth, RecaptchaVerifier, signInWithPhoneNumber } from '../lib/firebase.ts';

type AuthChannel = 'email' | 'phone';
type EmailMode = 'signin' | 'register' | 'forgot';

function formatFirebaseError(err: any): string {
  const code = err?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in provider is not yet enabled in Firebase Console. Use Google Sign-In now, or ask the administrator to enable Email/Password or Phone authentication in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing authentication.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/invalid-phone-number') {
    return 'Enter a valid phone number in international format (e.g. +97798XXXXXXXX).';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export function AuthModal() {
  const {
    lang,
    authModalOpen,
    setAuthModalOpen,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetEmailPassword,
  } = useApp();

  const t = COPY[lang];
  const [channel, setChannel] = useState<AuthChannel>('email');
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+977');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!authModalOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      setConfirmationResult(null);
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore cleanup failure
        }
        recaptchaRef.current = null;
      }
    }
  }, [authModalOpen]);

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (emailMode === 'signin') {
        await signInWithEmail(email.trim(), password);
      } else if (emailMode === 'register') {
        await registerWithEmail(email.trim(), password);
      } else {
        await resetEmailPassword(email.trim());
        setSuccessMsg('Password recovery email sent. Please check your inbox.');
      }
    } catch (err: any) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'meddose-recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await signInWithPhoneNumber(auth, phone.trim(), recaptchaRef.current);
      setConfirmationResult(result);
      setSuccessMsg('Verification code sent via SMS.');
    } catch (err: any) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await confirmationResult.confirm(otp.trim());
      setAuthModalOpen(false);
    } catch (err: any) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white"
              >
                {t.auth.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {t.auth.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close sign in window"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="mt-5 w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] text-white dark:bg-[#1D4ED8] hover:bg-[#1D4ED8] dark:hover:bg-blue-600 font-semibold text-sm flex items-center justify-center gap-3 transition-colors duration-150 disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{t.auth.googleButton}</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">or</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          {/* Channel Segmented Selector */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setErrorMsg(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                channel === 'email'
                  ? 'bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.auth.emailTab}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('phone');
                setErrorMsg(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                channel === 'phone'
                  ? 'bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{t.auth.phoneTab}</span>
            </button>
          </div>

          {channel === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3.5">
              <div className="flex items-center gap-4 text-xs border-b border-slate-200 dark:border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => setEmailMode('signin')}
                  className={`font-semibold pb-1 ${
                    emailMode === 'signin'
                      ? 'text-[#1D4ED8] dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t.auth.signInMode}
                </button>
                <button
                  type="button"
                  onClick={() => setEmailMode('register')}
                  className={`font-semibold pb-1 ${
                    emailMode === 'register'
                      ? 'text-[#1D4ED8] dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t.auth.registerMode}
                </button>
                <button
                  type="button"
                  onClick={() => setEmailMode('forgot')}
                  className={`font-semibold pb-1 ml-auto ${
                    emailMode === 'forgot'
                      ? 'text-[#DC2626] dark:text-red-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t.auth.forgotMode}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.auth.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              {emailMode !== 'forgot' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.auth.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#0B1F3A] dark:border-blue-500 text-[#0B1F3A] dark:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {emailMode === 'signin'
                  ? t.auth.signInMode
                  : emailMode === 'register'
                  ? t.auth.registerMode
                  : t.auth.resetButton}
              </button>
            </form>
          ) : (
            <div className="mt-4 space-y-3.5">
              {!confirmationResult ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+9779800000000"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#0B1F3A] dark:border-blue-500 text-[#0B1F3A] dark:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-sm transition-colors disabled:opacity-60"
                  >
                    {t.auth.sendOtp}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.auth.otpLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm"
                  >
                    {t.auth.verifyOtp}
                  </button>
                </form>
              )}
              <div id="meddose-recaptcha-container" />
            </div>
          )}

          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>{t.auth.guestHint}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
