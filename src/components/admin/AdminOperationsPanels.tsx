import React, { useCallback, useEffect, useState } from 'react';
import { Check, Megaphone, Plus, Trash2, XCircle } from 'lucide-react';

interface StudentRow {
  id: number;
  email: string;
  role: string;
  isActive: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  profile: {
    fullName: string;
    programTrack: string;
    college: string;
    targetExam: string;
  } | null;
  enrolments: { id: number; courseTitle: string; courseCode: string }[];
  attemptsCount: number;
}

export function AdminStudentsPanel({ adminToken }: { adminToken: string }) {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/students', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setStudents(data.students ?? []);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleRoleChange = async (userId: number, role: string) => {
    await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ role }),
    });
    await loadStudents();
  };

  const handleToggleActive = async (userId: number, isActive: boolean) => {
    await fetch(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive }),
    });
    await loadStudents();
  };

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.email.toLowerCase().includes(q) ||
      (s.profile?.fullName || '').toLowerCase().includes(q) ||
      (s.profile?.programTrack || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
            Student Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real registered accounts, onboarding profiles, course enrolments, and role permissions.
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student name or email..."
          className="min-h-[40px] w-full sm:w-64 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
        />
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading students...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No registered students found yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Student</th>
                <th className="py-3 px-4 font-semibold">Program & Target Exam</th>
                <th className="py-3 px-4 font-semibold">Enrolments</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#0B1F3A] dark:text-white">
                      {s.profile?.fullName || 'Onboarding Pending'}
                    </div>
                    <div className="text-slate-500">{s.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div>{s.profile?.programTrack || '—'}</div>
                    <div className="text-slate-500">{s.profile?.targetExam || '—'}</div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums">
                    {s.enrolments.length === 0 ? (
                      <span className="text-slate-400">0 courses</span>
                    ) : (
                      <span>
                        {s.enrolments.length} ({s.enrolments.map((e) => e.courseCode).join(', ')})
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={s.role}
                      onChange={(e) => handleRoleChange(s.id, e.target.value)}
                      aria-label={`Role for ${s.email}`}
                      className="min-h-[32px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="TEACHER">TEACHER</option>
                      <option value="CONTENT_MANAGER">CONTENT_MANAGER</option>
                      <option value="MODERATOR">MODERATOR</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(s.id, !s.isActive)}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold ${
                        s.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-red-50 text-[#DC2626] dark:bg-red-950/40'
                      }`}
                    >
                      {s.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminPremiumPanel({
  adminToken,
  onChanged,
}: {
  adminToken: string;
  onChanged: () => void;
}) {
  const [plans, setPlans] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [planCode, setPlanCode] = useState('');
  const [planName, setPlanName] = useState('');
  const [planType, setPlanType] = useState<'monthly' | 'yearly' | 'course_specific'>('monthly');
  const [priceNpr, setPriceNpr] = useState('499');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [promoCode, setPromoCode] = useState('');

  const [grantUserId, setGrantUserId] = useState<number>(0);
  const [grantPlanType, setGrantPlanType] = useState<'monthly' | 'yearly' | 'course_specific'>(
    'monthly'
  );
  const [grantDays, setGrantDays] = useState('30');

  const loadPremium = useCallback(async () => {
    setLoading(true);
    try {
      const [premRes, stuRes] = await Promise.all([
        fetch('/api/admin/premium', {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
        fetch('/api/admin/students', {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
      ]);
      const premData = await premRes.json();
      const stuData = await stuRes.json();
      setPlans(premData.plans ?? []);
      setSubscriptions(premData.subscriptions ?? []);
      setPayments(premData.payments ?? []);
      setUsersList(stuData.students ?? []);
      if (stuData.students?.length && grantUserId === 0) {
        setGrantUserId(stuData.students[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken, grantUserId]);

  useEffect(() => {
    loadPremium();
  }, [loadPremium]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch('/api/admin/plans', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: planCode,
        nameEn: planName,
        planType,
        priceNpr: Number(priceNpr),
        discountPercent: Number(discountPercent),
        promoCode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not create plan.');
      return;
    }
    setPlanCode('');
    setPlanName('');
    setPromoCode('');
    await loadPremium();
  };

  const handleDeletePlan = async (id: number) => {
    await fetch(`/api/admin/plans/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadPremium();
  };

  const handleGrantSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch('/api/admin/subscriptions/grant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        userId: grantUserId,
        planType: grantPlanType,
        durationDays: Number(grantDays),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not grant subscription.');
      return;
    }
    await loadPremium();
    onChanged();
  };

  const handleVerifyPayment = async (id: number, status: 'verified' | 'failed') => {
    await fetch(`/api/admin/payments/${id}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    await loadPremium();
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
          Premium, Plans & Payment Verification
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configure NPR subscription pricing, promo codes, manual grants, and verify payments.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Create Plan + Grant Subscription */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleCreatePlan}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            Create Pricing Plan
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value)}
              placeholder="Code (e.g. PRO-MONTHLY)"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <input
              type="text"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Plan Name"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select
              value={planType}
              onChange={(e) => setPlanType(e.target.value as any)}
              className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="course_specific">Course Specific</option>
            </select>
            <input
              type="number"
              required
              min={0}
              value={priceNpr}
              onChange={(e) => setPriceNpr(e.target.value)}
              placeholder="NPR"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              placeholder="Discount %"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Optional Promo Code"
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              Save Plan
            </button>
          </div>
        </form>

        <form
          onSubmit={handleGrantSub}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            Grant Student Subscription
          </h3>
          <select
            value={grantUserId}
            onChange={(e) => setGrantUserId(Number(e.target.value))}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            {usersList.length === 0 ? (
              <option value={0}>No users registered yet</option>
            ) : (
              usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.profile?.fullName || u.email} ({u.email})
                </option>
              ))
            )}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={grantPlanType}
              onChange={(e) => setGrantPlanType(e.target.value as any)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="course_specific">Course Specific</option>
            </select>
            <input
              type="number"
              min={1}
              value={grantDays}
              onChange={(e) => setGrantDays(e.target.value)}
              placeholder="Days"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={usersList.length === 0}
            className="min-h-[40px] px-4 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold disabled:opacity-50"
          >
            Activate Subscription
          </button>
        </form>
      </div>

      {/* Active Plans */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
          Configured Plans ({plans.length})
        </h3>
        {loading ? (
          <p className="text-xs text-slate-500">Loading...</p>
        ) : plans.length === 0 ? (
          <p className="text-xs text-slate-500">No subscription plans configured yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {plans.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-semibold">{p.code}</span> · {p.nameEn} ·{' '}
                  <span className="font-mono tabular-nums font-semibold">NPR {p.priceNpr}</span>
                  {p.discountPercent > 0 ? ` (${p.discountPercent}% off)` : ''}
                  {p.promoCode ? ` · Promo: ${p.promoCode}` : ''}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(p.id)}
                  className="text-[#DC2626] font-semibold"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payments & Subscriptions Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            Payments ({payments.length})
          </h3>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No payment transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {payments.map((pay) => (
                <div key={pay.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      {pay.userEmail} · NPR {pay.amountNpr}
                    </div>
                    <div className="text-slate-500">
                      {pay.provider} · Ref: {pay.transactionRef} · Status: {pay.status}
                    </div>
                  </div>
                  {pay.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleVerifyPayment(pay.id, 'verified')}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerifyPayment(pay.id, 'failed')}
                        className="px-2.5 py-1 rounded bg-[#DC2626] text-white font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0B1F3A] dark:text-white">
            Subscriptions ({subscriptions.length})
          </h3>
          {subscriptions.length === 0 ? (
            <p className="text-xs text-slate-500">No active subscriptions yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {subscriptions.map((sub) => (
                <div key={sub.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{sub.userEmail}</div>
                    <div className="text-slate-500">
                      {sub.planType} · {sub.status} · Expires{' '}
                      {sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString() : 'Never'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminAnnouncementsPanel({ adminToken }: { adminToken: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [titleEn, setTitleEn] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyNe, setBodyNe] = useState('');
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/announcements', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setItems(data.announcements ?? []);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ titleEn, titleNe, bodyEn, bodyNe, isPublished: true, isDemo: false }),
    });
    if (res.ok) {
      setTitleEn('');
      setTitleNe('');
      setBodyEn('');
      setBodyNe('');
      await loadItems();
    }
  };

  const handleToggle = async (id: number, nextState: boolean) => {
    await fetch(`/api/admin/announcements/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isPublished: nextState }),
    });
    await loadItems();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/announcements/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadItems();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
          Announcements
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Publish bilingual updates and examination schedules directly to student dashboards.
        </p>
      </div>

      <form
        onSubmit={handlePublish}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="Title (English) *"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            value={titleNe}
            onChange={(e) => setTitleNe(e.target.value)}
            placeholder="Title (Nepali)"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            required
            rows={2}
            value={bodyEn}
            onChange={(e) => setBodyEn(e.target.value)}
            placeholder="Announcement message (English) *"
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <textarea
            rows={2}
            value={bodyNe}
            onChange={(e) => setBodyNe(e.target.value)}
            placeholder="Announcement message (Nepali)"
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[40px] px-5 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Megaphone className="w-4 h-4" />
            <span>Publish Announcement</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-500">Loading announcements...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500">No announcements published yet.</p>
        ) : (
          items.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4"
            >
              <div>
                <div className="text-xs text-slate-500">
                  {new Date(a.createdAt).toLocaleDateString()} ·{' '}
                  {a.isPublished ? 'Published' : 'Hidden'}
                  {a.isDemo ? ' · DEMO' : ''}
                </div>
                <div className="font-semibold text-sm text-[#0B1F3A] dark:text-white mt-0.5">
                  {a.titleEn}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{a.bodyEn}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggle(a.id, !a.isPublished)}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  {a.isPublished ? 'Hide' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="min-h-[34px] px-3 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminAiReviewPanel({
  adminToken,
  onChanged,
}: {
  adminToken: string;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editedText, setEditedText] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ai-content', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setItems(data.items ?? []);
      setGeminiConfigured(Boolean(data.geminiConfigured));
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleReview = async (
    id: number,
    reviewStatus: 'approved' | 'edited' | 'rejected',
    overrideText?: string
  ) => {
    await fetch(`/api/admin/ai-content/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reviewStatus,
        editedResponse: overrideText ?? null,
        reviewNotes: reviewNotes || null,
      }),
    });
    setEditingId(null);
    setEditedText('');
    setReviewNotes('');
    await loadQueue();
    onChanged();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A] dark:text-white">
            AI Content Review
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Approve, edit, or reject AI-generated medical explanations before archiving or featuring them.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Gemini API Status: {geminiConfigured ? 'Configured' : 'Awaiting GEMINI_API_KEY (Stage 4)'}
        </div>
      </div>

      {loading ? (
        <div className="p-6 text-sm text-slate-500">Loading AI review queue...</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          No AI-generated conversations pending review yet. Entries will appear here as MedDose AI is used in Stage 4.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {item.mode} · {item.language.toUpperCase()} · {item.userEmail || 'Student'}
                </span>
                <span className="font-semibold uppercase">{item.reviewStatus}</span>
              </div>
              <div className="font-semibold text-sm text-[#0B1F3A] dark:text-white">
                Prompt: {item.prompt}
              </div>

              {editingId === item.id ? (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <input
                    type="text"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Reviewer notes (optional)"
                    className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleReview(item.id, 'edited', editedText)}
                      className="min-h-[36px] px-4 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold"
                    >
                      Save Edited & Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[36px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                  {item.editedResponse || item.response}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleReview(item.id, 'approved')}
                  className="min-h-[36px] px-3.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setEditedText(item.editedResponse || item.response);
                  }}
                  className="min-h-[36px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleReview(item.id, 'rejected')}
                  className="min-h-[36px] px-3.5 rounded-lg border border-red-200 dark:border-red-900 text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
