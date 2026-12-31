import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { guests, invitations, memberships, rsvps, users } from '../db/schema';
import { normalizePhone } from '../../domain/whatsapp';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

export type GuestFailure = { ok: false; status: 400 | 404; message: string };
export type GuestToken = { ok: true; token: string; slug: string; guestId: string };
export type GuestResult = GuestToken | GuestFailure;

const invalidName: GuestFailure = { ok: false, status: 400, message: 'Nama tamu harus 1-160 karakter dan maksimal hadir 1-20.' };
const invitationMissing: GuestFailure = { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
const guestMissing: GuestFailure = { ok: false, status: 404, message: 'Tamu tidak ditemukan.' };

function validName(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const name = value.trim();
	if (!name || name.length > 160) return null;
	if (/\p{Cc}|[\u202a-\u202e]|[\u2066-\u2069]|\ufffd/u.test(name)) return null;
	return name;
}

function validAttendees(value: unknown): number | null {
	const count = typeof value === 'number' ? value : Number(value);
	if (!Number.isInteger(count) || count < 1 || count > 20) return null;
	return count;
}

// Every guest operation is scoped to a workspace the caller actively belongs to.
async function ownedInvitation(db: NodePgDatabase, userId: string, invitationId: string) {
	const [row] = await db.select({ id: invitations.id, slug: invitations.slug })
		.from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId),
			isNull(users.disabledAt), isNull(invitations.deletedAt)));
	return row ?? null;
}

export async function createGuest(
	db: NodePgDatabase, userId: string, invitationId: string, displayName: unknown, maxAttendees: unknown, phoneInput: unknown = ''
): Promise<GuestResult> {
	const name = validName(displayName);
	const count = validAttendees(maxAttendees);
	const phone = typeof phoneInput === 'string' ? normalizePhone(phoneInput) : null;
	if (phone === null) return { ok: false, status: 400, message: 'Nomor WhatsApp tidak valid.' };
	if (!name || count === null) return invalidName;
	const scope = await ownedInvitation(db, userId, invitationId);
	if (!scope) return invitationMissing;
	const token = newToken();
	const guestId = randomUUID();
	await db.insert(guests).values({ id: guestId, invitationId, displayName: name, phone: phone || null, tokenHash: hash(token), maxAttendees: count });
	return { ok: true, token, slug: scope.slug, guestId };
}

export async function revokeGuest(db: NodePgDatabase, userId: string, guestId: string): Promise<{ ok: true } | GuestFailure> {
	const [row] = await db.select({ guestId: guests.id })
		.from(guests)
		.innerJoin(invitations, eq(invitations.id, guests.invitationId))
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(guests.id, guestId), eq(memberships.userId, userId),
			isNull(users.disabledAt), isNull(invitations.deletedAt), isNull(guests.deletedAt)));
	if (!row) return guestMissing;
	await db.update(guests).set({ revokedAt: new Date() })
		.where(and(eq(guests.id, guestId), isNull(guests.revokedAt)));
	return { ok: true };
}

export async function regenerateGuest(db: NodePgDatabase, userId: string, guestId: string, phoneInput?: string): Promise<GuestResult> {
	const phone = phoneInput === undefined ? undefined : normalizePhone(phoneInput);
	if (phone === null) return { ok: false, status: 400, message: 'Nomor WhatsApp tidak valid.' };
	const token = newToken();
	return db.transaction(async (tx): Promise<GuestResult> => {
		const [row] = await tx.select({ slug: invitations.slug })
			.from(guests)
			.innerJoin(invitations, eq(invitations.id, guests.invitationId))
			.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(guests.id, guestId), eq(memberships.userId, userId),
				isNull(users.disabledAt), isNull(invitations.deletedAt), isNull(guests.deletedAt)))
			.for('update');
		if (!row) return guestMissing;
		// Rotating the hash kills the old link at once; a revoked guest becomes active again.
		await tx.update(guests).set({ tokenHash: hash(token), revokedAt: null, ...(phone !== undefined ? { phone: phone || null } : {}) })
			.where(eq(guests.id, guestId));
		return { ok: true, token, slug: row.slug, guestId };
	});
}

// Archive guests so RSVP and wish history remain available for audit.
export async function updateGuest(
	db: NodePgDatabase, userId: string, guestId: string,
	input: { name: unknown; phone: unknown; maxAttendees: unknown } | 'delete'
): Promise<{ ok: true } | GuestFailure> {
	const name = input === 'delete' ? '' : validName(input.name);
	const phone = input === 'delete' ? '' : typeof input.phone === 'string' ? normalizePhone(input.phone) : null;
	const max = input === 'delete' ? 1 : validAttendees(input.maxAttendees);
	if (input !== 'delete' && (!name || phone === null || max === null)) {
		return { ok: false, status: 400, message: 'Periksa nama, nomor WhatsApp, dan batas kehadiran.' };
	}
	return db.transaction(async tx => {
		const [row] = await tx.select({ id: guests.id }).from(guests)
			.innerJoin(invitations, eq(invitations.id, guests.invitationId))
			.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(guests.id, guestId), eq(memberships.userId, userId), isNull(users.disabledAt),
				isNull(invitations.deletedAt), isNull(guests.deletedAt))).for('update', { of: guests });
		if (!row) return guestMissing;
		if (input === 'delete') {
			const now = new Date();
			await tx.update(guests).set({ deletedAt: now, revokedAt: now }).where(eq(guests.id, guestId));
		} else {
			const [response] = await tx.select({ count: rsvps.attendeeCount }).from(rsvps).where(eq(rsvps.guestId, guestId));
			if (response && response.count > max!) return { ok: false, status: 400, message: 'Batas lebih kecil dari jumlah hadir yang sudah dikonfirmasi.' };
			await tx.update(guests).set({ displayName: name!, phone: phone || null, maxAttendees: max! }).where(eq(guests.id, guestId));
		}
		return { ok: true };
	});
}
