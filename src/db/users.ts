import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { db } from './index.ts';
import {
  bookmarks,
  enrolments,
  examAttempts,
  learningProgress,
  notifications,
  studentProfiles,
  users,
} from './schema.ts';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'CONTENT_MANAGER'
  | 'TEACHER'
  | 'MODERATOR'
  | 'STUDENT';

export interface StudentOnboardingPayload {
  fullName: string;
  photoUrl?: string | null;
  contactEmailOrPhone?: string | null;
  programTrack: string;
  college: string;
  academicYear: string;
  semesterOrYear: string;
  targetExam: string;
  preferredLanguage: 'en' | 'ne';
  dailyStudyGoalMinutes: number;
  weakSubjects: string[];
  consentAccepted?: boolean;
}

function generateReferralCode(fullName: string, userId: number): string {
  const prefix = fullName
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'M');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}${userId}${suffix}`;
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  phone?: string | null;
  authProvider?: string;
}) {
  try {
    const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const isInitialAdmin =
      Boolean(initialAdminEmail) && params.email.trim().toLowerCase() === initialAdminEmail;

    const inserted = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        phone: params.phone ?? null,
        role: isInitialAdmin ? 'SUPER_ADMIN' : 'STUDENT',
        authProvider: params.authProvider ?? 'google',
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserWithProfileByUid(uid: string) {
  try {
    const foundUsers = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (foundUsers.length === 0) {
      return null;
    }
    const user = foundUsers[0];
    const profiles = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);

    const userEnrolments = await db
      .select()
      .from(enrolments)
      .where(eq(enrolments.userId, user.id));

    const userProgress = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.userId, user.id));

    const userBookmarks = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, user.id));

    const userAttempts = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.userId, user.id));

    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id));

    return {
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        phone: user.phone,
        role: user.role as UserRole,
        authProvider: user.authProvider,
        onboardingCompleted: user.onboardingCompleted,
        consentAccepted: user.consentAccepted,
        createdAt: user.createdAt,
      },
      profile: profiles[0] ?? null,
      stats: {
        enrolmentsCount: userEnrolments.length,
        startedTopicsCount: userProgress.length,
        completedTopicsCount: userProgress.filter((p) => p.status === 'completed').length,
        bookmarksCount: userBookmarks.length,
        examAttemptsCount: userAttempts.length,
        unreadNotificationsCount: userNotifications.filter((n) => !n.isRead).length,
      },
    };
  } catch (error) {
    console.error('Database query failed in getUserWithProfileByUid:', error);
    throw new Error('Failed to load student profile.', { cause: error });
  }
}

export async function saveStudentOnboarding(uid: string, payload: StudentOnboardingPayload) {
  try {
    const foundUsers = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (foundUsers.length === 0) {
      throw new Error('User record not found.');
    }
    const user = foundUsers[0];

    const existingProfiles = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);

    const referralCode =
      existingProfiles[0]?.referralCode ?? generateReferralCode(payload.fullName, user.id);

    const savedProfile = await db
      .insert(studentProfiles)
      .values({
        userId: user.id,
        fullName: payload.fullName.trim(),
        photoUrl: payload.photoUrl ?? null,
        contactEmailOrPhone: payload.contactEmailOrPhone ?? user.email,
        programTrack: payload.programTrack,
        college: payload.college.trim(),
        academicYear: payload.academicYear,
        semesterOrYear: payload.semesterOrYear,
        targetExam: payload.targetExam,
        preferredLanguage: payload.preferredLanguage,
        dailyStudyGoalMinutes: payload.dailyStudyGoalMinutes,
        weakSubjects: payload.weakSubjects,
        referralCode,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          fullName: payload.fullName.trim(),
          photoUrl: payload.photoUrl ?? existingProfiles[0]?.photoUrl ?? null,
          contactEmailOrPhone: payload.contactEmailOrPhone ?? user.email,
          programTrack: payload.programTrack,
          college: payload.college.trim(),
          academicYear: payload.academicYear,
          semesterOrYear: payload.semesterOrYear,
          targetExam: payload.targetExam,
          preferredLanguage: payload.preferredLanguage,
          dailyStudyGoalMinutes: payload.dailyStudyGoalMinutes,
          weakSubjects: payload.weakSubjects,
          updatedAt: new Date(),
        },
      })
      .returning();

    const updatedUser = await db
      .update(users)
      .set({
        onboardingCompleted: true,
        consentAccepted: payload.consentAccepted ?? user.consentAccepted,
        consentAcceptedAt: payload.consentAccepted ? new Date() : user.consentAcceptedAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    return {
      user: updatedUser[0],
      profile: savedProfile[0],
    };
  } catch (error) {
    console.error('Database query failed in saveStudentOnboarding:', error);
    throw new Error('Failed to save onboarding profile.', { cause: error });
  }
}
