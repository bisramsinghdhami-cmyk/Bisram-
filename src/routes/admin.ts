import { Router } from 'express';
import type { Request, Response } from 'express';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  adminActivityLogs,
  adminCredentials,
  aiConversations,
  announcements,
  chapters,
  courses,
  enrolments,
  examAttempts,
  mcqOptions,
  mcqs,
  payments,
  studentProfiles,
  studyMaterials,
  subjects,
  subscriptionPlans,
  subscriptions,
  topics,
  uploadedFiles,
  users,
} from '../db/schema.ts';
import {
  getAdminSetupState,
  hashAdminPassword,
  logAdminAction,
  requireAdminAccess,
  signAdminSessionToken,
  verifyEnvPasscode,
  verifyScryptPassword,
} from '../middleware/adminAuth.ts';
import type { AdminRequest } from '../middleware/adminAuth.ts';
import type { UserRole } from '../db/users.ts';

const adminRouter = Router();

// Strict login brute-force protection
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(req: Request, res: Response): boolean {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60_000 });
    return true;
  }
  if (entry.count >= 12) {
    res
      .status(429)
      .json({ error: 'Too many login attempts. Please wait 15 minutes before retrying.' });
    return false;
  }
  entry.count += 1;
  return true;
}

function isSafeHttpUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return (
    (trimmed.startsWith('https://') || trimmed.startsWith('http://')) &&
    trimmed.length <= 2048
  );
}

function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// ------------------------------------------------------------------
// 0. ADMIN AUTHENTICATION ROUTES (SEPARATE FROM STUDENT LOGIN)
// ------------------------------------------------------------------

adminRouter.get('/auth/status', async (_req: Request, res: Response) => {
  try {
    const state = await getAdminSetupState();
    res.json(state);
  } catch (error) {
    console.error('Admin auth status failed:', error);
    res.status(500).json({ error: 'Unable to check admin setup status.' });
  }
});

// First-run one-time admin claim (locked once claimed or when ADMIN_PASSCODE env is configured)
adminRouter.post('/auth/claim', async (req: Request, res: Response) => {
  if (!checkLoginRateLimit(req, res)) return;
  try {
    const state = await getAdminSetupState();
    if (state.envPasscodeConfigured) {
      return res.status(403).json({
        error: 'Admin passcode is already managed via server environment configuration.',
      });
    }
    if (state.claimed) {
      return res.status(403).json({
        error: 'Admin access has already been claimed. Please sign in with your admin password.',
      });
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const email =
      typeof req.body?.email === 'string' && req.body.email.trim()
        ? req.body.email.trim().slice(0, 120)
        : 'owner@meddoseofficial.local';

    if (password.length < 8 || password.length > 128) {
      return res
        .status(400)
        .json({ error: 'Choose an admin password between 8 and 128 characters.' });
    }

    const passwordHash = hashAdminPassword(password);
    await db.insert(adminCredentials).values({
      passwordHash,
      claimedByEmail: email,
    });

    const token = signAdminSessionToken({
      sub: 'admin-owner',
      role: 'SUPER_ADMIN',
      email,
    });

    await logAdminAction(
      { userId: null, email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
      'ADMIN_CREDENTIAL_CLAIMED',
      'admin_credentials',
      1
    );

    res.status(201).json({
      token,
      admin: { email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
    });
  } catch (error) {
    console.error('Admin claim failed:', error);
    res.status(500).json({ error: 'Failed to initialize admin credentials.' });
  }
});

adminRouter.post('/auth/login', async (req: Request, res: Response) => {
  if (!checkLoginRateLimit(req, res)) return;
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      return res.status(400).json({ error: 'Admin password is required.' });
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        return res.status(401).json({ error: 'Invalid admin credentials.' });
      }
      const email = process.env.INITIAL_ADMIN_EMAIL?.trim() || 'owner@meddoseofficial.local';
      const token = signAdminSessionToken({
        sub: 'admin-env',
        role: 'SUPER_ADMIN',
        email,
      });
      await logAdminAction(
        { userId: null, email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
        'ADMIN_LOGIN',
        'session',
        null
      );
      return res.json({
        token,
        admin: { email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
      });
    }

    const creds = await db.select().from(adminCredentials).limit(1);
    if (creds.length === 0) {
      return res.status(400).json({
        error: 'Admin password has not been configured yet. Complete first-run setup first.',
      });
    }

    if (!verifyScryptPassword(password, creds[0].passwordHash)) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const email = creds[0].claimedByEmail || 'owner@meddoseofficial.local';
    const token = signAdminSessionToken({
      sub: `admin-${creds[0].id}`,
      role: 'SUPER_ADMIN',
      email,
    });

    await logAdminAction(
      { userId: null, email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
      'ADMIN_LOGIN',
      'session',
      creds[0].id
    );

    return res.json({
      token,
      admin: { email, role: 'SUPER_ADMIN', authMethod: 'passcode' },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ error: 'Authentication failed.' });
  }
});

// Verify current admin session (passcode token OR authorized staff Firebase token)
adminRouter.get('/auth/me', requireAdminAccess, (req: AdminRequest, res: Response) => {
  res.json({ admin: req.adminActor });
});

// All routes below require strict admin authorization
adminRouter.use(requireAdminAccess);

// ------------------------------------------------------------------
// 1. DASHBOARD OVERVIEW (100% REAL POSTGRESQL COUNTS)
// ------------------------------------------------------------------

adminRouter.get('/overview', async (req: AdminRequest, res: Response) => {
  try {
    const [
      studentCountRes,
      totalUsersRes,
      coursesRes,
      publishedCoursesRes,
      notesRes,
      videosRes,
      mcqsRes,
      enrolmentsRes,
      verifiedRevenueRes,
      pendingPaymentsRes,
      pendingAiRes,
      recentLogs,
    ] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'STUDENT')),
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(courses),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(courses)
        .where(eq(courses.status, 'published')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(studyMaterials)
        .where(sql`${studyMaterials.materialType} IN ('note', 'pdf', 'revision_sheet')`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(studyMaterials)
        .where(eq(studyMaterials.materialType, 'video')),
      db.select({ count: sql<number>`count(*)::int` }).from(mcqs),
      db.select({ count: sql<number>`count(*)::int` }).from(enrolments),
      db
        .select({ total: sql<string>`COALESCE(SUM(${payments.amountNpr}), 0)::text` })
        .from(payments)
        .where(eq(payments.status, 'verified')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(payments)
        .where(eq(payments.status, 'pending')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(aiConversations)
        .where(eq(aiConversations.reviewStatus, 'pending')),
      db
        .select()
        .from(adminActivityLogs)
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(10),
    ]);

    res.json({
      role: req.adminActor!.role,
      totals: {
        students: studentCountRes[0]?.count ?? 0,
        users: totalUsersRes[0]?.count ?? 0,
        courses: coursesRes[0]?.count ?? 0,
        publishedCourses: publishedCoursesRes[0]?.count ?? 0,
        notes: notesRes[0]?.count ?? 0,
        videos: videosRes[0]?.count ?? 0,
        mcqs: mcqsRes[0]?.count ?? 0,
        enrolments: enrolmentsRes[0]?.count ?? 0,
        verifiedRevenueNpr: Number(verifiedRevenueRes[0]?.total ?? 0),
        pendingPayments: pendingPaymentsRes[0]?.count ?? 0,
        pendingAiReview: pendingAiRes[0]?.count ?? 0,
      },
      recentLogs,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// ------------------------------------------------------------------
// 2. COURSE MANAGEMENT (COURSES -> SUBJECTS -> CHAPTERS -> TOPICS)
// ------------------------------------------------------------------

adminRouter.get('/courses/tree', async (_req: AdminRequest, res: Response) => {
  try {
    const [allCourses, allSubjects, allChapters, allTopics] = await Promise.all([
      db.select().from(courses).orderBy(asc(courses.sortOrder), asc(courses.id)),
      db.select().from(subjects).orderBy(asc(subjects.sortOrder), asc(subjects.id)),
      db.select().from(chapters).orderBy(asc(chapters.sortOrder), asc(chapters.id)),
      db.select().from(topics).orderBy(asc(topics.sortOrder), asc(topics.id)),
    ]);

    const tree = allCourses.map((course) => ({
      ...course,
      subjects: allSubjects
        .filter((s) => s.courseId === course.id)
        .map((subject) => ({
          ...subject,
          chapters: allChapters
            .filter((c) => c.subjectId === subject.id)
            .map((chapter) => ({
              ...chapter,
              topics: allTopics.filter((t) => t.chapterId === chapter.id),
            })),
        })),
    }));

    res.json({ courses: tree });
  } catch (error) {
    console.error('Failed to load course tree:', error);
    res.status(500).json({ error: 'Failed to load courses.' });
  }
});

adminRouter.post('/courses', async (req: AdminRequest, res: Response) => {
  try {
    const b = req.body ?? {};
    const titleEn = typeof b.titleEn === 'string' ? b.titleEn.trim() : '';
    const titleNe = typeof b.titleNe === 'string' && b.titleNe.trim() ? b.titleNe.trim() : titleEn;
    const code = typeof b.code === 'string' ? b.code.trim().toUpperCase().slice(0, 20) : '';
    const trackCategory = typeof b.trackCategory === 'string' ? b.trackCategory.trim() : '';
    const overviewEn = typeof b.overviewEn === 'string' ? b.overviewEn.trim() : '';
    const overviewNe =
      typeof b.overviewNe === 'string' && b.overviewNe.trim() ? b.overviewNe.trim() : overviewEn;
    const status = ['draft', 'published', 'archived'].includes(b.status) ? b.status : 'published';
    const isPremium = Boolean(b.isPremium);
    const isDemo = Boolean(b.isDemo);
    const sortOrder = Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 0;

    if (!titleEn || !code || !trackCategory || !overviewEn) {
      return res
        .status(400)
        .json({ error: 'Course title, code, track category, and overview are required.' });
    }

    const baseSlug = sanitizeSlug(b.slug || `${code}-${titleEn}`) || `course-${Date.now()}`;
    const existingSlug = await db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.slug, baseSlug))
      .limit(1);
    const slug = existingSlug.length > 0 ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const inserted = await db
      .insert(courses)
      .values({
        slug,
        code,
        titleEn,
        titleNe,
        trackCategory,
        overviewEn,
        overviewNe,
        coverImageUrl: isSafeHttpUrl(b.coverImageUrl) ? b.coverImageUrl.trim() : null,
        status,
        isPremium,
        isDemo,
        sortOrder,
        createdByUserId: req.adminActor!.userId,
      })
      .returning();

    await logAdminAction(req.adminActor!, 'COURSE_CREATED', 'courses', inserted[0].id, {
      code,
      titleEn,
    });

    res.status(201).json({ course: inserted[0] });
  } catch (error) {
    console.error('Create course failed:', error);
    res.status(500).json({ error: 'Failed to create course.' });
  }
});

adminRouter.put('/courses/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid course ID.' });
    }

    const b = req.body ?? {};
    const titleEn = typeof b.titleEn === 'string' ? b.titleEn.trim() : '';
    const titleNe = typeof b.titleNe === 'string' && b.titleNe.trim() ? b.titleNe.trim() : titleEn;
    const code = typeof b.code === 'string' ? b.code.trim().toUpperCase().slice(0, 20) : '';
    const trackCategory = typeof b.trackCategory === 'string' ? b.trackCategory.trim() : '';
    const overviewEn = typeof b.overviewEn === 'string' ? b.overviewEn.trim() : '';
    const overviewNe =
      typeof b.overviewNe === 'string' && b.overviewNe.trim() ? b.overviewNe.trim() : overviewEn;
    const status = ['draft', 'published', 'archived'].includes(b.status) ? b.status : 'published';

    if (!titleEn || !code || !trackCategory || !overviewEn) {
      return res
        .status(400)
        .json({ error: 'Course title, code, track category, and overview are required.' });
    }

    const updated = await db
      .update(courses)
      .set({
        code,
        titleEn,
        titleNe,
        trackCategory,
        overviewEn,
        overviewNe,
        status,
        isPremium: Boolean(b.isPremium),
        isDemo: Boolean(b.isDemo),
        sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 0,
        updatedAt: new Date(),
      })
      .where(eq(courses.id, id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    await logAdminAction(req.adminActor!, 'COURSE_UPDATED', 'courses', id, { titleEn, status });
    res.json({ course: updated[0] });
  } catch (error) {
    console.error('Update course failed:', error);
    res.status(500).json({ error: 'Failed to update course.' });
  }
});

adminRouter.delete('/courses/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid course ID.' });
    }

    const deleted = await db.delete(courses).where(eq(courses.id, id)).returning();
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    await logAdminAction(req.adminActor!, 'COURSE_DELETED', 'courses', id, {
      titleEn: deleted[0].titleEn,
    });
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete course failed:', error);
    res.status(500).json({ error: 'Failed to delete course.' });
  }
});

// Subjects CRUD
adminRouter.post('/subjects', async (req: AdminRequest, res: Response) => {
  try {
    const courseId = Number(req.body?.courseId);
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn.trim() : '';
    const titleNe =
      typeof req.body?.titleNe === 'string' && req.body.titleNe.trim()
        ? req.body.titleNe.trim()
        : titleEn;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : null;

    if (!Number.isInteger(courseId) || courseId <= 0 || !titleEn) {
      return res.status(400).json({ error: 'Valid course and subject title are required.' });
    }

    const inserted = await db
      .insert(subjects)
      .values({
        courseId,
        titleEn,
        titleNe,
        description,
        sortOrder: Number(req.body?.sortOrder) || 0,
        isDemo: Boolean(req.body?.isDemo),
      })
      .returning();

    await logAdminAction(req.adminActor!, 'SUBJECT_CREATED', 'subjects', inserted[0].id, {
      titleEn,
      courseId,
    });
    res.status(201).json({ subject: inserted[0] });
  } catch (error) {
    console.error('Create subject failed:', error);
    res.status(500).json({ error: 'Failed to create subject.' });
  }
});

adminRouter.put('/subjects/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn.trim() : '';
    const titleNe =
      typeof req.body?.titleNe === 'string' && req.body.titleNe.trim()
        ? req.body.titleNe.trim()
        : titleEn;
    if (!Number.isInteger(id) || id <= 0 || !titleEn) {
      return res.status(400).json({ error: 'Valid subject ID and title are required.' });
    }
    const updated = await db
      .update(subjects)
      .set({
        titleEn,
        titleNe,
        description:
          typeof req.body?.description === 'string' ? req.body.description.trim() : null,
      })
      .where(eq(subjects.id, id))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: 'Subject not found.' });
    await logAdminAction(req.adminActor!, 'SUBJECT_UPDATED', 'subjects', id, { titleEn });
    res.json({ subject: updated[0] });
  } catch (error) {
    console.error('Update subject failed:', error);
    res.status(500).json({ error: 'Failed to update subject.' });
  }
});

adminRouter.delete('/subjects/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db.delete(subjects).where(eq(subjects.id, id)).returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Subject not found.' });
    await logAdminAction(req.adminActor!, 'SUBJECT_DELETED', 'subjects', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete subject failed:', error);
    res.status(500).json({ error: 'Failed to delete subject.' });
  }
});

// Chapters CRUD
adminRouter.post('/chapters', async (req: AdminRequest, res: Response) => {
  try {
    const subjectId = Number(req.body?.subjectId);
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn.trim() : '';
    const titleNe =
      typeof req.body?.titleNe === 'string' && req.body.titleNe.trim()
        ? req.body.titleNe.trim()
        : titleEn;
    const summaryEn =
      typeof req.body?.summaryEn === 'string' ? req.body.summaryEn.trim() : null;

    if (!Number.isInteger(subjectId) || subjectId <= 0 || !titleEn) {
      return res.status(400).json({ error: 'Valid subject and chapter title are required.' });
    }

    const inserted = await db
      .insert(chapters)
      .values({
        subjectId,
        titleEn,
        titleNe,
        summaryEn,
        sortOrder: Number(req.body?.sortOrder) || 0,
        isDemo: Boolean(req.body?.isDemo),
      })
      .returning();

    await logAdminAction(req.adminActor!, 'CHAPTER_CREATED', 'chapters', inserted[0].id, {
      titleEn,
      subjectId,
    });
    res.status(201).json({ chapter: inserted[0] });
  } catch (error) {
    console.error('Create chapter failed:', error);
    res.status(500).json({ error: 'Failed to create chapter.' });
  }
});

adminRouter.put('/chapters/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn.trim() : '';
    const titleNe =
      typeof req.body?.titleNe === 'string' && req.body.titleNe.trim()
        ? req.body.titleNe.trim()
        : titleEn;
    if (!Number.isInteger(id) || id <= 0 || !titleEn) {
      return res.status(400).json({ error: 'Valid chapter ID and title are required.' });
    }
    const updated = await db
      .update(chapters)
      .set({
        titleEn,
        titleNe,
        summaryEn: typeof req.body?.summaryEn === 'string' ? req.body.summaryEn.trim() : null,
      })
      .where(eq(chapters.id, id))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: 'Chapter not found.' });
    await logAdminAction(req.adminActor!, 'CHAPTER_UPDATED', 'chapters', id, { titleEn });
    res.json({ chapter: updated[0] });
  } catch (error) {
    console.error('Update chapter failed:', error);
    res.status(500).json({ error: 'Failed to update chapter.' });
  }
});

adminRouter.delete('/chapters/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db.delete(chapters).where(eq(chapters.id, id)).returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Chapter not found.' });
    await logAdminAction(req.adminActor!, 'CHAPTER_DELETED', 'chapters', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete chapter failed:', error);
    res.status(500).json({ error: 'Failed to delete chapter.' });
  }
});

// Topics CRUD
adminRouter.post('/topics', async (req: AdminRequest, res: Response) => {
  try {
    const chapterId = Number(req.body?.chapterId);
    const titleEn = typeof req.body?.titleEn === 'string' ? req.body.titleEn.trim() : '';
    const titleNe =
      typeof req.body?.titleNe === 'string' && req.body.titleNe.trim()
        ? req.body.titleNe.trim()
        : titleEn;
    if (!Number.isInteger(chapterId) || chapterId <= 0 || !titleEn) {
      return res.status(400).json({ error: 'Valid chapter and topic title are required.' });
    }
    const inserted = await db
      .insert(topics)
      .values({
        chapterId,
        titleEn,
        titleNe,
        estimatedMinutes: Number(req.body?.estimatedMinutes) || 15,
        isFreePreview: req.body?.isFreePreview !== false,
        isDemo: Boolean(req.body?.isDemo),
      })
      .returning();
    await logAdminAction(req.adminActor!, 'TOPIC_CREATED', 'topics', inserted[0].id, {
      titleEn,
    });
    res.status(201).json({ topic: inserted[0] });
  } catch (error) {
    console.error('Create topic failed:', error);
    res.status(500).json({ error: 'Failed to create topic.' });
  }
});

adminRouter.delete('/topics/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db.delete(topics).where(eq(topics.id, id)).returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Topic not found.' });
    await logAdminAction(req.adminActor!, 'TOPIC_DELETED', 'topics', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete topic failed:', error);
    res.status(500).json({ error: 'Failed to delete topic.' });
  }
});

// ------------------------------------------------------------------
// 3 & 5. FILE UPLOADS + STUDY NOTES + VIDEO MANAGEMENT
// ------------------------------------------------------------------

const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'video/webm',
]);

adminRouter.post('/uploads', async (req: AdminRequest, res: Response) => {
  try {
    const filename =
      typeof req.body?.filename === 'string'
        ? req.body.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
        : 'resource';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';

    if (!ALLOWED_UPLOAD_MIMES.has(mimeType)) {
      return res.status(400).json({
        error: 'Unsupported file type. Allowed: PDF, PNG, JPEG, WEBP, MP4, WEBM.',
      });
    }

    const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const sizeBytes = Buffer.byteLength(cleanBase64, 'base64');
    if (sizeBytes <= 0 || sizeBytes > 12 * 1024 * 1024) {
      return res
        .status(400)
        .json({ error: 'File must be between 1 byte and 12 MB.' });
    }

    const inserted = await db
      .insert(uploadedFiles)
      .values({
        filename,
        mimeType,
        sizeBytes,
        base64Data: cleanBase64,
        uploadedByLabel: req.adminActor!.email,
      })
      .returning({
        id: uploadedFiles.id,
        filename: uploadedFiles.filename,
        mimeType: uploadedFiles.mimeType,
        sizeBytes: uploadedFiles.sizeBytes,
        createdAt: uploadedFiles.createdAt,
      });

    await logAdminAction(req.adminActor!, 'FILE_UPLOADED', 'uploaded_files', inserted[0].id, {
      filename,
      mimeType,
      sizeBytes,
    });

    res.status(201).json({
      file: inserted[0],
      url: `/api/files/${inserted[0].id}`,
    });
  } catch (error) {
    console.error('Upload failed:', error);
    res.status(500).json({ error: 'Failed to store uploaded file.' });
  }
});

adminRouter.get('/materials', async (req: AdminRequest, res: Response) => {
  try {
    const kind = typeof req.query.kind === 'string' ? req.query.kind : 'all';
    const rows = await db
      .select({
        id: studyMaterials.id,
        courseId: studyMaterials.courseId,
        subjectId: studyMaterials.subjectId,
        chapterId: studyMaterials.chapterId,
        topicId: studyMaterials.topicId,
        materialType: studyMaterials.materialType,
        titleEn: studyMaterials.titleEn,
        titleNe: studyMaterials.titleNe,
        contentMarkdown: studyMaterials.contentMarkdown,
        resourceUrl: studyMaterials.resourceUrl,
        uploadedFileId: studyMaterials.uploadedFileId,
        durationSeconds: studyMaterials.durationSeconds,
        isDownloadable: studyMaterials.isDownloadable,
        isPremium: studyMaterials.isPremium,
        isDemo: studyMaterials.isDemo,
        sourceReference: studyMaterials.sourceReference,
        createdAt: studyMaterials.createdAt,
        courseTitle: courses.titleEn,
        subjectTitle: subjects.titleEn,
      })
      .from(studyMaterials)
      .leftJoin(courses, eq(studyMaterials.courseId, courses.id))
      .leftJoin(subjects, eq(studyMaterials.subjectId, subjects.id))
      .orderBy(desc(studyMaterials.createdAt));

    const filtered =
      kind === 'video'
        ? rows.filter((r) => r.materialType === 'video')
        : kind === 'notes'
        ? rows.filter((r) => r.materialType !== 'video')
        : rows;

    res.json({ materials: filtered });
  } catch (error) {
    console.error('Load materials failed:', error);
    res.status(500).json({ error: 'Failed to load study materials.' });
  }
});

adminRouter.post('/materials', async (req: AdminRequest, res: Response) => {
  try {
    const b = req.body ?? {};
    const titleEn = typeof b.titleEn === 'string' ? b.titleEn.trim() : '';
    const titleNe = typeof b.titleNe === 'string' && b.titleNe.trim() ? b.titleNe.trim() : null;
    const materialType = typeof b.materialType === 'string' ? b.materialType.trim() : 'note';
    const resourceUrl =
      typeof b.resourceUrl === 'string' &&
      (b.resourceUrl.startsWith('/api/files/') || isSafeHttpUrl(b.resourceUrl))
        ? b.resourceUrl.trim()
        : null;

    if (!titleEn) {
      return res.status(400).json({ error: 'Material title is required.' });
    }

    const inserted = await db
      .insert(studyMaterials)
      .values({
        courseId: Number(b.courseId) > 0 ? Number(b.courseId) : null,
        subjectId: Number(b.subjectId) > 0 ? Number(b.subjectId) : null,
        chapterId: Number(b.chapterId) > 0 ? Number(b.chapterId) : null,
        topicId: Number(b.topicId) > 0 ? Number(b.topicId) : null,
        materialType,
        titleEn,
        titleNe,
        contentMarkdown:
          typeof b.contentMarkdown === 'string' ? b.contentMarkdown.trim() : null,
        resourceUrl,
        uploadedFileId: Number(b.uploadedFileId) > 0 ? Number(b.uploadedFileId) : null,
        durationSeconds: Number(b.durationSeconds) > 0 ? Number(b.durationSeconds) : null,
        isDownloadable: Boolean(b.isDownloadable),
        isPremium: Boolean(b.isPremium),
        isDemo: Boolean(b.isDemo),
        sourceReference:
          typeof b.sourceReference === 'string' ? b.sourceReference.trim() : null,
      })
      .returning();

    await logAdminAction(
      req.adminActor!,
      'MATERIAL_CREATED',
      'study_materials',
      inserted[0].id,
      { materialType, titleEn }
    );

    res.status(201).json({ material: inserted[0] });
  } catch (error) {
    console.error('Create material failed:', error);
    res.status(500).json({ error: 'Failed to save study material.' });
  }
});

adminRouter.delete('/materials/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db
      .delete(studyMaterials)
      .where(eq(studyMaterials.id, id))
      .returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Material not found.' });
    await logAdminAction(req.adminActor!, 'MATERIAL_DELETED', 'study_materials', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete material failed:', error);
    res.status(500).json({ error: 'Failed to delete material.' });
  }
});

// ------------------------------------------------------------------
// 4. MCQ MANAGEMENT (4 OPTIONS + CORRECT ANSWER + EXPLANATION)
// ------------------------------------------------------------------

adminRouter.get('/mcqs', async (_req: AdminRequest, res: Response) => {
  try {
    const questionRows = await db.select().from(mcqs).orderBy(desc(mcqs.createdAt)).limit(100);
    const withOptions = await Promise.all(
      questionRows.map(async (q) => {
        const options = await db
          .select()
          .from(mcqOptions)
          .where(eq(mcqOptions.mcqId, q.id))
          .orderBy(asc(mcqOptions.optionLabel));
        return { ...q, options };
      })
    );
    res.json({ mcqs: withOptions });
  } catch (error) {
    console.error('Load MCQs failed:', error);
    res.status(500).json({ error: 'Failed to load MCQs.' });
  }
});

adminRouter.post('/mcqs', async (req: AdminRequest, res: Response) => {
  try {
    const b = req.body ?? {};
    const questionEn = typeof b.questionEn === 'string' ? b.questionEn.trim() : '';
    const explanationEn = typeof b.explanationEn === 'string' ? b.explanationEn.trim() : '';
    const correctLabel = ['A', 'B', 'C', 'D'].includes(b.correctLabel) ? b.correctLabel : '';
    const rawOptions = Array.isArray(b.options) ? b.options : [];

    if (!questionEn || !explanationEn || !correctLabel || rawOptions.length !== 4) {
      return res.status(400).json({
        error: 'Question, explanation, 4 options (A–D), and correct answer are required.',
      });
    }

    const insertedMcq = await db
      .insert(mcqs)
      .values({
        subjectId: Number(b.subjectId) > 0 ? Number(b.subjectId) : null,
        topicId: Number(b.topicId) > 0 ? Number(b.topicId) : null,
        questionEn,
        questionNe: typeof b.questionNe === 'string' && b.questionNe.trim() ? b.questionNe.trim() : null,
        explanationEn,
        explanationNe:
          typeof b.explanationNe === 'string' && b.explanationNe.trim()
            ? b.explanationNe.trim()
            : null,
        difficulty: ['easy', 'medium', 'hard'].includes(b.difficulty) ? b.difficulty : 'medium',
        examTrackTag: typeof b.examTrackTag === 'string' ? b.examTrackTag.trim() : null,
        sourceReference: typeof b.sourceReference === 'string' ? b.sourceReference.trim() : null,
        isPreviousYear: Boolean(b.isPreviousYear),
        previousYearLabel:
          typeof b.previousYearLabel === 'string' ? b.previousYearLabel.trim() : null,
        isFreeSample: Boolean(b.isFreeSample),
        isDemo: Boolean(b.isDemo),
      })
      .returning();

    const labels = ['A', 'B', 'C', 'D'];
    const optionValues = labels.map((label, idx) => {
      const item = rawOptions[idx] ?? {};
      const textEn = typeof item.textEn === 'string' ? item.textEn.trim() : '';
      if (!textEn) {
        throw new Error(`Option ${label} text is required.`);
      }
      return {
        mcqId: insertedMcq[0].id,
        optionLabel: label,
        optionTextEn: textEn,
        optionTextNe:
          typeof item.textNe === 'string' && item.textNe.trim() ? item.textNe.trim() : null,
        isCorrect: label === correctLabel,
      };
    });

    const insertedOptions = await db.insert(mcqOptions).values(optionValues).returning();

    await logAdminAction(req.adminActor!, 'MCQ_CREATED', 'mcqs', insertedMcq[0].id);
    res.status(201).json({ mcq: { ...insertedMcq[0], options: insertedOptions } });
  } catch (error: any) {
    console.error('Create MCQ failed:', error);
    res.status(400).json({ error: error.message || 'Failed to create MCQ.' });
  }
});

adminRouter.delete('/mcqs/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db.delete(mcqs).where(eq(mcqs.id, id)).returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'MCQ not found.' });
    await logAdminAction(req.adminActor!, 'MCQ_DELETED', 'mcqs', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete MCQ failed:', error);
    res.status(500).json({ error: 'Failed to delete MCQ.' });
  }
});

// ------------------------------------------------------------------
// 6. STUDENT MANAGEMENT (REAL USERS + ENROLMENTS + ROLES)
// ------------------------------------------------------------------

adminRouter.get('/students', async (_req: AdminRequest, res: Response) => {
  try {
    const [allUsers, allProfiles, allEnrolments, allCourses, allAttempts] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(studentProfiles),
      db.select().from(enrolments),
      db.select({ id: courses.id, titleEn: courses.titleEn, code: courses.code }).from(courses),
      db.select({ id: examAttempts.id, userId: examAttempts.userId }).from(examAttempts),
    ]);

    const courseMap = new Map(allCourses.map((c) => [c.id, c]));
    const profileMap = new Map(allProfiles.map((p) => [p.userId, p]));

    const rows = allUsers.map((u) => {
      const profile = profileMap.get(u.id) ?? null;
      const userEnrols = allEnrolments
        .filter((e) => e.userId === u.id)
        .map((e) => ({
          id: e.id,
          courseId: e.courseId,
          status: e.status,
          enrolledAt: e.enrolledAt,
          courseTitle: courseMap.get(e.courseId)?.titleEn ?? `Course #${e.courseId}`,
          courseCode: courseMap.get(e.courseId)?.code ?? '',
        }));
      const attemptsCount = allAttempts.filter((a) => a.userId === u.id).length;

      return {
        id: u.id,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        onboardingCompleted: u.onboardingCompleted,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        profile,
        enrolments: userEnrols,
        attemptsCount,
      };
    });

    res.json({ students: rows });
  } catch (error) {
    console.error('Load students failed:', error);
    res.status(500).json({ error: 'Failed to load students.' });
  }
});

adminRouter.patch('/users/:id/role', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const nextRole = req.body?.role as UserRole;
    const validRoles: UserRole[] = [
      'SUPER_ADMIN',
      'ADMIN',
      'CONTENT_MANAGER',
      'TEACHER',
      'MODERATOR',
      'STUDENT',
    ];
    if (!Number.isInteger(id) || id <= 0 || !validRoles.includes(nextRole)) {
      return res.status(400).json({ error: 'Invalid user ID or role.' });
    }
    if (req.adminActor!.role !== 'SUPER_ADMIN' && nextRole === 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only SUPER_ADMIN can assign SUPER_ADMIN.' });
    }

    const updated = await db
      .update(users)
      .set({ role: nextRole, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: 'User not found.' });
    await logAdminAction(req.adminActor!, 'USER_ROLE_UPDATED', 'users', id, { nextRole });
    res.json({ user: updated[0] });
  } catch (error) {
    console.error('Update user role failed:', error);
    res.status(500).json({ error: 'Failed to update role.' });
  }
});

adminRouter.patch('/users/:id/status', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const isActive = Boolean(req.body?.isActive);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });

    const updated = await db
      .update(users)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: 'User not found.' });
    await logAdminAction(req.adminActor!, 'USER_STATUS_UPDATED', 'users', id, { isActive });
    res.json({ user: updated[0] });
  } catch (error) {
    console.error('Update user status failed:', error);
    res.status(500).json({ error: 'Failed to update account status.' });
  }
});

// ------------------------------------------------------------------
// 7. PREMIUM MANAGEMENT (PLANS, SUBSCRIPTIONS & PAYMENT VERIFICATION)
// ------------------------------------------------------------------

adminRouter.get('/premium', async (_req: AdminRequest, res: Response) => {
  try {
    const [plans, subs, paymentRows, userRows] = await Promise.all([
      db.select().from(subscriptionPlans).orderBy(asc(subscriptionPlans.id)),
      db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)),
      db.select().from(payments).orderBy(desc(payments.createdAt)),
      db.select({ id: users.id, email: users.email }).from(users),
    ]);

    const userMap = new Map(userRows.map((u) => [u.id, u.email]));

    res.json({
      plans,
      subscriptions: subs.map((s) => ({ ...s, userEmail: userMap.get(s.userId) ?? '' })),
      payments: paymentRows.map((p) => ({ ...p, userEmail: userMap.get(p.userId) ?? '' })),
    });
  } catch (error) {
    console.error('Load premium data failed:', error);
    res.status(500).json({ error: 'Failed to load subscription & payment records.' });
  }
});

adminRouter.post('/plans', async (req: AdminRequest, res: Response) => {
  try {
    const b = req.body ?? {};
    const code = typeof b.code === 'string' ? b.code.trim().toUpperCase().slice(0, 30) : '';
    const nameEn = typeof b.nameEn === 'string' ? b.nameEn.trim() : '';
    const planType = ['monthly', 'yearly', 'course_specific'].includes(b.planType)
      ? b.planType
      : 'monthly';
    const priceNpr = Number(b.priceNpr);
    const discountPercent = Math.min(100, Math.max(0, Number(b.discountPercent) || 0));

    if (!code || !nameEn || !Number.isFinite(priceNpr) || priceNpr < 0) {
      return res.status(400).json({ error: 'Valid plan code, name, and NPR price required.' });
    }

    const inserted = await db
      .insert(subscriptionPlans)
      .values({
        code,
        nameEn,
        planType,
        priceNpr: priceNpr.toFixed(2),
        discountPercent,
        promoCode:
          typeof b.promoCode === 'string' && b.promoCode.trim()
            ? b.promoCode.trim().toUpperCase()
            : null,
        isActive: b.isActive !== false,
      })
      .returning();

    await logAdminAction(req.adminActor!, 'PLAN_CREATED', 'subscription_plans', inserted[0].id, {
      code,
      priceNpr,
    });
    res.status(201).json({ plan: inserted[0] });
  } catch (error: any) {
    console.error('Create plan failed:', error);
    res.status(400).json({ error: 'Failed to create plan (ensure code is unique).' });
  }
});

adminRouter.delete('/plans/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db
      .delete(subscriptionPlans)
      .where(eq(subscriptionPlans.id, id))
      .returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Plan not found.' });
    await logAdminAction(req.adminActor!, 'PLAN_DELETED', 'subscription_plans', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete plan failed:', error);
    res.status(500).json({ error: 'Failed to delete plan.' });
  }
});

adminRouter.post('/subscriptions/grant', async (req: AdminRequest, res: Response) => {
  try {
    const userId = Number(req.body?.userId);
    const planType = ['monthly', 'yearly', 'course_specific'].includes(req.body?.planType)
      ? req.body.planType
      : 'monthly';
    const days = Math.max(1, Math.min(1825, Number(req.body?.durationDays) || 30));
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Select a valid student user.' });
    }

    const inserted = await db
      .insert(subscriptions)
      .values({
        userId,
        planType,
        courseId: Number(req.body?.courseId) > 0 ? Number(req.body.courseId) : null,
        status: 'active',
        expiresAt,
      })
      .returning();

    await logAdminAction(req.adminActor!, 'SUBSCRIPTION_GRANTED', 'subscriptions', inserted[0].id, {
      userId,
      planType,
      days,
    });
    res.status(201).json({ subscription: inserted[0] });
  } catch (error) {
    console.error('Grant subscription failed:', error);
    res.status(500).json({ error: 'Failed to grant subscription.' });
  }
});

adminRouter.patch('/payments/:id/verify', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const nextStatus = ['verified', 'failed', 'refunded'].includes(req.body?.status)
      ? req.body.status
      : '';
    if (!Number.isInteger(id) || id <= 0 || !nextStatus) {
      return res.status(400).json({ error: 'Invalid payment ID or status.' });
    }

    const updated = await db
      .update(payments)
      .set({
        status: nextStatus,
        verifiedByUserId: req.adminActor!.userId,
        verifiedAt: new Date(),
      })
      .where(eq(payments.id, id))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: 'Payment not found.' });

    if (nextStatus === 'verified' && updated[0].subscriptionId) {
      await db
        .update(subscriptions)
        .set({ status: 'active' })
        .where(eq(subscriptions.id, updated[0].subscriptionId));
    }

    await logAdminAction(req.adminActor!, 'PAYMENT_STATUS_UPDATED', 'payments', id, {
      nextStatus,
    });
    res.json({ payment: updated[0] });
  } catch (error) {
    console.error('Verify payment failed:', error);
    res.status(500).json({ error: 'Failed to update payment verification.' });
  }
});

// ------------------------------------------------------------------
// 8. ANNOUNCEMENTS MANAGEMENT
// ------------------------------------------------------------------

adminRouter.get('/announcements', async (_req: AdminRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.createdAt));
    res.json({ announcements: rows });
  } catch (error) {
    console.error('Load announcements failed:', error);
    res.status(500).json({ error: 'Failed to load announcements.' });
  }
});

adminRouter.post('/announcements', async (req: AdminRequest, res: Response) => {
  try {
    const b = req.body ?? {};
    const titleEn = typeof b.titleEn === 'string' ? b.titleEn.trim() : '';
    const bodyEn = typeof b.bodyEn === 'string' ? b.bodyEn.trim() : '';
    if (!titleEn || !bodyEn) {
      return res.status(400).json({ error: 'Announcement title and message are required.' });
    }

    const inserted = await db
      .insert(announcements)
      .values({
        titleEn,
        titleNe: typeof b.titleNe === 'string' && b.titleNe.trim() ? b.titleNe.trim() : null,
        bodyEn,
        bodyNe: typeof b.bodyNe === 'string' && b.bodyNe.trim() ? b.bodyNe.trim() : null,
        targetTrack: typeof b.targetTrack === 'string' ? b.targetTrack.trim() : null,
        isPublished: b.isPublished !== false,
        isDemo: Boolean(b.isDemo),
        publishedByUserId: req.adminActor!.userId,
      })
      .returning();

    await logAdminAction(
      req.adminActor!,
      'ANNOUNCEMENT_PUBLISHED',
      'announcements',
      inserted[0].id,
      { titleEn }
    );
    res.status(201).json({ announcement: inserted[0] });
  } catch (error) {
    console.error('Create announcement failed:', error);
    res.status(500).json({ error: 'Failed to publish announcement.' });
  }
});

adminRouter.patch('/announcements/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const updated = await db
      .update(announcements)
      .set({ isPublished: Boolean(req.body?.isPublished) })
      .where(eq(announcements.id, id))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: 'Announcement not found.' });
    await logAdminAction(req.adminActor!, 'ANNOUNCEMENT_TOGGLED', 'announcements', id);
    res.json({ announcement: updated[0] });
  } catch (error) {
    console.error('Toggle announcement failed:', error);
    res.status(500).json({ error: 'Failed to update announcement.' });
  }
});

adminRouter.delete('/announcements/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    const deleted = await db.delete(announcements).where(eq(announcements.id, id)).returning();
    if (deleted.length === 0) return res.status(404).json({ error: 'Announcement not found.' });
    await logAdminAction(req.adminActor!, 'ANNOUNCEMENT_DELETED', 'announcements', id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete announcement failed:', error);
    res.status(500).json({ error: 'Failed to delete announcement.' });
  }
});

// ------------------------------------------------------------------
// 9. AI CONTENT REVIEW (APPROVE, EDIT OR REJECT + REAL GEMINI DRAFT)
// ------------------------------------------------------------------

adminRouter.get('/ai-content', async (_req: AdminRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        id: aiConversations.id,
        userId: aiConversations.userId,
        mode: aiConversations.mode,
        language: aiConversations.language,
        prompt: aiConversations.prompt,
        response: aiConversations.response,
        referencesJson: aiConversations.referencesJson,
        reviewStatus: aiConversations.reviewStatus,
        editedResponse: aiConversations.editedResponse,
        reviewNotes: aiConversations.reviewNotes,
        reviewedAt: aiConversations.reviewedAt,
        createdAt: aiConversations.createdAt,
        userEmail: users.email,
      })
      .from(aiConversations)
      .leftJoin(users, eq(aiConversations.userId, users.id))
      .orderBy(desc(aiConversations.createdAt))
      .limit(100);

    res.json({
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      items: rows,
    });
  } catch (error) {
    console.error('Load AI content failed:', error);
    res.status(500).json({ error: 'Failed to load AI content queue.' });
  }
});

adminRouter.patch('/ai-content/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const reviewStatus = ['pending', 'approved', 'edited', 'rejected'].includes(
      req.body?.reviewStatus
    )
      ? req.body.reviewStatus
      : '';
    if (!Number.isInteger(id) || id <= 0 || !reviewStatus) {
      return res.status(400).json({ error: 'Valid item ID and review status are required.' });
    }

    const updated = await db
      .update(aiConversations)
      .set({
        reviewStatus,
        editedResponse:
          typeof req.body?.editedResponse === 'string' && req.body.editedResponse.trim()
            ? req.body.editedResponse.trim()
            : null,
        reviewNotes:
          typeof req.body?.reviewNotes === 'string' && req.body.reviewNotes.trim()
            ? req.body.reviewNotes.trim()
            : null,
        reviewedAt: new Date(),
      })
      .where(eq(aiConversations.id, id))
      .returning();

    if (updated.length === 0) return res.status(404).json({ error: 'AI entry not found.' });
    await logAdminAction(req.adminActor!, 'AI_CONTENT_REVIEWED', 'ai_conversations', id, {
      reviewStatus,
    });
    res.json({ item: updated[0] });
  } catch (error) {
    console.error('Review AI content failed:', error);
    res.status(500).json({ error: 'Failed to save AI review.' });
  }
});

export default adminRouter;
