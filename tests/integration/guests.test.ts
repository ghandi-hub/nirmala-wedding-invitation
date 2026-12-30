import { createHash, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
	guests, invitations, memberships, rsvpRequests, rsvps, themes, themeVersions, users, workspaces
} from '../../src/lib/server/db/schema';
import { createGuest, regenerateGuest, revokeGuest } from '../../src/lib/server/services/guests';
import { guestAccess, submitRsvp } from '../../src/lib/server/services/responses';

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
const themeId = randomUUID();
const themeVersionId = randomUUID();
const invitationA = randomUUID();
const invitationB = randomUUID();
const slugA = 'guest-test-a-' + invitationA;

beforeAll(async () => {
	await db.transaction(async (tx) => {
		await tx.insert(users).values([
			{ id: userA, emailNormalized: 'owner-a-' + userA + '@example.invalid', passwordHash: 'unused' },
			{ id: userB, emailNormalized: 'owner-b-' + userB + '@example.invalid', passwordHash: 'unused' }
		]);
		await tx.insert(workspaces).values([
			{ id: workspaceA, name: 'Guest Suite A' },
			{ id: workspaceB, name: 'Guest Suite B' }
		]);
		await tx.insert(memberships).values([
			{ workspaceId: workspaceA, userId: userA, role: 'owner' },
			{ workspaceId: workspaceB, userId: userB, role: 'owner' }
		]);
		await tx.insert(themes).values({ id: themeId, slug: slugA, enabled: true });
		await tx.insert(themeVersions).values({ id: themeVersionId, themeId, version: '1.0.0' });
		await tx.insert(invitations).values([
			{
				id: invitationA, workspaceId: workspaceA, themeVersionId,
				slug: slugA, title: 'Guest Suite A', status: 'published',
				publishedAt: new Date(), rsvpEnabled: true, wishesEnabled: true
			},
			{
				id: invitationB, workspaceId: workspaceB, themeVersionId,
				slug: 'guest-test-b-' + invitationB, title: 'Guest Suite B', status: 'published',
				publishedAt: new Date(), rsvpEnabled: true, wishesEnabled: true
			}
		]);
	});
});

afterAll(async () => {
	try {
		await db.transaction(async (tx) => {
			await tx.delete(rsvpRequests).where(eq(rsvpRequests.invitationId, invitationA));
			await tx.delete(rsvpRequests).where(eq(rsvpRequests.invitationId, invitationB));
			await tx.delete(rsvps).where(eq(rsvps.invitationId, invitationA));
			await tx.delete(rsvps).where(eq(rsvps.invitationId, invitationB));
			await tx.delete(guests).where(eq(guests.invitationId, invitationA));
			await tx.delete(guests).where(eq(guests.invitationId, invitationB));
			await tx.delete(invitations).where(eq(invitations.workspaceId, workspaceA));
			await tx.delete(invitations).where(eq(invitations.workspaceId, workspaceB));
			await tx.delete(themeVersions).where(eq(themeVersions.id, themeVersionId));
			await tx.delete(themes).where(eq(themes.id, themeId));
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

function rsvp(count = '1') {
	const data = new FormData();
	data.set('requestId', randomUUID());
	data.set('attending', count === '0' ? 'no' : 'yes');
	data.set('count', count);
	return data;
}

it('creates a guest, rotates on regenerate and kills the old token everywhere', async () => {
	const created = await createGuest(db, userA, invitationA, ' Tamu Utama ', 2);
	expect(created.ok).toBe(true);
	if (!created.ok) throw new Error('createGuest failed');
	expect(created.slug).toBe(slugA);
	expect(created.token).toMatch(/^[A-Za-z0-9_-]{43}$/);

	// Stored value is a hash, never the raw token.
	const [stored] = await db.select().from(guests).where(eq(guests.id, created.guestId));
	expect(stored?.tokenHash).toBe(createHash('sha256').update(created.token).digest('hex'));
	expect(stored?.tokenHash).not.toContain(created.token);
	expect(stored?.displayName).toBe('Tamu Utama');

	// Token works for guest access and RSVP.
	expect(await guestAccess(db, slugA, created.token)).toEqual({ displayName: 'Tamu Utama', maxAttendees: 2 });
	expect(await submitRsvp(db, slugA, created.token, rsvp('2'))).toEqual({ ok: true });

	// Regenerate: old token dead for access and RSVP, new token works.
	const rotated = await regenerateGuest(db, userA, created.guestId);
	expect(rotated.ok).toBe(true);
	if (!rotated.ok) throw new Error('regenerate failed');
	expect(rotated.token).not.toBe(created.token);
	expect(await guestAccess(db, slugA, created.token)).toBeNull();
	expect(await submitRsvp(db, slugA, created.token, rsvp('1'))).toMatchObject({ status: 403 });
	expect(await guestAccess(db, slugA, rotated.token)).toEqual({ displayName: 'Tamu Utama', maxAttendees: 2 });
	expect(await submitRsvp(db, slugA, rotated.token, rsvp('1'))).toEqual({ ok: true });

	// Revoke: token dead, regenerate revives with a fresh token.
	expect(await revokeGuest(db, userA, created.guestId)).toEqual({ ok: true });
	expect(await guestAccess(db, slugA, rotated.token)).toBeNull();
	expect(await submitRsvp(db, slugA, rotated.token, rsvp('1'))).toMatchObject({ status: 403 });
	// Idempotent revoke.
	expect(await revokeGuest(db, userA, created.guestId)).toEqual({ ok: true });

	const revived = await regenerateGuest(db, userA, created.guestId);
	expect(revived.ok).toBe(true);
	if (!revived.ok) throw new Error('regenerate after revoke failed');
	expect(await guestAccess(db, slugA, revived.token)).not.toBeNull();
});

it('blocks cross-workspace create, revoke and regenerate with 404', async () => {
	const foreign = await createGuest(db, userB, invitationA, 'Penyerbu', 1);
	expect(foreign).toMatchObject({ ok: false, status: 404 });

	const own = await createGuest(db, userA, invitationA, 'Tamu Korban', 1);
	expect(own.ok).toBe(true);
	if (!own.ok) throw new Error('create failed');

	expect(await revokeGuest(db, userB, own.guestId)).toMatchObject({ ok: false, status: 404 });
	expect(await regenerateGuest(db, userB, own.guestId)).toMatchObject({ ok: false, status: 404 });
	// Victim token still works after foreign attempts.
	expect(await guestAccess(db, slugA, own.token)).not.toBeNull();
});

it('validates name length, control characters and attendee bounds', async () => {
	const invalid: Array<[string, unknown]> = [
		['', 1], ['   ', 1], ['x'.repeat(161), 1], ['a\nb', 1], ['a\u202eb', 1],
		['Ok', 0], ['Ok', -1], ['Ok', 21], ['Ok', 1.5], ['Ok', 'banyak']
	];
	for (const [name, count] of invalid) {
		const result = await createGuest(db, userA, invitationA, name, count);
		expect(result).toMatchObject({ ok: false, status: 400 });
	}
	expect((await createGuest(db, userA, invitationA, 'x'.repeat(160), 20)).ok).toBe(true);
	expect((await createGuest(db, userA, invitationA, 'Satu', 1)).ok).toBe(true);
	// Unknown ids are a safe 404, never a leak of existence.
	expect(await revokeGuest(db, userA, randomUUID())).toMatchObject({ ok: false, status: 404 });
	expect(await regenerateGuest(db, userA, randomUUID())).toMatchObject({ ok: false, status: 404 });
	expect(await createGuest(db, userA, randomUUID(), 'Ok', 1)).toMatchObject({ ok: false, status: 404 });
});
