import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
	giftAccounts,
	guests,
	invitationEvents,
	invitationPartners,
	invitations,
	invitationStories,
	memberships,
	themes,
	themeVersions,
	users,
	wishes,
	workspaces
} from '../src/lib/server/db/schema';

function id(index: number) {
	return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

export const fixture = {
	admin: id(1),
	otherAdmin: id(2),
	workspace: id(3),
	otherWorkspace: id(4),
	theme: id(5),
	version: id(6),
	published: id(7),
	draft: id(8),
	archived: id(9),
	guest: id(10)
} as const;

const publishedAt = new Date('2026-01-01T00:00:00Z');

// The CLI validates the local connection URL before opening a pool.
export async function seed(db: NodePgDatabase) {
	await db.transaction(async (tx) => {
		const { rows } = await tx.execute(sql`select current_database() as name`);
		if (!['wedding_dev', 'wedding_test'].includes(String(rows[0]?.name))) {
			throw new Error('Basis data tidak diizinkan untuk data contoh.');
		}

		// Deliberately unusable password hashes. These accounts cannot sign in.
		await tx.insert(users).values([
			{ id: fixture.admin, emailNormalized: 'admin-a@example.invalid', passwordHash: '!' },
			{ id: fixture.otherAdmin, emailNormalized: 'admin-b@example.invalid', passwordHash: '!' }
		]).onConflictDoNothing({ target: users.id });
		await tx.insert(workspaces).values([
			{ id: fixture.workspace, name: 'Studio Contoh A' },
			{ id: fixture.otherWorkspace, name: 'Studio Contoh B' }
		]).onConflictDoNothing({ target: workspaces.id });
		await tx.insert(memberships).values([
			{ workspaceId: fixture.workspace, userId: fixture.admin, role: 'admin' },
			{ workspaceId: fixture.otherWorkspace, userId: fixture.otherAdmin, role: 'admin' }
		]).onConflictDoNothing();
		await tx.insert(themes).values({
			id: fixture.theme, slug: 'art-sunda', enabled: false
		}).onConflictDoNothing({ target: themes.id });
		await tx.insert(themeVersions).values({
			id: fixture.version, themeId: fixture.theme, version: '1.0.0', selectable: false
		}).onConflictDoNothing({ target: themeVersions.id });

		await tx.insert(invitations).values([
			{
				id: fixture.published, workspaceId: fixture.workspace, themeVersionId: fixture.version,
				title: 'Awan dan Embun', slug: 'awan-dan-embun', status: 'published', publishedAt,
				rsvpEnabled: true, wishesEnabled: true
			},
			{
				id: fixture.draft, workspaceId: fixture.otherWorkspace, themeVersionId: fixture.version,
				title: 'Langit dan Mentari', slug: 'langit-dan-mentari', status: 'draft'
			},
			{
				id: fixture.archived, workspaceId: fixture.workspace, themeVersionId: fixture.version,
				title: 'Contoh Arsip', slug: 'contoh-arsip', status: 'draft', deletedAt: publishedAt
			}
		]).onConflictDoNothing({ target: invitations.id });
		const invitationId = fixture.published;
		await tx.insert(invitationPartners).values([
			{ id: id(11), invitationId, position: 1, displayName: 'Awan' },
			{ id: id(12), invitationId, position: 2, displayName: 'Embun' }
		]).onConflictDoNothing({ target: invitationPartners.id });
		await tx.insert(invitationEvents).values([
			{
				id: id(13), invitationId, kind: 'akad', title: 'Akad Nikah',
				startsAt: new Date('2032-06-12T09:00:00+07:00'), timeZone: 'Asia/Jakarta',
				venue: 'Pendopo Contoh', address: 'Jalan Fiktif 1, Bandung'
			},
			{
				id: id(14), invitationId, kind: 'resepsi', title: 'Resepsi',
				startsAt: new Date('2032-06-19T18:00:00+08:00'), timeZone: 'Asia/Makassar',
				venue: 'Taman Contoh', address: 'Jalan Fiktif 2, Makassar'
			}
		]).onConflictDoNothing({ target: invitationEvents.id });
		await tx.insert(invitationStories).values({
			id: id(15), invitationId, position: 1, title: 'Pertemuan pertama',
			body: 'Kami berkenalan di sebuah pameran buku.', occurredOn: '2025-02-10'
		}).onConflictDoNothing({ target: invitationStories.id });
		await tx.insert(giftAccounts).values({
			id: id(16), invitationId, position: 1, provider: 'Bank Contoh',
			accountName: 'Rekening Fiktif', accountNumber: '0000000000', visible: false
		}).onConflictDoNothing({ target: giftAccounts.id });
		await tx.insert(guests).values({
			id: fixture.guest, invitationId, displayName: 'Tamu Contoh', maxAttendees: 2,
			tokenHash: '0'.repeat(64), revokedAt: publishedAt
		}).onConflictDoNothing({ target: guests.id });
		const moderated = { moderatedBy: fixture.admin, moderatedAt: publishedAt };
		await tx.insert(wishes).values([
			{ id: id(17), invitationId, displayName: 'Tamu A', body: 'Selamat!', status: 'pending' },
			{ id: id(18), invitationId, displayName: 'Tamu B', body: 'Semoga berbahagia!', status: 'approved', ...moderated },
			{ id: id(19), invitationId, displayName: 'Tamu C', body: 'Pesan uji', status: 'rejected', ...moderated }
		]).onConflictDoNothing({ target: wishes.id });
	});
}
