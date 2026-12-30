import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { guests, invitations, memberships, users } from '../db/schema';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

export async function createGuest(db: NodePgDatabase, userId: string, invitationId: string, displayName: string, maxAttendees: number) {
  const name = displayName.trim();
  if (!name || name.length > 160 || !Number.isInteger(maxAttendees) || maxAttendees < 1 || maxAttendees > 20) return { ok: false as const, status: 400, message: 'Nama atau jumlah tamu tidak valid.' };
  const scope = await db.select({ id: invitations.id }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).innerJoin(users, eq(users.id, memberships.userId)).where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId), isNull(users.disabledAt), isNull(invitations.deletedAt)));
  if (!scope[0]) return { ok: false as const, status: 404, message: 'Undangan tidak ditemukan.' };
  const token = randomBytes(32).toString('base64url');
  await db.insert(guests).values({ id: randomUUID(), invitationId, displayName: name, tokenHash: hash(token), maxAttendees });
  return { ok: true as const, token };
}
