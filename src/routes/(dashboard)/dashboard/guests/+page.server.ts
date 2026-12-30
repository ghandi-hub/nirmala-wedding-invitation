import { fail } from '@sveltejs/kit';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { createGuest, regenerateGuest, revokeGuest } from '$lib/server/services/guests';
import { listGuestRsvp, listWishes, moderateWish, rsvpSummary } from '$lib/server/services/moderation';
import { getDatabase } from '$lib/server/db/client';
import { guests, invitations, memberships } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

function single(value: FormDataEntryValue | null, ...fallbacks: Array<string | null>) {
	const text = value === null ? '' : String(value).trim();
	if (text) return text;
	for (const fallback of fallbacks) {
		const candidate = fallback?.trim() ?? '';
		if (candidate) return candidate;
	}
	return '';
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const userId = locals.user!.id;
	const db = getDatabase();
	const owned = await db.select({ id: invitations.id, title: invitations.title, slug: invitations.slug })
		.from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.where(and(eq(memberships.userId, userId), isNull(invitations.deletedAt)));
	// An invitation id from the URL only selects within the caller's own workspace.
	const requested = url.searchParams.get('invitation');
	const selected = owned.find((item) => item.id === requested) ?? owned[0];
	const rows = selected
		? await db.select({
			id: guests.id, displayName: guests.displayName,
			maxAttendees: guests.maxAttendees, revokedAt: guests.revokedAt
		}).from(guests).where(eq(guests.invitationId, selected.id)).orderBy(desc(guests.id))
		: [];
	const emptySummary = { totalGuests: 0, attendingGuests: 0, notAttendingGuests: 0, unansweredGuests: 0, attendingCount: 0 };
	const summary = selected ? await rsvpSummary(db, userId, selected.id) : null;
	const wishStatus = url.searchParams.get('wishStatus') ?? undefined;
	const wishList = selected ? await listWishes(db, userId, selected.id, wishStatus) : null;
	const rsvpRows = selected ? await listGuestRsvp(db, userId, selected.id) : null;
	const rsvpByGuest = new Map((rsvpRows ?? []).map((row) => [row.id, row]));
	return {
		invitations: owned, selectedId: selected?.id,
		summary: summary?.ok ? summary.summary : emptySummary,
		wishes: wishList?.ok ? wishList.wishes : [],
		wishStatus: wishStatus ?? '',
		guests: rows.map((guest) => ({
			...guest,
			attending: rsvpByGuest.get(guest.id)?.attending ?? null,
			attendeeCount: rsvpByGuest.get(guest.id)?.attendeeCount ?? null
		}))
	};
};

function personalLink(url: URL, slug: string, token: string) {
	return `${url.origin}/invitation/${encodeURIComponent(slug)}?guest=${encodeURIComponent(token)}`;
}

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		const form = await request.formData();
		const result = await createGuest(getDatabase(), locals.user!.id,
			single(form.get('invitationId'), url.searchParams.get('invitation')),
			form.get('displayName'), form.get('maxAttendees') ?? 1);
		if (!result.ok) return fail(result.status, { message: result.message });
		return {
			message: 'Tamu dibuat. Simpan tautan personal berikut sekarang, tautan ini hanya ditampilkan sekali.',
			personalLink: personalLink(url, result.slug, result.token)
		};
	},
	revoke: async ({ request, locals }) => {
		const form = await request.formData();
		const result = await revokeGuest(getDatabase(), locals.user!.id, single(form.get('guestId')));
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Tautan tamu dicabut. Tamu tidak lagi dapat membuka RSVP dengan tautan lama.' };
	},
	regenerate: async ({ request, locals, url }) => {
		const form = await request.formData();
		if (single(form.get('confirmRegenerate')) !== 'yes') {
			return fail(400, { message: 'Konfirmasi pembuatan tautan baru diperlukan. Tautan lama akan berhenti berfungsi.' });
		}
		const result = await regenerateGuest(getDatabase(), locals.user!.id, single(form.get('guestId')));
		if (!result.ok) return fail(result.status, { message: result.message });
		return {
			message: 'Tautan baru dibuat. Tautan lama tidak lagi berlaku. Simpan tautan berikut sekarang.',
			personalLink: personalLink(url, result.slug, result.token)
		};
	},
	moderate: async ({ request, locals }) => {
		const form = await request.formData();
		const wishId = single(form.get('wishId'));
		const decision = single(form.get('decision'));
		if (decision !== 'approved' && decision !== 'rejected') {
			return fail(400, { message: 'Keputusan moderasi tidak valid.' });
		}
		const result = await moderateWish(getDatabase(), locals.user!.id, wishId, decision);
		if (!result.ok) return fail(result.status, { message: result.message });
		return {
			message: decision === 'approved'
				? 'Ucapan disetujui dan tampil di undangan.'
				: 'Ucapan ditolak dan tidak ditampilkan.'
		};
	}
};
