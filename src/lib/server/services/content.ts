import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import {
	guests, invitationEvents, invitationMedia, invitationPartners, invitations, invitationStories,
	giftAccounts, memberships, users
} from '../db/schema';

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
	db: NodePgDatabase, userId: string, invitationId: string, displayName: unknown, maxAttendees: unknown
): Promise<GuestResult> {
	const name = validName(displayName);
	const count = validAttendees(maxAttendees);
	if (!name || count === null) return invalidName;
	const scope = await ownedInvitation(db, userId, invitationId);
	if (!scope) return invitationMissing;
	const token = newToken();
	const guestId = randomUUID();
	await db.insert(guests).values({ id: guestId, invitationId, displayName: name, tokenHash: hash(token), maxAttendees: count });
	return { ok: true, token, slug: scope.slug, guestId };
}

export async function revokeGuest(db: NodePgDatabase, userId: string, guestId: string): Promise<{ ok: true } | GuestFailure> {
	const [row] = await db.select({ guestId: guests.id })
		.from(guests)
		.innerJoin(invitations, eq(invitations.id, guests.invitationId))
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(guests.id, guestId), eq(memberships.userId, userId),
			isNull(users.disabledAt), isNull(invitations.deletedAt)));
	if (!row) return guestMissing;
	await db.update(guests).set({ revokedAt: new Date() })
		.where(and(eq(guests.id, guestId), isNull(guests.revokedAt)));
	return { ok: true };
}

export async function regenerateGuest(db: NodePgDatabase, userId: string, guestId: string): Promise<GuestResult> {
	const token = newToken();
	return db.transaction(async (tx): Promise<GuestResult> => {
		const [row] = await tx.select({ slug: invitations.slug })
			.from(guests)
			.innerJoin(invitations, eq(invitations.id, guests.invitationId))
			.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(guests.id, guestId), eq(memberships.userId, userId),
				isNull(users.disabledAt), isNull(invitations.deletedAt)))
			.for('update');
		if (!row) return guestMissing;
		// Rotating the hash kills the old link at once; a revoked guest becomes active again.
		await tx.update(guests).set({ tokenHash: hash(token), revokedAt: null })
			.where(eq(guests.id, guestId));
		return { ok: true, token, slug: row.slug, guestId };
	});
}

// --- Batch 2: invitation content CRUD, all scoped to the owning workspace.

export type ContentResult =
	| { ok: true }
	| { ok: false; status: 400 | 404; message: string };

const contentInvalid: ContentResult = { ok: false, status: 400, message: 'Periksa kembali isian konten.' };
const contentMissing: ContentResult = { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
	z.string().trim().max(max).optional().transform((v) => (v === undefined || v === '' ? null : v));

export const partnerInput = z.strictObject({
	position: z.coerce.number().int().min(1).max(2),
	displayName: text(160),
	fullName: optionalText(240),
	profile: optionalText(2000),
	familyText: optionalText(500)
});

export const eventInput = z.strictObject({
	kind: z.enum(['akad', 'resepsi', 'unduh-mantu', 'other']),
	title: text(160),
	startsAt: z.string().min(1),
	endsAt: z.string().optional(),
	timeZone: text(64),
	venue: text(240),
	address: text(500),
	mapUrl: z.string().trim().max(2048).optional().refine((v) => !v || v.startsWith('https://'), { message: 'URL peta harus https.' }).transform((v) => (v ? v : null))
});

export const storyInput = z.strictObject({
	title: text(240),
	body: text(10000),
	occurredOn: z.string().trim().max(10).optional().transform((v) => {
		if (!v) return null;
		return v;
	}).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), { message: 'Tanggal harus YYYY-MM-DD.' })
});

export const giftInput = z.strictObject({
	type: z.enum(['bank', 'ewallet', 'address']).default('bank'),
	position: z.coerce.number().int().min(0).max(999),
	provider: text(120),
	accountName: text(160),
	accountNumber: text(500),
	visible: z.boolean().default(false)
}).refine((value) => value.type === 'address' || /^[0-9]+$/.test(value.accountNumber), {
	message: 'Nomor rekening atau dompet digital hanya boleh berisi angka.',
	path: ['accountNumber']
});

function parseDate(value: string | undefined): Date | null {
	if (!value) return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

async function assertOwned(db: NodePgDatabase, userId: string, invitationId: string) {
	const scope = await ownedInvitation(db, userId, invitationId);
	return scope !== null;
}

export async function upsertPartner(db: NodePgDatabase, userId: string, invitationId: string, input: unknown): Promise<ContentResult> {
	const parsed = partnerInput.safeParse(input);
	if (!parsed.success) return contentInvalid;
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const { position, displayName, fullName, profile, familyText } = parsed.data;
	const existing = await db.select({ id: invitationPartners.id }).from(invitationPartners)
		.where(and(eq(invitationPartners.invitationId, invitationId), eq(invitationPartners.position, position)));
	if (existing[0]) {
		await db.update(invitationPartners).set({ displayName, fullName, profile, familyText })
			.where(eq(invitationPartners.id, existing[0].id));
	} else {
		await db.insert(invitationPartners).values({ id: randomUUID(), invitationId, position, displayName, fullName, profile, familyText });
	}
	return { ok: true };
}

export async function createEvent(db: NodePgDatabase, userId: string, invitationId: string, input: unknown, eventId?: string): Promise<ContentResult> {
	const parsed = eventInput.safeParse(input);
	if (!parsed.success) return contentInvalid;
	const startsAt = parseDate(parsed.data.startsAt);
	const endsAt = parsed.data.endsAt ? parseDate(parsed.data.endsAt) : null;
	if (!startsAt || (parsed.data.endsAt && !endsAt)) return contentInvalid;
	if (endsAt && endsAt <= startsAt) return { ok: false, status: 400, message: 'Waktu selesai harus setelah waktu mulai.' };
	if (!Intl.supportedValuesOf('timeZone').includes(parsed.data.timeZone)) {
		return { ok: false, status: 400, message: 'Zona waktu tidak dikenal.' };
	}
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const values = {
		kind: parsed.data.kind, title: parsed.data.title,
		startsAt, endsAt, timeZone: parsed.data.timeZone,
		venue: parsed.data.venue, address: parsed.data.address, mapUrl: parsed.data.mapUrl ?? null
	};
	if (eventId) {
		const updated = await db.update(invitationEvents).set(values)
			.where(and(eq(invitationEvents.id, eventId), eq(invitationEvents.invitationId, invitationId)))
			.returning({ id: invitationEvents.id });
		if (!updated.length) return { ok: false, status: 404, message: 'Acara tidak ditemukan.' };
	} else {
		await db.insert(invitationEvents).values({ id: randomUUID(), invitationId, ...values });
	}
	return { ok: true };
}

export async function deleteEvent(db: NodePgDatabase, userId: string, invitationId: string, eventId: string): Promise<ContentResult> {
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const [row] = await db.select({ id: invitationEvents.id }).from(invitationEvents)
		.where(and(eq(invitationEvents.id, eventId), eq(invitationEvents.invitationId, invitationId)));
	if (!row) return { ok: false, status: 404, message: 'Acara tidak ditemukan.' };
	await db.delete(invitationEvents).where(eq(invitationEvents.id, eventId));
	return { ok: true };
}

export async function createStory(db: NodePgDatabase, userId: string, invitationId: string, input: unknown): Promise<ContentResult> {
	const parsed = storyInput.safeParse(input);
	if (!parsed.success) return contentInvalid;
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const existing = await db.select({ position: invitationStories.position }).from(invitationStories)
		.where(eq(invitationStories.invitationId, invitationId));
	const position = Math.max(-1, ...existing.map(s => s.position)) + 1;
	await db.insert(invitationStories).values({
		id: randomUUID(), invitationId, position,
		title: parsed.data.title, body: parsed.data.body, occurredOn: parsed.data.occurredOn
	});
	return { ok: true };
}

export async function updateStory(db: NodePgDatabase, userId: string, invitationId: string, storyId: string, input: unknown): Promise<ContentResult> {
	const parsed = storyInput.safeParse(input);
	if (!parsed.success) return contentInvalid;
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const [row] = await db.select({ id: invitationStories.id }).from(invitationStories)
		.where(and(eq(invitationStories.id, storyId), eq(invitationStories.invitationId, invitationId)));
	if (!row) return { ok: false, status: 404, message: 'Cerita tidak ditemukan.' };
	await db.update(invitationStories).set({
		title: parsed.data.title, body: parsed.data.body, occurredOn: parsed.data.occurredOn
	}).where(eq(invitationStories.id, storyId));
	return { ok: true };
}

export async function deleteStory(db: NodePgDatabase, userId: string, invitationId: string, storyId: string): Promise<ContentResult> {
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const [row] = await db.select({ id: invitationStories.id }).from(invitationStories)
		.where(and(eq(invitationStories.id, storyId), eq(invitationStories.invitationId, invitationId)));
	if (!row) return { ok: false, status: 404, message: 'Cerita tidak ditemukan.' };
	await db.transaction(async tx => {
		await tx.delete(invitationMedia).where(and(eq(invitationMedia.invitationId, invitationId), eq(invitationMedia.storyId, storyId)));
		await tx.delete(invitationStories).where(and(eq(invitationStories.id, storyId), eq(invitationStories.invitationId, invitationId)));
	});
	return { ok: true };
}

export async function upsertGift(db: NodePgDatabase, userId: string, invitationId: string, input: unknown): Promise<ContentResult> {
	const parsed = giftInput.safeParse(input);
	if (!parsed.success) return contentInvalid;
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const { position, type, provider, accountName, accountNumber, visible } = parsed.data;
	const [existing] = await db.select({ id: giftAccounts.id }).from(giftAccounts)
		.where(and(eq(giftAccounts.invitationId, invitationId), eq(giftAccounts.position, position)));
	if (existing) {
		await db.update(giftAccounts).set({ type, provider, accountName, accountNumber, visible })
			.where(eq(giftAccounts.id, existing.id));
	} else {
		await db.insert(giftAccounts).values({ id: randomUUID(), invitationId, position, type, provider, accountName, accountNumber, visible });
	}
	return { ok: true };
}

export async function deleteGift(db: NodePgDatabase, userId: string, invitationId: string, giftId: string): Promise<ContentResult> {
	if (!(await assertOwned(db, userId, invitationId))) return contentMissing;
	const [row] = await db.select({ id: giftAccounts.id }).from(giftAccounts)
		.where(and(eq(giftAccounts.id, giftId), eq(giftAccounts.invitationId, invitationId)));
	if (!row) return { ok: false, status: 404, message: 'Rekening hadiah tidak ditemukan.' };
	await db.delete(giftAccounts).where(eq(giftAccounts.id, giftId));
	return { ok: true };
}
