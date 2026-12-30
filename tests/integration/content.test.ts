import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
	giftAccounts, invitationEvents, invitationPartners, invitations, invitationStories,
	memberships, users, workspaces
} from '../../src/lib/server/db/schema';
import {
	createEvent, createStory, deleteEvent, deleteGift, deleteStory, upsertGift, upsertPartner
} from '../../src/lib/server/services/content';
import { fixture, seed } from '../../scripts/fixtures';
import { publishInvitation, unpublishInvitation } from '../../src/lib/server/services/lifecycle';
import { loadPreview, loadPublication } from '../../src/lib/server/services/publication';

const connectionString = process.env.TEST_DATABASE_URL;
const target = URL.parse(connectionString ?? '');
if (!target || !['postgres:', 'postgresql:'].includes(target.protocol) ||
	!['localhost', '127.0.0.1'].includes(target.hostname) ||
	target.pathname !== '/wedding_test' || target.search || target.hash) {
	throw new Error('Gunakan hanya database lokal wedding_test.');
}

const pool = new Pool({ connectionString, max: 3 });
const db = drizzle(pool);
const workspaceA = randomUUID();
const workspaceB = randomUUID();
const userA = randomUUID();
const userB = randomUUID();
const invitationA = randomUUID();
const invitationB = randomUUID();
const slugA = 'editor-test-a-' + invitationA;
const slugB = 'editor-test-b-' + invitationB;

beforeAll(async () => {
	await seed(db);
	await db.transaction(async (tx) => {
		await tx.insert(users).values([
			{ id: userA, emailNormalized: 'editor-a-' + userA + '@example.invalid', passwordHash: 'unused' },
			{ id: userB, emailNormalized: 'editor-b-' + userB + '@example.invalid', passwordHash: 'unused' }
		]);
		await tx.insert(workspaces).values([
			{ id: workspaceA, name: 'Editor Suite A' },
			{ id: workspaceB, name: 'Editor Suite B' }
		]);
		await tx.insert(memberships).values([
			{ workspaceId: workspaceA, userId: userA, role: 'owner' },
			{ workspaceId: workspaceB, userId: userB, role: 'owner' }
		]);
		await tx.insert(invitations).values([
			{ id: invitationA, workspaceId: workspaceA, themeVersionId: fixture.version, slug: slugA, title: 'Editor Suite A', status: 'draft' },
			{ id: invitationB, workspaceId: workspaceB, themeVersionId: fixture.version, slug: slugB, title: 'Editor Suite B', status: 'draft' }
		]);
	});
});

afterAll(async () => {
	try {
		await db.transaction(async (tx) => {
			await tx.delete(giftAccounts).where(eq(giftAccounts.invitationId, invitationA));
			await tx.delete(invitationStories).where(eq(invitationStories.invitationId, invitationA));
			await tx.delete(invitationEvents).where(eq(invitationEvents.invitationId, invitationA));
			await tx.delete(invitationPartners).where(eq(invitationPartners.invitationId, invitationA));
			await tx.delete(invitations).where(eq(invitations.workspaceId, workspaceA));
				await tx.delete(invitations).where(eq(invitations.workspaceId, workspaceB));
			await tx.delete(memberships).where(eq(memberships.workspaceId, workspaceA));
			await tx.delete(memberships).where(eq(memberships.workspaceId, workspaceB));
			await tx.delete(workspaces).where(eq(workspaces.id, workspaceA));
			await tx.delete(workspaces).where(eq(workspaces.id, workspaceB));
			await tx.delete(users).where(eq(users.id, userA));
			await tx.delete(users).where(eq(users.id, userB));
		});
	} finally {
		await pool.end();
	}
});

it('publishing requires partners, an event and a live theme', async () => {
	// Nothing set yet -> 422.
	expect(await publishInvitation(db, userA, invitationA)).toMatchObject({ ok: false, status: 422 });
	expect(await upsertPartner(db, userA, invitationA, { position: 1, displayName: 'Awan', fullName: 'Awan P' })).toEqual({ ok: true });
	expect(await publishInvitation(db, userA, invitationA)).toMatchObject({ ok: false, status: 422 });
	expect(await upsertPartner(db, userA, invitationA, { position: 2, displayName: 'Embun' })).toEqual({ ok: true });
	expect(await publishInvitation(db, userA, invitationA)).toMatchObject({ ok: false, status: 422 });
	expect(await createEvent(db, userA, invitationA, {
		kind: 'akad', title: 'Akad Nikah', startsAt: '2032-06-12T09:00:00+07:00',
		timeZone: 'Asia/Jakarta', venue: 'Pendopo', address: 'Jalan Fiktif 1'
	})).toEqual({ ok: true });
	const published = await publishInvitation(db, userA, invitationA);
	expect(published).toMatchObject({ ok: true });
	// Draft is readable through the owner preview even before it is published.
	expect(await loadPreview(db, invitationA, 'Pratinjau')).toMatchObject({
		invitation: { title: 'Editor Suite A', couple: [{ displayName: 'Awan' }, { displayName: 'Embun' }] }
	});
	// Unpublish hides it publicly again.
	expect(await unpublishInvitation(db, userA, invitationA)).toMatchObject({ ok: true });
	expect(await loadPublication(db, slugA, 'Tamu')).toBeNull();
});

it('creates, updates and deletes events, stories and gifts with validation', async () => {
	// Event validation: end must follow start, https-only map URL, known timezone.
	for (const bad of [
		{ kind: 'akad', title: 'X', startsAt: '2032-06-12T09:00:00+07:00', endsAt: '2032-06-12T08:00:00+07:00', timeZone: 'Asia/Jakarta', venue: 'V', address: 'A' },
		{ kind: 'akad', title: 'X', startsAt: '2032-06-12T09:00:00+07:00', timeZone: 'Mars/Olympus', venue: 'V', address: 'A' },
		{ kind: 'akad', title: 'X', startsAt: '2032-06-12T09:00:00+07:00', timeZone: 'Asia/Jakarta', venue: 'V', address: 'A', mapUrl: 'http://insecure.example' },
		{ kind: 'party', title: 'X', startsAt: '2032-06-12T09:00:00+07:00', timeZone: 'Asia/Jakarta', venue: 'V', address: 'A' }
	]) {
		expect(await createEvent(db, userA, invitationA, bad)).toMatchObject({ ok: false, status: 400 });
	}
	expect(await createEvent(db, userA, invitationA, {
		kind: 'resepsi', title: 'Resepsi Malam', startsAt: '2032-06-19T18:00:00+08:00',
		endsAt: '2032-06-19T21:00:00+08:00', timeZone: 'Asia/Makassar', venue: 'Taman',
		address: 'Jalan Fiktif 2', mapUrl: 'https://maps.google.com/?q=Fiktif'
	})).toEqual({ ok: true });
	const events = await db.select().from(invitationEvents).where(eq(invitationEvents.invitationId, invitationA));
	expect(events.some((e) => e.title === 'Resepsi Malam')).toBe(true);
	expect(await deleteEvent(db, userA, invitationA, events.find((e) => e.title === 'Resepsi Malam')!.id)).toEqual({ ok: true });

	// Story CRUD.
	expect(await createStory(db, userA, invitationA, { title: ' ', body: 'x' })).toMatchObject({ ok: false, status: 400 });
	expect(await createStory(db, userA, invitationA, { title: 'Awal', body: 'Kami bertemu.', occurredOn: '2025-02-10' })).toEqual({ ok: true });
	const stories = await db.select().from(invitationStories).where(eq(invitationStories.invitationId, invitationA));
	expect(stories).toHaveLength(1);
	expect(await deleteStory(db, userA, invitationA, stories[0]!.id)).toEqual({ ok: true });

	// Gift upsert keyed by position, numbers kept as text.
	expect(await upsertGift(db, userA, invitationA, { position: 1, provider: 'Bank Contoh', accountName: 'Rekening', accountNumber: '0001234', visible: true })).toEqual({ ok: true });
	expect(await upsertGift(db, userA, invitationA, { position: 1, provider: 'Bank Contoh', accountName: 'Rekening', accountNumber: '0009999', visible: false })).toEqual({ ok: true });
	const gifts = await db.select().from(giftAccounts).where(eq(giftAccounts.invitationId, invitationA));
	expect(gifts).toHaveLength(1);
	expect(gifts[0]).toMatchObject({ accountNumber: '0009999', visible: false });
	expect(await upsertGift(db, userA, invitationA, { position: 1, provider: 'Bank', accountName: 'N', accountNumber: 'abc$', visible: true })).toMatchObject({ ok: false, status: 400 });
	expect(await deleteGift(db, userA, invitationA, gifts[0]!.id)).toEqual({ ok: true });
});

it('denies every content mutation from another workspace', async () => {
	expect(await upsertPartner(db, userB, invitationA, { position: 1, displayName: 'Penyerbu' })).toMatchObject({ ok: false, status: 404 });
	expect(await createEvent(db, userB, invitationA, {
		kind: 'akad', title: 'X', startsAt: '2032-06-12T09:00:00+07:00',
		timeZone: 'Asia/Jakarta', venue: 'V', address: 'A'
	})).toMatchObject({ ok: false, status: 404 });
	expect(await createStory(db, userB, invitationA, { title: 'X', body: 'Y' })).toMatchObject({ ok: false, status: 404 });
	expect(await upsertGift(db, userB, invitationA, { position: 1, provider: 'P', accountName: 'N', accountNumber: '123', visible: true })).toMatchObject({ ok: false, status: 404 });
	expect(await publishInvitation(db, userB, invitationA)).toMatchObject({ ok: false, status: 403 });
	// Nothing from the foreign attempts landed.
	const partners = await db.select().from(invitationPartners).where(eq(invitationPartners.invitationId, invitationA));
	expect(partners.some((p) => p.displayName === 'Penyerbu')).toBe(false);
	const stories = await db.select().from(invitationStories).where(eq(invitationStories.invitationId, invitationA));
	expect(stories).toHaveLength(0);
});
