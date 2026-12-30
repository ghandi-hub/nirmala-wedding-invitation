import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
	invitationEvents, invitationPartners, invitations, memberships, themes, themeVersions, users
} from '../db/schema';

export type LifecycleResult =
	| { ok: true; revision: number }
	| { ok: false; status: 400 | 403 | 404 | 409 | 422; message: string };

// Draft -> published, transactional. Content readiness is checked under the row lock
// so a concurrent content edit cannot slip past the checks.
export async function publishInvitation(
	db: NodePgDatabase, userId: string, invitationId: string, expectedRevision?: number
): Promise<LifecycleResult> {
	return db.transaction(async (tx): Promise<LifecycleResult> => {
		const [invite] = await tx.select().from(invitations)
			.where(and(eq(invitations.id, invitationId), isNull(invitations.deletedAt))).for('update');
		if (!invite) return { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
		const [member] = await tx.select({ role: memberships.role }).from(memberships)
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(memberships.userId, userId), eq(memberships.workspaceId, invite.workspaceId),
				isNull(users.disabledAt)));
		if (!member) return { ok: false, status: 403, message: 'Akses ditolak.' };
		if (expectedRevision !== undefined && invite.revision !== expectedRevision) {
			return { ok: false, status: 409, message: 'Undangan telah berubah. Muat ulang editor.' };
		}
		const partners = await tx.select({ id: invitationPartners.id }).from(invitationPartners)
			.where(eq(invitationPartners.invitationId, invite.id));
		if (partners.length < 2) return { ok: false, status: 422, message: 'Minimal 2 mitra (pasangan) harus ada sebelum terbit.' };
		const hasEvent = await tx.select({ id: invitationEvents.id }).from(invitationEvents)
			.where(eq(invitationEvents.invitationId, invite.id)).limit(1);
		if (hasEvent.length === 0) return { ok: false, status: 422, message: 'Minimal satu acara harus ada sebelum terbit.' };
		const theme = await tx.select({ id: themeVersions.id }).from(themeVersions)
			.innerJoin(themes, eq(themes.id, themeVersions.themeId))
			.where(and(eq(themeVersions.id, invite.themeVersionId), eq(themes.enabled, true))).limit(1);
		if (theme.length === 0) return { ok: false, status: 422, message: 'Tema yang dipilih tidak tersedia.' };
		const revision = invite.revision + 1;
		await tx.update(invitations)
			.set({ status: 'published', publishedAt: new Date(), revision, updatedAt: new Date() })
			.where(eq(invitations.id, invite.id));
		return { ok: true, revision };
	});
}

export async function unpublishInvitation(
	db: NodePgDatabase, userId: string, invitationId: string, expectedRevision?: number
): Promise<LifecycleResult> {
	return db.transaction(async (tx): Promise<LifecycleResult> => {
		const [invite] = await tx.select().from(invitations)
			.where(and(eq(invitations.id, invitationId), isNull(invitations.deletedAt))).for('update');
		if (!invite) return { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
		const [member] = await tx.select({ role: memberships.role }).from(memberships)
			.innerJoin(users, eq(users.id, memberships.userId))
			.where(and(eq(memberships.userId, userId), eq(memberships.workspaceId, invite.workspaceId),
				isNull(users.disabledAt)));
		if (!member) return { ok: false, status: 403, message: 'Akses ditolak.' };
		if (expectedRevision !== undefined && invite.revision !== expectedRevision) {
			return { ok: false, status: 409, message: 'Undangan telah berubah. Muat ulang editor.' };
		}
		const revision = invite.revision + 1;
		await tx.update(invitations)
			.set({ status: 'draft', publishedAt: null, revision, updatedAt: new Date() })
			.where(eq(invitations.id, invite.id));
		return { ok: true, revision };
	});
}
