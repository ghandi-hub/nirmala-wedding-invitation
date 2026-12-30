import { createHash } from 'node:crypto';
import { error, fail } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import {
	giftAccounts, invitationEvents, invitationPartners, invitations, invitationStories, memberships,
	themes, themeVersions
} from '$lib/server/db/schema';
import { sessionCookie } from '$lib/server/auth/session';
import { listThemes } from '$lib/themes/registry';
import { updateInvitation } from '$lib/server/services/editor';
import {
	createEvent, deleteEvent, createStory, deleteStory, upsertGift, deleteGift, upsertPartner
} from '$lib/server/services/content';
import { uploadInvitationMedia } from '$lib/server/services/media';
import { publishInvitation, unpublishInvitation } from '$lib/server/services/lifecycle';
import { selectTheme } from '$lib/server/services/theme-selection';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user?.id) error(403, 'Akses ditolak');
	const db = getDatabase();
	const [row] = await db.select({
		id: invitations.id, title: invitations.title, slug: invitations.slug, status: invitations.status,
		revision: invitations.revision, closingText: invitations.closingText,
		rsvpEnabled: invitations.rsvpEnabled, wishesEnabled: invitations.wishesEnabled
	}).from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.where(and(eq(memberships.userId, locals.user.id), eq(invitations.id, params.id), isNull(invitations.deletedAt)));
	if (!row) error(404, 'Undangan tidak ditemukan');
	const [partners, events, stories, gifts, themeRows] = await Promise.all([
		db.select().from(invitationPartners).where(eq(invitationPartners.invitationId, row.id)).orderBy(invitationPartners.position),
		db.select().from(invitationEvents).where(eq(invitationEvents.invitationId, row.id)).orderBy(invitationEvents.startsAt),
		db.select().from(invitationStories).where(eq(invitationStories.invitationId, row.id)).orderBy(invitationStories.position),
		db.select().from(giftAccounts).where(eq(giftAccounts.invitationId, row.id)).orderBy(giftAccounts.position),
		db.select({ slug: themes.slug, version: themeVersions.version })
			.from(invitations)
			.innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
			.innerJoin(themes, eq(themes.id, themeVersions.themeId))
			.where(eq(invitations.id, row.id))
	]);
	const current = themeRows[0];
	const availableThemes = listThemes()
		.filter((t) => t.available)
		.map((t) => ({ slug: t.slug, displayName: t.displayName, version: t.version }));
	return {
		invitation: {
			...row,
			themeSlug: current?.slug ?? null,
			themeVersion: current?.version ?? null
		},
		themes: availableThemes,
		partners: partners.map((p) => ({ id: p.id, position: p.position, displayName: p.displayName, fullName: p.fullName, profile: p.profile, familyText: p.familyText })),
		events: events.map((e) => ({ id: e.id, kind: e.kind, title: e.title, venue: e.venue, address: e.address, timeZone: e.timeZone, startsAt: e.startsAt.toISOString(), endsAt: e.endsAt?.toISOString() ?? null, mapUrl: e.mapUrl })),
		stories: stories.map((s) => ({ id: s.id, title: s.title, body: s.body, occurredOn: s.occurredOn })),
		gifts: gifts.map((g) => ({ id: g.id, position: g.position, provider: g.provider, accountName: g.accountName, accountNumber: g.accountNumber, visible: g.visible }))
	};
};

export const actions: Actions = {
	edit: async ({ locals, params, request }) => {
		const form = await request.formData();
		const db = getDatabase();
		const [scope] = await db.select({ workspaceId: invitations.workspaceId }).from(invitations)
			.where(eq(invitations.id, params.id));
		if (!scope) return fail(404, { message: 'Undangan tidak ditemukan.' });
		const result = await updateInvitation(db, locals.user!.id, scope.workspaceId, params.id, {
			title: String(form.get('title') ?? ''),
			closingText: String(form.get('closingText') ?? ''),
			rsvpEnabled: form.get('rsvpEnabled') === 'on',
			wishesEnabled: form.get('wishesEnabled') === 'on',
			revision: Number(form.get('revision') ?? 1),
			partnerOne: String(form.get('partnerOne') ?? ''),
			partnerTwo: String(form.get('partnerTwo') ?? '')
		});
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Undangan disimpan. Revisi ' + result.revision + '.', ok: true };
	},
	publish: async ({ locals, params, request }) => {
		const form = await request.formData();
		if (form.get('confirm') !== 'yes') return fail(400, { message: 'Centang konfirmasi sebelum menerbitkan.' });
		const result = await publishInvitation(getDatabase(), locals.user!.id, params.id);
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Undangan terbit. Tautan publik sekarang aktif. Revisi ' + result.revision + '.', ok: true };
	},
	unpublish: async ({ locals, params, request }) => {
		const form = await request.formData();
		if (form.get('confirm') !== 'yes') return fail(400, { message: 'Centang konfirmasi sebelum membatalkan publikasi.' });
		const result = await unpublishInvitation(getDatabase(), locals.user!.id, params.id);
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Undangan dibatalkan publikasi. Kembali ke mode draft. Revisi ' + result.revision + '.', ok: true };
	},
	add_partner: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await upsertPartner(getDatabase(), locals.user!.id, params.id, {
			position: Number(form.get('position') ?? '1'),
			displayName: String(form.get('displayName') ?? ''),
			fullName: String(form.get('fullName') ?? ''),
			profile: String(form.get('profile') ?? ''),
			familyText: String(form.get('familyText') ?? '')
		});
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Mitra disimpan.', ok: true };
	},
	add_event: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await createEvent(getDatabase(), locals.user!.id, params.id, {
			kind: String(form.get('kind') ?? 'akad'),
			title: String(form.get('title') ?? ''),
			startsAt: String(form.get('startsAt') ?? ''),
			endsAt: String(form.get('endsAt') ?? ''),
			timeZone: String(form.get('timeZone') ?? 'Asia/Jakarta'),
			venue: String(form.get('venue') ?? ''),
			address: String(form.get('address') ?? ''),
			mapUrl: String(form.get('mapUrl') ?? '')
		});
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Acara ditambahkan.', ok: true };
	},
	delete_event: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await deleteEvent(getDatabase(), locals.user!.id, params.id, String(form.get('eventId')));
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Acara dihapus.', ok: true };
	},
	add_story: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await createStory(getDatabase(), locals.user!.id, params.id, {
			title: String(form.get('title') ?? ''),
			body: String(form.get('body') ?? ''),
			occurredOn: String(form.get('occurredOn') ?? '')
		});
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Cerita ditambahkan.', ok: true };
	},
	delete_story: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await deleteStory(getDatabase(), locals.user!.id, params.id, String(form.get('storyId')));
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Cerita dihapus.', ok: true };
	},
	add_gift: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await upsertGift(getDatabase(), locals.user!.id, params.id, {
			position: Number(form.get('position') ?? '1'),
			provider: String(form.get('provider') ?? ''),
			accountName: String(form.get('accountName') ?? ''),
			accountNumber: String(form.get('accountNumber') ?? ''),
			visible: form.get('visible') === 'on'
		});
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Rekening hadiah disimpan.', ok: true };
	},
	delete_gift: async ({ locals, params, request }) => {
		const form = await request.formData();
		const result = await deleteGift(getDatabase(), locals.user!.id, params.id, String(form.get('giftId')));
		if (!result.ok) return fail(result.status, { message: result.message });
		return { message: 'Rekening hadiah dihapus.', ok: true };
	},
	select_theme: async ({ locals, params, request, cookies }) => {
		if (!locals.user?.id) return fail(403, { message: 'Akses dashboard ditolak.' });
		const token = cookies.get(sessionCookie);
		if (!token) return fail(403, { message: 'Sesi tidak ditemukan.' });
		const form = await request.formData();
		const db = getDatabase();
		const [scope] = await db.select({ workspaceId: invitations.workspaceId, revision: invitations.revision })
			.from(invitations).where(and(eq(invitations.id, params.id), isNull(invitations.deletedAt)));
		if (!scope) return fail(404, { message: 'Undangan tidak ditemukan.' });
		const result = await selectTheme(db, createHash('sha256').update(token).digest('hex'), {
			workspaceId: scope.workspaceId,
			invitationId: params.id,
			revision: Number(form.get('revision') ?? scope.revision),
			slug: String(form.get('slug') ?? ''),
			version: String(form.get('version') ?? ''),
			confirmedUnsupported: form.getAll('confirmedUnsupported').map(String)
		});
		if (!result.ok) return fail(result.status, { message: result.message, unsupported: result.unsupported ?? [] });
		return { message: 'Tema disimpan. Konten bersama tetap utuh. Revisi ' + result.revision + '.', ok: true };
	},
	upload: async ({ locals, params, request }) => {
		if (!locals.user?.id) return fail(403, { message: 'Akses dashboard ditolak.' });
		const form = await request.formData();
		const file = form.get('file');
		let result;
		try {
			result = await uploadInvitationMedia(getDatabase(), locals.user.id, params.id, file as File, String(form.get('role') ?? ''), Number(form.get('position') ?? 0), String(form.get('altText') ?? ''));
		} catch (error) {
			console.error({ event: 'media_upload_failed', error: error instanceof Error ? error.message : 'unknown' });
			return fail(500, { message: 'Media gagal disimpan. Periksa object storage dan coba lagi.' });
		}
		return result.ok ? { message: 'Media berhasil diunggah.' } : fail(result.status, { message: result.message });
	}
};
