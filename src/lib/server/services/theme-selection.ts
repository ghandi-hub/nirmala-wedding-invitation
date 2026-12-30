import { and, eq, exists, gt, isNull, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { slugSchema } from '../../domain/invitations';
import { unsupportedFeatures, type ThemeFeature } from '../../themes/contract';
import { resolveTheme } from '../../themes/registry';
import {
	giftAccounts, invitationEvents, invitationMedia, invitations, invitationStories,
	invitationThemeSettings, memberships, sessions, themes, themeVersions, users
} from '../db/schema';

const selection = z.strictObject({
	workspaceId: z.uuid(),
	invitationId: z.uuid(),
	revision: z.int().positive(),
	slug: slugSchema,
	version: z.string().max(64).regex(/^\d+\.\d+\.\d+$/),
	confirmedUnsupported: z.array(z.string().max(32)).max(7).default([])
});

type Result =
	| { ok: true; revision: number }
	| { ok: false; status: 400 | 403 | 404 | 409 | 422; message: string; unsupported?: ThemeFeature[] };

// Only the server-side session layer supplies the token hash, never the editor payload.
export async function selectTheme(
	db: NodePgDatabase,
	sessionTokenHash: string,
	input: unknown
): Promise<Result> {
	const parsed = selection.safeParse(input);
	if (!parsed.success) return { ok: false, status: 400, message: 'Pilihan tema tidak valid.' };
	const { workspaceId, invitationId, revision, slug, version, confirmedUnsupported } = parsed.data;
	const unavailable = { ok: false, status: 422, message: 'Versi tema tidak tersedia.' } as const;
	let manifest;
	try {
		manifest = resolveTheme(slug, version);
	} catch (error) {
		if (error instanceof RangeError) return unavailable;
		throw error;
	}
	if (!manifest.loadRenderer || !manifest.previewAsset) return unavailable;

	return db.transaction(async (tx): Promise<Result> => {
		const [member] = await tx.select({ role: memberships.role }).from(sessions)
			.innerJoin(users, eq(sessions.userId, users.id))
			.innerJoin(memberships, eq(users.id, memberships.userId))
			.where(and(
				eq(sessions.tokenHash, sessionTokenHash), isNull(sessions.revokedAt),
				gt(sessions.expiresAt, sql`clock_timestamp()`), isNull(users.disabledAt),
				eq(memberships.workspaceId, workspaceId)
			)).for('share');
		if (!member) return { ok: false, status: 403, message: 'Akses ditolak.' };

		const scope = and(eq(invitations.id, invitationId), eq(invitations.workspaceId, workspaceId),
			isNull(invitations.deletedAt));
		const [invite] = await tx.select().from(invitations).where(scope).for('update');
		if (!invite) return { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
		if (invite.revision !== revision) {
			return { ok: false, status: 409, message: 'Undangan telah berubah. Muat ulang editor.' };
		}

		const [target] = await tx.select({ id: themeVersions.id }).from(themeVersions)
			.innerJoin(themes, eq(themes.id, themeVersions.themeId))
			.where(and(eq(themes.slug, slug), eq(themeVersions.version, version),
				eq(themes.enabled, true), eq(themeVersions.selectable, true))).for('share');
		if (!target) return unavailable;

		const [saved] = await tx.select().from(invitationThemeSettings).where(and(
			eq(invitationThemeSettings.invitationId, invitationId),
			eq(invitationThemeSettings.themeVersionId, target.id)
		));
		if (!manifest.settingsSchema.safeParse(saved?.settings ?? manifest.defaults).success) {
			return { ok: false, status: 422, message: 'Pengaturan tema tersimpan tidak valid.' };
		}
		if (invite.themeVersionId === target.id) return { ok: true, revision };

		const media = (role: 'audio' | 'gallery') => exists(tx.select().from(invitationMedia)
			.where(and(eq(invitationMedia.invitationId, invitationId), eq(invitationMedia.role, role))));
		const [content] = await tx.select({
			audio: media('audio'),
			gallery: media('gallery'),
			countdown: exists(tx.select().from(invitationEvents).where(eq(invitationEvents.invitationId, invitationId))),
			stories: exists(tx.select().from(invitationStories).where(eq(invitationStories.invitationId, invitationId))),
			gifts: exists(tx.select().from(giftAccounts).where(and(
				eq(giftAccounts.invitationId, invitationId), eq(giftAccounts.visible, true)
			))),
			rsvp: invitations.rsvpEnabled,
			wishes: invitations.wishesEnabled
		}).from(invitations).where(scope);
		if (!content) throw new Error('Locked invitation unavailable');
		const active = (Object.keys(content) as ThemeFeature[]).filter((key) => content[key]);
		const unsupported = unsupportedFeatures(manifest, active);
		if (unsupported.length !== confirmedUnsupported.length ||
			unsupported.some((feature) => !confirmedUnsupported.includes(feature))) {
			return { ok: false, status: 409, unsupported,
				message: 'Konfirmasikan fitur yang tidak tampil pada tema tujuan. Data tetap tersimpan.' };
		}

		// Settings stay keyed by invitation and version. Never rewrite content or publish implicitly.
		await tx.update(invitations).set({ themeVersionId: target.id, revision: revision + 1 }).where(scope);
		return { ok: true, revision: revision + 1 };
	});
}
