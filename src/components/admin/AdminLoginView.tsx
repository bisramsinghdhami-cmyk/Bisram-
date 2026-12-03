import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { googleAuthProvider, auth, signInWithPopup } from '../../lib/firebase.ts';

export interface AdminSession {
  token: string;
  email: string;
  role: string;
  authMethod: 'passcode' | 'firebase';
}

interface AdminLoginViewProps {
  onAuthenticated: (session: AdminSession) => void;
  onExitToSite: () => void;
}

export function AdminLoginView({ onAuthenticated, onExitToSite }: AdminLoginViewProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const res = await fetch('/api/admin/auth/status');
        const data = await res.json();
        if (active && res.ok) {
          setEnvConfigured(Boolean(data.envPasscodeConfigured));
          setClaimed(Boolean(data.claimed));
        }
      } catch {
        if (active) setErrorMsg('Unable to reach admin authentication service.');
      } finally {
        if (active) setStatusLoading(false);
      }
    }
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const isFirstRunSetup = !statusLoading && !envConfigured && !claimed;

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setErrorMsg('Admin password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initialize admin password.');
      }
      onAuthenticated({
        token: data.token,
        email: data.admin.email,
        role: data.admin.role,
        authMethod: 'passcode',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid admin credentials.');
      }
      onAuthenticated({
        token: data.token,
        email: data.admin.email,
        role: data.admin.role,
        authMethod: 'passcode',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStaffGoogleLogin = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const meRes = await fetch('/api/admin/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const meData = await meRes.json();
      if (!meRes.ok) {
        throw new Error(
          meData.error || 'This account does not have administrator permissions.'
        );
      }
      onAuthenticated({
        token,
        email: meData.admin.email,
        role: meData.admin.role,
        authMethod: 'firebase',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Staff verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onExitToSite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to MedDoseOfficial</span>
        </button>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
              <ShieldCheck className="w-4 h-4" />
              <span>MedDoseOfficial Administration</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A] dark:text-white">
              {isFirstRunSetup ? 'Claim Owner Admin Access' : 'Protected Admin Sign In'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {isFirstRunSetup
                ? 'Set your initial owner password to lock and manage the MedDoseOfficial Admin Dashboard.'
                : 'Restricted to authorized MedDoseOfficial administrators. Student accounts are blocked.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusLoading ? (
            <div className="h-32 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : isFirstRunSetup ? (
            <form onSubmit={handleClaimSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Owner Email (for audit logs)
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@meddoseofficial.com"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Create Admin Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirm Admin Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'Claiming...' : 'Set Password & Enter Dashboard'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Admin Password / Passcode
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Verifying...' : 'Sign In to Admin Dashboard'}</span>
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Authorized Staff / Teacher Google Account
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleStaffGoogleLogin}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Verify Staff Google Sign-In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
