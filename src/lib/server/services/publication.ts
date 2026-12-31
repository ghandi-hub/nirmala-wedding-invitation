import { and, desc, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { invitationSchema, slugSchema, type InvitationViewModel } from '../../domain/invitations';
import { editorDetailsSchema, isRsvpClosed } from '../../domain/editor-details';
import { resolveTheme } from '../../themes/registry';
import {
	giftAccounts, invitationEvents, invitationMedia, invitationPartners, invitations,
	invitationStories, invitationThemeSettings, mediaAssets, themes, themeVersions, wishes
} from '../db/schema';

type Tx = NodePgDatabase | Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

function calendarUrl(event: typeof invitationEvents.$inferSelect, title: string) {
	const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
	// A calendar entry needs an end. Leave the actual invitation's end unspecified.
	const end = event.endsAt ?? new Date(event.startsAt.getTime() + 3_600_000);
	const params = new URLSearchParams({
		action: 'TEMPLATE',
		text: `${event.title} — ${title}`,
		location: `${event.venue}, ${event.address}`,
		ctz: event.timeZone,
		dates: `${stamp(event.startsAt)}/${stamp(end)}`
	});
	const url = 'https://calendar.google.com/calendar/render?' + params;
	return url.length <= 2048 ? url : undefined;
}

async function publicMedia(db: Tx, invitationId: string) {
	const rows = await db.select({
		role: invitationMedia.role, alt: invitationMedia.altText,
		partnerId: invitationMedia.partnerId, storyId: invitationMedia.storyId,
		id: mediaAssets.id, key: mediaAssets.objectKey, type: mediaAssets.mimeType,
		width: mediaAssets.width, height: mediaAssets.height
	}).from(invitationMedia).innerJoin(mediaAssets, and(
		eq(mediaAssets.id, invitationMedia.assetId),
		eq(mediaAssets.invitationId, invitationMedia.invitationId)
	)).where(and(eq(invitationMedia.invitationId, invitationId), eq(mediaAssets.status, 'ready')))
		.orderBy(invitationMedia.position);

	type Photo = NonNullable<InvitationViewModel['cover']>;
	const profiles = new Map<string, Photo>();
	const stories = new Map<string, Photo>();
	const gallery: Photo[] = [];
	let cover: Photo | undefined;
	let socialImage: string | undefined;
	let audio: string | undefined;
	for (const row of rows) {
		const mediaPath = '/media/' + row.id;
		if (row.role === 'audio') {
			if (row.type.startsWith('audio/')) audio = mediaPath;
			continue;
		}
		if (!row.width || !row.height || !row.type.startsWith('image/')) continue;
		// Only bundled sample portraits have a public path independent of publication state.
		const fixture = /^fixtures\/(photo-[1-9]\.jpg)$/.exec(row.key);
		const src = fixture ? '/themes/art-sunda/' + fixture[1] : mediaPath;
		const photo = { src, width: row.width, height: row.height, alt: row.alt?.trim() || 'Foto pernikahan' };
		switch (row.role) {
			case 'cover': cover = photo; break;
			case 'social': socialImage = src; break;
			case 'gallery': gallery.push(photo); break;
			case 'profile': if (row.partnerId) profiles.set(row.partnerId, photo); break;
			case 'story': if (row.storyId) stories.set(row.storyId, photo); break;
		}
	}
	return { profiles, stories, gallery, cover, audio, socialImage: socialImage ?? cover?.src };
}

async function projectInvitation(
	db: Tx,
	invite: typeof invitations.$inferSelect,
	themeSlug: string,
	version: string,
	settingsRow: unknown,
	guestDisplayName: string,
	preview = false
) {
	let theme;
	try {
		theme = resolveTheme(themeSlug, version);
	} catch (error) {
		if (error instanceof RangeError) return null;
		throw error;
	}
	if (!theme.loadRenderer) return null;
	const settings = theme.settingsSchema.safeParse({ ...(theme.defaults as object), ...(settingsRow as object) });
	if (!settings.success) return null;

	const partners = await db.select().from(invitationPartners)
		.where(eq(invitationPartners.invitationId, invite.id)).orderBy(invitationPartners.position);
	const events = await db.select().from(invitationEvents)
		.where(eq(invitationEvents.invitationId, invite.id)).orderBy(invitationEvents.startsAt, invitationEvents.id);
	const stories = await db.select().from(invitationStories)
		.where(eq(invitationStories.invitationId, invite.id)).orderBy(invitationStories.position);
	const gifts = await db.select({
		type: giftAccounts.type, provider: giftAccounts.provider, accountName: giftAccounts.accountName, accountNumber: giftAccounts.accountNumber
	}).from(giftAccounts).where(and(eq(giftAccounts.invitationId, invite.id), eq(giftAccounts.visible, true)))
		.orderBy(giftAccounts.position);
	const approved = invite.wishesEnabled ? await db.select({
		displayName: wishes.displayName, body: wishes.body
	}).from(wishes).where(and(eq(wishes.invitationId, invite.id), eq(wishes.status, 'approved')))
		.orderBy(desc(wishes.createdAt), desc(wishes.id)).limit(50) : [];
	const media = await publicMedia(db, invite.id);
	const details = editorDetailsSchema.parse(invite.editorDetails);
	const result = invitationSchema.safeParse({
		editorDetails: details,
		slug: invite.slug, title: invite.title, guestDisplayName, cover: media.cover,
		couple: preview ? [1, 2].map(position => {
			const p = partners.find(item => item.position === position);
			return p ? {
				displayName: p.displayName, fullName: p.fullName?.trim() || undefined,
				profile: p.profile?.trim() || undefined, familyText: p.familyText?.trim() || undefined,
				photo: media.profiles.get(p.id)
			} : { displayName: 'Mempelai ' + position };
		}) : partners.map(p => ({
			displayName: p.displayName, fullName: p.fullName?.trim() || undefined,
			profile: p.profile?.trim() || undefined, familyText: p.familyText?.trim() || undefined,
			photo: media.profiles.get(p.id)
		})),
		events: preview && !events.length ? [{
			kind: 'akad', title: 'Contoh acara', startsAt: '2030-01-01T02:00:00.000Z',
			timeZone: 'Asia/Jakarta', venue: 'Nama tempat', address: 'Alamat acara'
		}] : events.map(e => ({
			kind: e.kind, title: e.title, startsAt: e.startsAt.toISOString(), endsAt: e.endsAt?.toISOString(),
			timeZone: e.timeZone, venue: e.venue, address: e.address,
			mapUrl: e.mapUrl ?? undefined, calendarUrl: calendarUrl(e, invite.title)
		})),
		stories: stories.map(s => ({
			title: s.title, body: s.body, occurredOn: s.occurredOn ?? undefined, photo: media.stories.get(s.id)
		})),
		gallery: media.gallery, audio: media.audio, gifts: details.giftEnabled ? gifts : [], closingText: invite.closingText?.trim() || undefined,
		rsvp: { enabled: invite.rsvpEnabled && !isRsvpClosed(details.rsvpDeadline) }, wishes: { enabled: invite.wishesEnabled, approved }
	});
	if (!result.success) return null;
	return { invitation: result.data, themeSlug, version, settings: settings.data, socialImage: media.socialImage };
}

export async function loadPublication(db: NodePgDatabase, slug: string, guestDisplayName: string) {
	if (!slugSchema.safeParse(slug).success) return null;
	// All content and visibility filters must describe the same published revision.
	return db.transaction(async (tx) => {
		const [row] = await tx.select({
			invite: invitations, themeSlug: themes.slug, version: themeVersions.version,
			settings: invitationThemeSettings.settings
		}).from(invitations)
			.innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
			.innerJoin(themes, eq(themes.id, themeVersions.themeId))
			.leftJoin(invitationThemeSettings, and(
				eq(invitationThemeSettings.invitationId, invitations.id),
				eq(invitationThemeSettings.themeVersionId, invitations.themeVersionId)
			)).where(and(
				eq(invitations.slug, slug), eq(invitations.status, 'published'),
				isNull(invitations.deletedAt), eq(themes.enabled, true)
			));
		if (!row) return null;
		return projectInvitation(tx, row.invite, row.themeSlug, row.version, row.settings, guestDisplayName);
	}, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

// Owner-only preview. Same projection and component tree as the public route,
// but readable while the invitation is still a draft.
export async function loadPreview(db: NodePgDatabase, invitationId: string, guestDisplayName: string) {
	return db.transaction(async (tx) => {
		const [row] = await tx.select({
			invite: invitations, themeSlug: themes.slug, version: themeVersions.version,
			settings: invitationThemeSettings.settings
		}).from(invitations)
			.innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
			.innerJoin(themes, eq(themes.id, themeVersions.themeId))
			.leftJoin(invitationThemeSettings, and(
				eq(invitationThemeSettings.invitationId, invitations.id),
				eq(invitationThemeSettings.themeVersionId, invitations.themeVersionId)
			)).where(and(eq(invitations.id, invitationId), isNull(invitations.deletedAt)));
		if (!row) return null;
		return projectInvitation(tx, row.invite, row.themeSlug, row.version, row.settings, guestDisplayName, true);
	}, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
