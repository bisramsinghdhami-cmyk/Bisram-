import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import type { UserRole } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    role: UserRole;
  };
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Session expired or invalid.' });
  }
};

export const requireRole = (allowedRoles: UserRole[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      const found = await db
        .select({ id: users.id, uid: users.uid, email: users.email, role: users.role })
        .from(users)
        .where(eq(users.uid, req.user.uid))
        .limit(1);

      if (found.length === 0) {
        return res.status(403).json({ error: 'Forbidden: Account not provisioned.' });
      }

      const role = found[0].role as UserRole;
      if (!allowedRoles.includes(role)) {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions.' });
      }

      req.dbUser = {
        id: found[0].id,
        uid: found[0].uid,
        email: found[0].email,
        role,
      };
      next();
    } catch (error) {
      console.error('RBAC check failed:', error);
      return res.status(500).json({ error: 'Authorization check failed.' });
    }
  };
};
