import { fail, redirect } from '@sveltejs/kit';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { createGuest, regenerateGuest, revokeGuest, updateGuest } from '$lib/server/services/guests';
import { listGuestRsvp, listWishes, moderateWish, rsvpSummary } from '$lib/server/services/moderation';
import { getDatabase } from '$lib/server/db/client';
import { guests, invitations, memberships, invitationPartners } from '$lib/server/db/schema';
import { invitationMessage, whatsappLink } from '$lib/domain/whatsapp';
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
			id: guests.id, displayName: guests.displayName, phone: guests.phone,
			maxAttendees: guests.maxAttendees, revokedAt: guests.revokedAt
		}).from(guests).where(and(eq(guests.invitationId, selected.id), isNull(guests.deletedAt))).orderBy(desc(guests.id))
		: [];
	const emptySummary = { totalGuests: 0, attendingGuests: 0, notAttendingGuests: 0, unansweredGuests: 0, attendingCount: 0 };
	const summary = selected ? await rsvpSummary(db, userId, selected.id) : null;
	const wishStatus = url.searchParams.get('wishStatus') ?? undefined;
	const wishList = selected ? await listWishes(db, userId, selected.id, wishStatus) : null;
	const rsvpRows = selected ? await listGuestRsvp(db, userId, selected.id) : null;
	const rsvpByGuest = new Map((rsvpRows ?? []).map((row) => [row.id, row]));
	return {
		localOrigin: ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname),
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

async function shareResult(url: URL, result: { guestId: string; slug: string; token: string }) {
	const db = getDatabase();
	const [guest] = await db.select({ name: guests.displayName, phone: guests.phone, invitationId: guests.invitationId, title: invitations.title })
		.from(guests).innerJoin(invitations, eq(invitations.id, guests.invitationId)).where(eq(guests.id, result.guestId));
	const partners = guest ? await db.select({ name: invitationPartners.displayName }).from(invitationPartners)
		.where(eq(invitationPartners.invitationId, guest.invitationId)).orderBy(invitationPartners.position) : [];
	return {
		personalLink: personalLink(url, result.slug, result.token),
		share: { name: guest?.name ?? '', phone: guest?.phone ?? '', coupleName: partners.map(p => p.name).join(' & ') || guest?.title || result.slug }
	};
}

export const actions: Actions = {
	edit: async ({ request, locals }) => {
		const form = await request.formData();
		const result = await updateGuest(getDatabase(), locals.user!.id, single(form.get('guestId')), {
			name: form.get('displayName'), phone: form.get('phone') ?? '', maxAttendees: form.get('maxAttendees')
		});
		return result.ok ? { message: 'Data tamu diperbarui.' } : fail(result.status, { message: result.message });
	},
	delete: async ({ request, locals }) => {
		const form = await request.formData();
		if (single(form.get('confirmDelete')) !== 'yes') return fail(400, { message: 'Konfirmasi penghapusan diperlukan.' });
		const result = await updateGuest(getDatabase(), locals.user!.id, single(form.get('guestId')), 'delete');
		return result.ok ? { message: 'Tamu dihapus dari daftar. Riwayat RSVP dan ucapan tetap disimpan.' } : fail(result.status, { message: result.message });
	},
	create: async ({ request, locals, url }) => {
		const form = await request.formData();
		const result = await createGuest(getDatabase(), locals.user!.id,
			single(form.get('invitationId'), url.searchParams.get('invitation')),
			form.get('displayName'), form.get('maxAttendees') ?? 1, form.get('phone') ?? '');
		if (!result.ok) return fail(result.status, { message: result.message });
		return {
			message: 'Tamu dibuat. Simpan tautan personal berikut sekarang, tautan ini hanya ditampilkan sekali.',
			...await shareResult(url, result)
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
			...await shareResult(url, result)
		};
	},
	share: async ({ request, locals, url }) => {
		const form = await request.formData();
		if (single(form.get('confirmRegenerate')) !== 'yes') {
			return fail(400, { message: 'Konfirmasi diperlukan karena tautan lama akan dinonaktifkan.' });
		}
		const result = await regenerateGuest(getDatabase(), locals.user!.id, single(form.get('guestId')), single(form.get('phone')));
		if (!result.ok) return fail(result.status, { message: result.message });
		const details = await shareResult(url, result);
		const destination = whatsappLink(details.share.phone,
			invitationMessage(details.share.name, details.share.coupleName, details.personalLink));
		if (!destination) return fail(400, { message: 'Nomor WhatsApp tidak valid.' });
		redirect(303, destination);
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
