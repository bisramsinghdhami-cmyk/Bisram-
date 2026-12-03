import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq } from 'drizzle-orm';
import { requireAuth } from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';
import adminRouter from './src/routes/admin.ts';
import { getOrCreateUser, getUserWithProfileByUid, saveStudentOnboarding } from './src/db/users.ts';
import { getPublicCatalog } from './src/db/courses.ts';
import { db } from './src/db/index.ts';
import { courses, enrolments, uploadedFiles, users } from './src/db/schema.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '18mb' }));

// Simple sliding-window in-memory rate limiter for /api/*
const rateMap = new Map<string, { count: number; resetAt: number }>();
function apiRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 120;
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (entry.count >= maxRequests) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
  }
  entry.count += 1;
  return next();
}

app.use('/api', apiRateLimit);

function isSafePhotoUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.length <= 2048;
  }
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return trimmed.length <= 1_500_000;
  }
  return false;
}

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'MedDoseOfficial', stage: 1 });
});

// Public catalog (accessible to guests & authenticated students; demo items flagged isDemo: true)
app.get('/api/public/catalog', async (_req, res) => {
  try {
    const catalog = await getPublicCatalog();
    res.json(catalog);
  } catch (error: any) {
    console.error('Error loading public catalog:', error);
    res.status(500).json({ error: error.message || 'Unable to load public courses.' });
  }
});

// Sync Firebase Auth session to PostgreSQL user record
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const firebaseUser = req.user!;
    const email = firebaseUser.email || firebaseUser.phone_number || `${firebaseUser.uid}@phone.meddose.local`;
    const provider = firebaseUser.firebase?.sign_in_provider || 'google';

    await getOrCreateUser({
      uid: firebaseUser.uid,
      email,
      phone: firebaseUser.phone_number ?? null,
      authProvider: provider,
    });

    const profileData = await getUserWithProfileByUid(firebaseUser.uid);
    res.json(profileData);
  } catch (error: any) {
    console.error('Error syncing user:', error);
    res.status(500).json({ error: error.message || 'Failed to sync account.' });
  }
});

// Fetch authenticated student profile and real stats
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profileData = await getUserWithProfileByUid(req.user!.uid);
    if (!profileData) {
      return res.status(404).json({ error: 'Student account not found.' });
    }
    res.json(profileData);
  } catch (error: any) {
    console.error('Error loading profile:', error);
    res.status(500).json({ error: error.message || 'Failed to load profile.' });
  }
});

// Save or update student onboarding & profile settings
app.put('/api/me/onboarding', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const programTrack = typeof body.programTrack === 'string' ? body.programTrack.trim() : '';
    const college = typeof body.college === 'string' ? body.college.trim() : '';
    const academicYear = typeof body.academicYear === 'string' ? body.academicYear.trim() : '';
    const semesterOrYear = typeof body.semesterOrYear === 'string' ? body.semesterOrYear.trim() : '';
    const targetExam = typeof body.targetExam === 'string' ? body.targetExam.trim() : '';
    const preferredLanguage = body.preferredLanguage === 'ne' ? 'ne' : 'en';
    const dailyStudyGoalMinutes = Number(body.dailyStudyGoalMinutes);
    const contactEmailOrPhone =
      typeof body.contactEmailOrPhone === 'string' ? body.contactEmailOrPhone.trim().slice(0, 120) : null;

    if (!fullName || fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ error: 'Please provide your full name (2–100 characters).' });
    }
    if (!programTrack || !college || !academicYear || !semesterOrYear || !targetExam) {
      return res.status(400).json({ error: 'Please complete all academic and target exam fields.' });
    }
    if (!Number.isFinite(dailyStudyGoalMinutes) || dailyStudyGoalMinutes < 10 || dailyStudyGoalMinutes > 720) {
      return res.status(400).json({ error: 'Daily study goal must be between 10 and 720 minutes.' });
    }

    const weakSubjects = Array.isArray(body.weakSubjects)
      ? body.weakSubjects
          .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item: string) => item.trim().slice(0, 60))
          .slice(0, 12)
      : [];

    const photoUrl = isSafePhotoUrl(body.photoUrl) ? body.photoUrl.trim() : null;
    const consentAccepted = Boolean(body.consentAccepted);

    await saveStudentOnboarding(req.user!.uid, {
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
      consentAccepted,
    });

    const updated = await getUserWithProfileByUid(req.user!.uid);
    res.json(updated);
  } catch (error: any) {
    console.error('Error saving onboarding:', error);
    res.status(500).json({ error: error.message || 'Failed to save onboarding details.' });
  }
});

// Get authenticated student's real enrolments
app.get('/api/me/enrolments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const foundUser = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, req.user!.uid))
      .limit(1);

    if (foundUser.length === 0) {
      return res.json({ enrolments: [] });
    }

    const rows = await db
      .select({
        enrolmentId: enrolments.id,
        status: enrolments.status,
        enrolledAt: enrolments.enrolledAt,
        courseId: courses.id,
        slug: courses.slug,
        code: courses.code,
        titleEn: courses.titleEn,
        titleNe: courses.titleNe,
        trackCategory: courses.trackCategory,
        overviewEn: courses.overviewEn,
        overviewNe: courses.overviewNe,
        coverImageUrl: courses.coverImageUrl,
        isDemo: courses.isDemo,
      })
      .from(enrolments)
      .innerJoin(courses, eq(enrolments.courseId, courses.id))
      .where(eq(enrolments.userId, foundUser[0].id));

    res.json({ enrolments: rows });
  } catch (error: any) {
    console.error('Error loading enrolments:', error);
    res.status(500).json({ error: error.message || 'Failed to load enrolments.' });
  }
});

// Enrol in a course (authenticated student action)
app.post('/api/courses/:courseId/enrol', requireAuth, async (req: AuthRequest, res) => {
  try {
    const courseId = Number(req.params.courseId);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({ error: 'Invalid course identifier.' });
    }

    const foundUser = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, req.user!.uid))
      .limit(1);

    if (foundUser.length === 0) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const foundCourse = await db
      .select({ id: courses.id, status: courses.status })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (foundCourse.length === 0 || foundCourse[0].status !== 'published') {
      return res.status(404).json({ error: 'Course not available.' });
    }

    const result = await db
      .insert(enrolments)
      .values({
        userId: foundUser[0].id,
        courseId,
        status: 'active',
      })
      .onConflictDoNothing()
      .returning();

    res.status(201).json({ enrolled: true, enrolment: result[0] ?? null });
  } catch (error: any) {
    console.error('Error enrolling in course:', error);
    res.status(500).json({ error: error.message || 'Failed to enrol in course.' });
  }
});

// Serve uploaded PDFs, handwritten note scans, and educational videos safely
app.get('/api/files/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid file ID.' });
    }
    const found = await db
      .select()
      .from(uploadedFiles)
      .where(eq(uploadedFiles.id, id))
      .limit(1);

    if (found.length === 0) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const file = found[0];
    const buffer = Buffer.from(file.base64Data, 'base64');
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${file.filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    return res.send(buffer);
  } catch (error) {
    console.error('File download error:', error);
    return res.status(500).json({ error: 'Failed to serve file.' });
  }
});

// Mount protected Admin Dashboard APIs
app.use('/api/admin', adminRouter);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MedDoseOfficial server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
