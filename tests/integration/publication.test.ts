import { eq, TransactionRollbackError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { fixture, seed } from '../../scripts/fixtures';
import {
	giftAccounts, invitationThemeSettings, mediaAssets, themes, themeVersions
} from '../../src/lib/server/db/schema';
import { loadPublication } from '../../src/lib/server/services/publication';

const connectionString = process.env.TEST_DATABASE_URL;
const url = URL.parse(connectionString ?? '');
if (!url || !['postgresql:', 'postgres:'].includes(url.protocol) ||
	!['127.0.0.1', 'localhost'].includes(url.hostname) || url.search || url.pathname !== '/wedding_test') {
	throw Error('Database uji lokal wajib diisi.');
}
const pool = new Pool({ connectionString, max: 1 });
const db = drizzle(pool);
const slug = 'awan-dan-embun';
beforeAll(() => seed(db));
afterAll(() => pool.end());

it('projects only approved public data and ordered ready photos', async () => {
	const data = await loadPublication(db, slug, 'Tamu Fiktif');
	expect(data?.invitation).toMatchObject({
		guestDisplayName: 'Tamu Fiktif',
		couple: [{ photo: { src: '/themes/art-sunda/photo-3.jpg' } }, { photo: { src: '/themes/art-sunda/photo-2.jpg' } }],
		stories: [{ photo: { src: '/themes/art-sunda/photo-4.jpg' } }],
		wishes: { approved: [{ displayName: 'Tamu B', body: 'Semoga berbahagia!' }] }
	});
	expect(data?.socialImage).toBe('/themes/art-sunda/photo-1.jpg');
	expect(data?.invitation.gallery).toHaveLength(9);
	expect(data?.invitation.gifts).toHaveLength(1);
	expect(JSON.stringify(data)).not.toMatch(/tokenHash|workspaceId|invitationId|objectKey|Tamu A|Tamu C/);
	const calendar = new URL(data!.invitation.events[1]!.calendarUrl!);
	expect(calendar.searchParams.get('dates')).toMatch(/^20320619T100000Z\//);
	expect(calendar.searchParams.get('ctz')).toBe('Asia/Makassar');
});

it('does not disclose drafts, archived content or malformed slugs', async () => {
	for (const hidden of ['langit-dan-mentari', 'contoh-arsip', 'missing', '../awan-dan-embun']) {
		expect(await loadPublication(db, hidden, 'Tamu')).toBeNull();
	}
});

it('keeps existing themes renderable while filtering pending media and private gifts', async () => {
	await expect(db.transaction(async tx => {
		await tx.update(themeVersions).set({ selectable: false }).where(eq(themeVersions.id, fixture.version));
		await tx.update(giftAccounts).set({ visible: false }).where(eq(giftAccounts.invitationId, fixture.published));
		await tx.update(mediaAssets).set({ status: 'pending' }).where(eq(mediaAssets.invitationId, fixture.published));
		const data = await loadPublication(tx, slug, 'Tamu');
		expect(data?.invitation).toMatchObject({ gallery: [], gifts: [] });
		expect(data?.socialImage).toBeUndefined();
		expect(data?.invitation.cover).toBeUndefined();
		tx.rollback();
	})).rejects.toBeInstanceOf(TransactionRollbackError);
});

it('fails closed for a disabled theme or invalid theme settings', async () => {
	await expect(db.transaction(async tx => {
		await tx.update(themes).set({ enabled: false }).where(eq(themes.id, fixture.theme));
		expect(await loadPublication(tx, slug, 'Tamu')).toBeNull();
		await tx.update(themes).set({ enabled: true }).where(eq(themes.id, fixture.theme));
		await tx.insert(invitationThemeSettings).values({
			invitationId: fixture.published, themeVersionId: fixture.version,
			settings: { accentColor: 'url(https://example.invalid)' }
		});
		expect(await loadPublication(tx, slug, 'Tamu')).toBeNull();
		tx.rollback();
	})).rejects.toBeInstanceOf(TransactionRollbackError);
});
