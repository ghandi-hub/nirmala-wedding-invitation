import { createHash, randomBytes } from 'node:crypto';
import { dev } from '$app/environment';
import type { Cookies } from '@sveltejs/kit';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sessions, users } from '../db/schema';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
export const sessionCookie = 'dashboard_session';
export const sessionMaxAge = 60 * 60 * 8;

export function setSessionCookie(cookies: Cookies, token: string, url: URL) {
  cookies.set(sessionCookie, token, {
    path: '/', httpOnly: true, sameSite: 'lax',
    secure: !dev || url.protocol === 'https:', maxAge: sessionMaxAge
  });
}

export async function createSession(db: NodePgDatabase, userId: string) {
  const token = randomBytes(32).toString('base64url');
  await db.insert(sessions).values({
    userId, tokenHash: hash(token), expiresAt: new Date(Date.now() + sessionMaxAge * 1000)
  });
  return token;
}

export async function getSessionUser(db: NodePgDatabase, token: string | undefined) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [row] = await db.select({
    id: users.id, email: users.emailNormalized, disabledAt: users.disabledAt
  }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(and(
    eq(sessions.tokenHash, hash(token)), isNull(sessions.revokedAt),
    gt(sessions.expiresAt, new Date()), isNull(users.disabledAt)
  ));
  return row ?? null;
}

export async function revokeSession(db: NodePgDatabase, token: string | undefined) {
  if (!token) return;
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.tokenHash, hash(token)));
}
