import { and, asc, count, desc, eq, isNull, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { guests, invitations, memberships, rsvps, users, wishes } from '../db/schema';

export type ModerationFailure = { ok: false; status: 400 | 404; message: string };
export type WishDecision = 'approved' | 'rejected';

const invitationMissing: ModerationFailure = { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
const wishMissing: ModerationFailure = { ok: false, status: 404, message: 'Ucapan tidak ditemukan.' };

// Every RSVP/wish operation is scoped to a workspace the caller actively belongs to.
async function ownedInvitation(db: NodePgDatabase, userId: string, invitationId: string) {
	const [row] = await db.select({ id: invitations.id, slug: invitations.slug })
		.from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId),
			isNull(users.disabledAt), isNull(invitations.deletedAt)));
	return row ?? null;
}

export type RsvpSummary = {
	totalGuests: number;
	attendingGuests: number;
	notAttendingGuests: number;
	unansweredGuests: number;
	attendingCount: number;
};

export async function rsvpSummary(
	db: NodePgDatabase, userId: string, invitationId: string
): Promise<{ ok: true; summary: RsvpSummary } | ModerationFailure> {
	const scope = await ownedInvitation(db, userId, invitationId);
	if (!scope) return invitationMissing;
	const [row] = await db.select({
		attendingGuests: count(rsvps.guestId),
		attendingCount: sql<number>`coalesce(sum(${rsvps.attendeeCount}), 0)`
	}).from(rsvps).innerJoin(guests, and(eq(guests.id, rsvps.guestId), eq(guests.invitationId, rsvps.invitationId)))
		.where(and(eq(rsvps.invitationId, invitationId), eq(rsvps.attending, true), isNull(guests.deletedAt)));
	const [notAttending] = await db.select({ value: count(rsvps.guestId) }).from(rsvps)
		.innerJoin(guests, and(eq(guests.id, rsvps.guestId), eq(guests.invitationId, rsvps.invitationId)))
		.where(and(eq(rsvps.invitationId, invitationId), eq(rsvps.attending, false), isNull(guests.deletedAt)));
	const [total] = await db.select({ value: count(guests.id) }).from(guests)
		.where(and(eq(guests.invitationId, invitationId), isNull(guests.deletedAt)));
	const attendingGuests = Number(row?.attendingGuests ?? 0);
	const notAttendingGuests = Number(notAttending?.value ?? 0);
	const totalGuests = Number(total?.value ?? 0);
	return {
		ok: true,
		summary: {
			totalGuests,
			attendingGuests,
			notAttendingGuests,
			unansweredGuests: totalGuests - attendingGuests - notAttendingGuests,
			attendingCount: Number(row?.attendingCount ?? 0)
		}
	};
}

export type WishRow = {
	id: string;
	displayName: string;
	body: string;
	status: 'pending' | 'approved' | 'rejected';
	guestId: string | null;
	moderatedBy: string | null;
	moderatedAt: Date | null;
	createdAt: Date;
};

export async function listWishes(
	db: NodePgDatabase, userId: string, invitationId: string, status?: string
): Promise<{ ok: true; wishes: WishRow[] } | ModerationFailure> {
	const scope = await ownedInvitation(db, userId, invitationId);
	if (!scope) return invitationMissing;
	const valid = status === 'pending' || status === 'approved' || status === 'rejected' ? status : null;
	const rows = await db.select({
		id: wishes.id, displayName: wishes.displayName, body: wishes.body, status: wishes.status,
		guestId: wishes.guestId, moderatedBy: wishes.moderatedBy, moderatedAt: wishes.moderatedAt,
		createdAt: wishes.createdAt
	}).from(wishes).where(and(eq(wishes.invitationId, invitationId), ...(valid ? [eq(wishes.status, valid)] : [])))
		.orderBy(asc(wishes.createdAt), asc(wishes.id));
	return { ok: true, wishes: rows };
}

// Idempotent: repeating the same decision keeps the row; a decision change is audited
// on the wish itself via moderatedBy/moderatedAt.
export async function moderateWish(
	db: NodePgDatabase, userId: string, wishId: string, decision: WishDecision
): Promise<{ ok: true; status: WishDecision } | ModerationFailure> {
	return db.transaction(async (tx): Promise<{ ok: true; status: WishDecision } | ModerationFailure> => {
		const [row] = await tx.select({ id: wishes.id, invitationId: wishes.invitationId, status: wishes.status })
			.from(wishes)
			.innerJoin(invitations, eq(invitations.id, wishes.invitationId))
			.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(wishes.id, wishId), eq(memberships.userId, userId),
				isNull(users.disabledAt), isNull(invitations.deletedAt)))
			.for('update', { of: wishes });
		if (!row) return wishMissing;
		if (row.status === decision) return { ok: true, status: decision };
		await tx.update(wishes).set({ status: decision, moderatedBy: userId, moderatedAt: new Date() })
			.where(eq(wishes.id, wishId));
		return { ok: true, status: decision };
	});
}

export async function listGuestRsvp(
	db: NodePgDatabase, userId: string, invitationId: string
): Promise<Array<{ id: string; attending: boolean | null; attendeeCount: number | null }> | null> {
	const scope = await ownedInvitation(db, userId, invitationId);
	if (!scope) return null;
	return db.select({ id: guests.id, attending: rsvps.attending, attendeeCount: rsvps.attendeeCount })
		.from(guests)
		.leftJoin(rsvps, and(eq(rsvps.invitationId, guests.invitationId), eq(rsvps.guestId, guests.id)))
		.where(and(eq(guests.invitationId, invitationId), isNull(guests.deletedAt)))
		.orderBy(desc(guests.id));
}
