import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminActivityLogs, adminCredentials, users } from '../db/schema.ts';
import type { UserRole } from '../db/users.ts';

const STAFF_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'CONTENT_MANAGER',
  'TEACHER',
  'MODERATOR',
];

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface AdminActor {
  userId: number | null;
  email: string;
  role: UserRole;
  authMethod: 'passcode' | 'firebase';
}

export interface AdminRequest extends Request {
  adminActor?: AdminActor;
}

interface AdminTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
  exp: number;
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

export function signAdminSessionToken(payload: Omit<AdminTokenPayload, 'exp'>): string {
  const fullPayload: AdminTokenPayload = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `mdadm.${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string): AdminTokenPayload | null {
  if (!token.startsWith('mdadm.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (!STAFF_ROLES.includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function logAdminAction(
  actor: AdminActor,
  action: string,
  targetEntity: string,
  targetId?: string | number | null,
  details?: Record<string, unknown>
) {
  try {
    await db.insert(adminActivityLogs).values({
      actorUserId: actor.userId,
      action,
      targetEntity,
      targetId: targetId !== undefined && targetId !== null ? String(targetId) : null,
      detailsJson: {
        actorEmail: actor.email,
        actorRole: actor.role,
        authMethod: actor.authMethod,
        ...(details ?? {}),
      },
    });
  } catch (err) {
    console.error('Failed to write admin audit log:', err);
  }
}

export async function getAdminSetupState() {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const creds = await db
    .select({ id: adminCredentials.id, claimedByEmail: adminCredentials.claimedByEmail })
    .from(adminCredentials)
    .limit(1);
  return {
    envPasscodeConfigured: envConfigured,
    claimed: creds.length > 0,
    claimedByEmail: creds[0]?.claimedByEmail ?? null,
  };
}

export const requireAdminAccess = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Admin authentication required.' });
  }

  const token = authHeader.split('Bearer ')[1];

  // 1. Check dedicated signed Admin session token
  if (token.startsWith('mdadm.')) {
    const verified = verifyAdminSessionToken(token);
    if (!verified) {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired admin session.' });
    }
    req.adminActor = {
      userId: null,
      email: verified.email,
      role: verified.role,
      authMethod: 'passcode',
    };
    return next();
  }

  // 2. Otherwise verify Firebase ID token and strictly check staff role in PostgreSQL
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const found = await db
      .select({ id: users.id, email: users.email, role: users.role, isActive: users.isActive })
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (found.length === 0 || !found[0].isActive) {
      return res.status(403).json({ error: 'Forbidden: Account is not authorized.' });
    }

    const role = found[0].role as UserRole;
    if (!STAFF_ROLES.includes(role)) {
      return res
        .status(403)
        .json({ error: 'Forbidden: Student accounts cannot access the Admin Dashboard.' });
    }

    req.adminActor = {
      userId: found[0].id,
      email: found[0].email,
      role,
      authMethod: 'firebase',
    };
    return next();
  } catch (error) {
    console.error('Admin token verification failed:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid credentials.' });
  }
};
