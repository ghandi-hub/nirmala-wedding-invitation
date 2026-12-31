import { createHash } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { guestNameSchema } from '../../domain/guests';
import { slugSchema } from '../../domain/invitations';
import { editorDetailsSchema, isRsvpClosed } from '../../domain/editor-details';
import { guests, invitations, rsvpRequests, rsvps, themes, themeVersions, wishes } from '../db/schema';

type ResponseResult =
	| { ok: true }
	| { ok: false; status: 400 | 403 | 404 | 409; message: string };

const unavailable = { ok: false, status: 404, message: 'Undangan tidak tersedia.' } as const;
const invalidGuest = {
	ok: false, status: 403, message: 'Gunakan tautan tamu yang masih berlaku.'
} as const;

const rsvpInput = z.object({
	requestId: z.uuid(),
	attending: z.enum(['yes', 'no']),
	count: z.string().regex(/^(0|[1-9][0-9]{0,9})$/).transform(Number)
}).refine(({ attending, count }) => attending === 'yes' ? count > 0 : count === 0);

const wishInput = z.object({
	displayName: guestNameSchema,
	body: z.string().trim().min(1).max(2000).refine(body => !/\p{Cc}/u.test(body.replace(/[\t\r\n]/g, '')))
});

function single(data: FormData, name: string) {
	const values = data.getAll(name);
	return values.length > 1 ? null : values[0];
}

function hashGuestToken(token?: string) {
	if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
	return createHash('sha256').update(token).digest('hex');
}

function published(slug: string) {
	return and(
		eq(invitations.slug, slug),
		eq(invitations.status, 'published'),
		isNull(invitations.deletedAt),
		eq(themes.enabled, true)
	);
}

// SHARE prevents a concurrent withdrawal or disabling the theme until this write commits.
async function lockPublished(db: NodePgDatabase, slug: string) {
	const [row] = await db.select({
		id: invitations.id, rsvpEnabled: invitations.rsvpEnabled, wishesEnabled: invitations.wishesEnabled,
		editorDetails: invitations.editorDetails
	}).from(invitations)
		.innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
		.innerJoin(themes, eq(themes.id, themeVersions.themeId))
		.where(published(slug)).for('share');
	return row;
}

export async function guestAccess(db: NodePgDatabase, slug: string, token: string | undefined) {
	const hash = hashGuestToken(token);
	if (!hash || !slugSchema.safeParse(slug).success) return null;
	const [guest] = await db.select({
		displayName: guests.displayName, maxAttendees: guests.maxAttendees
	}).from(guests)
		.innerJoin(invitations, eq(invitations.id, guests.invitationId))
		.innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
		.innerJoin(themes, eq(themes.id, themeVersions.themeId))
		.where(and(published(slug), eq(guests.tokenHash, hash), isNull(guests.revokedAt)));
	return guest ?? null;
}

export async function submitRsvp(
	db: NodePgDatabase, slug: string, token: string | undefined, data: FormData
): Promise<ResponseResult> {
	if (!slugSchema.safeParse(slug).success) return unavailable;
	const hash = hashGuestToken(token);
	if (!hash) return invalidGuest;
	const count = single(data, 'count');
	const parsed = rsvpInput.safeParse({
		requestId: single(data, 'requestId'),
		attending: single(data, 'attending'),
		count: count === undefined ? '0' : count
	});
	if (!parsed.success) return { ok: false, status: 400, message: 'Periksa pilihan dan jumlah kehadiran.' };
	const { requestId, count: attendeeCount } = parsed.data;
	const attending = parsed.data.attending === 'yes';

	return db.transaction(async (tx): Promise<ResponseResult> => {
		const invitation = await lockPublished(tx, slug);
		if (!invitation) return unavailable;
		if (!invitation.rsvpEnabled) return { ok: false, status: 403, message: 'RSVP ditutup.' };
		const details = editorDetailsSchema.parse(invitation.editorDetails);
		if (isRsvpClosed(details.rsvpDeadline)) return { ok: false, status: 403, message: 'Batas konfirmasi telah berakhir.' };
		if (!details.allowGuestCount && attending && attendeeCount !== 1) {
			return { ok: false, status: 400, message: 'Konfirmasi hanya untuk satu tamu.' };
		}
		const invitationId = invitation.id;
		// Serialize writes per guest, including concurrent retries of the same request.
		const [guest] = await tx.select({ id: guests.id, max: guests.maxAttendees }).from(guests)
			.where(and(eq(guests.invitationId, invitationId), eq(guests.tokenHash, hash),
				isNull(guests.revokedAt))).for('update');
		if (!guest) return invalidGuest;
		if (attendeeCount > guest.max) {
			return { ok: false, status: 400, message: 'Jumlah tamu melebihi batas undangan.' };
		}

		const guestId = guest.id;
		const [previous] = await tx.select().from(rsvpRequests).where(and(
			eq(rsvpRequests.invitationId, invitationId),
			eq(rsvpRequests.guestId, guestId),
			eq(rsvpRequests.requestId, requestId)
		));
		if (previous) {
			if (previous.attending === attending && previous.attendeeCount === attendeeCount) return { ok: true };
			return { ok: false, status: 409, message: 'Konfirmasi sudah digunakan. Muat ulang untuk mengubahnya.' };
		}

		const response = { invitationId, guestId, attending, attendeeCount };
		await tx.insert(rsvpRequests).values({ ...response, requestId });
		await tx.insert(rsvps).values(response).onConflictDoUpdate({
			target: [rsvps.invitationId, rsvps.guestId],
			set: { attending, attendeeCount, updatedAt: new Date() }
		});
		return { ok: true };
	});
}

// Wishes are public, unverified text. Only moderation may approve them.
export async function submitWish(
	db: NodePgDatabase, slug: string, _token: string | undefined, data: FormData
): Promise<ResponseResult> {
	if (!slugSchema.safeParse(slug).success) return unavailable;
	const parsed = wishInput.safeParse({
		displayName: single(data, 'displayName'), body: single(data, 'body')
	});
	if (!parsed.success) return { ok: false, status: 400, message: 'Periksa nama dan isi ucapan.' };
	return db.transaction(async (tx): Promise<ResponseResult> => {
		const invitation = await lockPublished(tx, slug);
		if (!invitation) return unavailable;
		if (!invitation.wishesEnabled) return { ok: false, status: 403, message: 'Ucapan ditutup.' };
		await tx.insert(wishes).values({ ...parsed.data, invitationId: invitation.id, status: 'pending' });
		return { ok: true };
	});
}
