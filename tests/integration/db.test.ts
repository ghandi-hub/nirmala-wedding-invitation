import { eq, TransactionRollbackError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { fixture, seed } from '../../scripts/fixtures';
import { invitationEvents, invitations, rsvps, users } from '../../src/lib/server/db/schema';
import {
	findMemberInvitation,
	findPublishedSummary
} from '../../src/lib/server/repositories/invitations';

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) throw new Error('TEST_DATABASE_URL wajib diisi.');
const target = new URL(connectionString);
if (
	!['postgres:', 'postgresql:'].includes(target.protocol) ||
	!['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
	target.pathname !== '/wedding_test' || target.search
) {
	throw new Error('Gunakan PostgreSQL wedding_test lokal tanpa parameter URL.');
}
const pool = new Pool({ connectionString, max: 2 });
const db = drizzle(pool);

beforeAll(async () => {
	await seed(db);
	await seed(db);
});

afterAll(async () => {
	await pool.end();
});

it('exposes only the published summary', async () => {
	expect(await findPublishedSummary(db, 'awan-dan-embun')).toEqual({
		title: 'Awan dan Embun', slug: 'awan-dan-embun'
	});
	for (const slug of ['langit-dan-mentari', 'contoh-arsip', 'tidak-ada']) {
		expect(await findPublishedSummary(db, slug)).toBeNull();
	}
});

it('requires membership in the actual workspace even with known IDs', async () => {
	const { admin, workspace, published, archived, otherAdmin, otherWorkspace, draft } = fixture;
	expect(await findMemberInvitation(db, otherAdmin, otherWorkspace, draft)).toMatchObject({
		status: 'draft'
	});
	expect(await findMemberInvitation(db, admin, workspace, published)).toMatchObject({
		status: 'published'
	});
	expect(await findMemberInvitation(db, admin, workspace, draft)).toBeNull();
	expect(await findMemberInvitation(db, admin, otherWorkspace, draft)).toBeNull();
	expect(await findMemberInvitation(db, otherAdmin, workspace, published)).toBeNull();
	expect(await findMemberInvitation(db, admin, workspace, archived)).toBeNull();
});

it('preserves the two event instants and their IANA zones across repeated seeds', async () => {
	const events = await db.select().from(invitationEvents)
		.where(eq(invitationEvents.invitationId, fixture.published))
		.orderBy(invitationEvents.startsAt);
	expect(events.map((event) => [event.startsAt.toISOString(), event.timeZone])).toEqual([
		['2032-06-12T02:00:00.000Z', 'Asia/Jakarta'],
		['2032-06-19T10:00:00.000Z', 'Asia/Makassar']
	]);
});

it('denies a disabled member even when the membership still exists', async () => {
	await expect(db.transaction(async (tx) => {
		await tx.update(users).set({ disabledAt: new Date() }).where(eq(users.id, fixture.admin));
		expect(await findMemberInvitation(tx, fixture.admin, fixture.workspace, fixture.published)).toBeNull();
		tx.rollback();
	})).rejects.toBeInstanceOf(TransactionRollbackError);
});

it('rejects an invalid slug even if application validation is bypassed', async () => {
	await expect(db.transaction(async (tx) => {
		await tx.update(invitations).set({ slug: 'dua--pemisah' }).where(eq(invitations.id, fixture.draft));
		throw new Error('Missing slug constraint');
	})).rejects.toMatchObject({ cause: { code: '23514' } });
});

it('rejects a guest from another invitation and rolls back the enclosing edit', async () => {
	await expect(db.transaction(async (tx) => {
		await tx.update(invitations).set({ title: 'Uji rollback' }).where(eq(invitations.id, fixture.published));
		await tx.insert(rsvps).values({
			invitationId: fixture.draft, guestId: fixture.guest, attending: true, attendeeCount: 1
		});
		throw new Error('Missing composite foreign key');
	})).rejects.toMatchObject({ cause: { code: '23503' } });
	expect(await findPublishedSummary(db, 'awan-dan-embun')).toMatchObject({ title: 'Awan dan Embun' });
});

it('enforces a unique response per guest and invitation', async () => {
	const response = {
		invitationId: fixture.published, guestId: fixture.guest, attending: true, attendeeCount: 1
	};
	await expect(db.transaction(async (tx) => {
		await tx.insert(rsvps).values([response, response]);
		throw new Error('Missing RSVP uniqueness');
	})).rejects.toMatchObject({ cause: { code: '23505' } });
});

it('rejects a published state without a publication time', async () => {
	await expect(db.transaction(async (tx) => {
		await tx.update(invitations).set({ status: 'published' }).where(eq(invitations.id, fixture.draft));
		throw new Error('Missing publication constraint');
	})).rejects.toMatchObject({ cause: { code: '23514' } });
});
