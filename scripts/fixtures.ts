import { sql } from 'drizzle-orm';
import { statSync } from 'node:fs';
import { hashPassword } from '../src/lib/server/auth/password';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
	giftAccounts,
	guests,
	invitationEvents,
	invitationMedia,
	mediaAssets,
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
		const fixturePassword = await hashPassword('demo-password-123');
		await tx.insert(users).values([
			{ id: fixture.admin, emailNormalized: 'admin-a@example.invalid', passwordHash: fixturePassword },
			{ id: fixture.otherAdmin, emailNormalized: 'admin-b@example.invalid', passwordHash: fixturePassword }
		]).onConflictDoUpdate({ target: users.id, set: { passwordHash: fixturePassword } });
		await tx.insert(workspaces).values([
			{ id: fixture.workspace, name: 'Studio Contoh A' },
			{ id: fixture.otherWorkspace, name: 'Studio Contoh B' }
		]).onConflictDoNothing({ target: workspaces.id });
		await tx.insert(memberships).values([
			{ workspaceId: fixture.workspace, userId: fixture.admin, role: 'admin' },
			{ workspaceId: fixture.otherWorkspace, userId: fixture.otherAdmin, role: 'admin' }
		]).onConflictDoNothing();
		await tx.insert(themes).values({
			id: fixture.theme, slug: 'art-sunda', enabled: true
		}).onConflictDoUpdate({ target: themes.id, set: { enabled: true } });
		await tx.insert(themeVersions).values({
			id: fixture.version, themeId: fixture.theme, version: '1.0.0', selectable: true
		}).onConflictDoUpdate({ target: themeVersions.id, set: { selectable: true } });
		await tx.insert(themes).values({
			id: '8d12b019-88ab-4e27-a5cf-7061f2000001', slug: 'art-sunda-blue', enabled: true
		}).onConflictDoNothing({ target: themes.slug });
		const [blueTheme] = await tx.select({ id: themes.id }).from(themes).where(sql`${themes.slug} = 'art-sunda-blue'`);
		if (blueTheme) await tx.insert(themeVersions).values({
			id: '8d12b019-88ab-4e27-a5cf-7061f2000002', themeId: blueTheme.id, version: '1.0.0', selectable: true
		}).onConflictDoNothing();

		await tx.insert(invitations).values([
			{
				id: fixture.published, workspaceId: fixture.workspace, themeVersionId: fixture.version,
				title: 'Awan dan Embun', slug: 'awan-dan-embun', status: 'published', publishedAt,
				closingText: 'Terima kasih atas kehadiran dan doa restu Anda.',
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
			{ id: id(11), invitationId, position: 1, displayName: 'Awan', fullName:'Awan Pradipta', familyText:'Putra Bapak Surya dan Ibu Ningsih' },
			{ id: id(12), invitationId, position: 2, displayName: 'Embun', fullName:'Embun Kirana', familyText:'Putri Bapak Damar dan Ibu Ratih' }
		]).onConflictDoUpdate({ target: invitationPartners.id, set: {
			fullName: sql`excluded.full_name`, familyText: sql`excluded.family_text`
		} });
		await tx.insert(invitationEvents).values([
			{
				id: id(13), invitationId, kind: 'akad', title: 'Akad Nikah',
				startsAt: new Date('2032-06-12T09:00:00+07:00'), timeZone: 'Asia/Jakarta',
				venue: 'Pendopo Contoh', address: 'Jalan Fiktif 1, Bandung',
				mapUrl: 'https://www.google.com/maps/search/?api=1&query=Bandung'
			},
			{
				id: id(14), invitationId, kind: 'resepsi', title: 'Resepsi',
				startsAt: new Date('2032-06-19T18:00:00+08:00'), timeZone: 'Asia/Makassar',
				venue: 'Taman Contoh', address: 'Jalan Fiktif 2, Makassar',
				mapUrl: 'https://www.google.com/maps/search/?api=1&query=Makassar'
			}
		]).onConflictDoUpdate({ target: invitationEvents.id, set: { mapUrl: sql`excluded.map_url` } });
		await tx.insert(invitationStories).values({
			id: id(15), invitationId, position: 1, title: 'Pertemuan pertama',
			body: 'Kami berkenalan di sebuah pameran buku.', occurredOn: '2025-02-10'
		}).onConflictDoNothing({ target: invitationStories.id });
		await tx.insert(giftAccounts).values({
			id: id(16), invitationId, position: 1, provider: 'Bank Contoh',
			accountName: 'Rekening Fiktif', accountNumber: '0000000000', visible: true
		}).onConflictDoUpdate({ target: giftAccounts.id, set: { visible: true } });
		const photos = Array.from({length:9}, (_, index) => {
			const file = 'photo-' + (index + 1) + '.jpg';
			return {
				id: id(30 + index), invitationId, objectKey:'fixtures/' + file,
				mimeType:'image/jpeg', status:'ready' as const, width:412, height:412,
				sizeBytes:statSync('static/themes/art-sunda/' + file).size
			};
		});
		await tx.insert(mediaAssets).values(photos).onConflictDoNothing({target:mediaAssets.id});
		await tx.insert(invitationMedia).values([
			...photos.map((photo, i) => ({
				id:id(40+i), invitationId, assetId:photo.id, role:'gallery' as const,
				position:i, altText:'Galeri Awan dan Embun ' + (i+1)
			})),
			{ id:id(50), invitationId, assetId:id(30), role:'cover', position:0, altText:'Awan dan Embun' },
			{ id:id(51), invitationId, assetId:id(32), role:'profile', position:1, partnerId:id(11), altText:'Awan' },
			{ id:id(52), invitationId, assetId:id(31), role:'profile', position:2, partnerId:id(12), altText:'Embun' },
			{ id:id(53), invitationId, assetId:id(33), role:'story', position:1, storyId:id(15), altText:'Pertemuan Awan dan Embun' }
		]).onConflictDoNothing({target:invitationMedia.id});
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
