import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext.tsx';

export function LegalView() {
  const { setSecondaryView } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Privacy Policy & Terms of Service
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setSecondaryView('none')}
          className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          Back
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            1. Educational Purpose Disclaimer
          </h2>
          <p>
            MedDoseOfficial is an educational platform designed to assist medical, nursing, pharmacy, allied health, and entrance preparation students. Content provided on MedDoseOfficial—including study notes, MCQs, and AI explanations—is strictly for educational preparation and does not constitute clinical diagnosis, medical prescription, or professional healthcare advice.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            2. Student Data & Privacy Protection
          </h2>
          <p>
            We store only the account, academic onboarding, course enrolment, and genuine learning activity data you provide. Authentication tokens are verified server-side and never stored in browser local storage. You may update your student profile at any time from your Profile settings.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            3. Certificates & Institutional Recognition
          </h2>
          <p>
            MedDoseOfficial completion and achievement certificates are educational records of platform progress and are not professional medical licenses, council registrations, or government qualifications.
          </p>
        </section>
      </div>
    </div>
  );
}
