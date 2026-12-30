import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
	guests, invitations, rsvpRequests, rsvps, themes, themeVersions, wishes, workspaces
} from '../../src/lib/server/db/schema';
import { guestAccess, submitRsvp, submitWish } from '../../src/lib/server/services/responses';

const connectionString = process.env.TEST_DATABASE_URL;
const target = URL.parse(connectionString ?? '');
if (!target || !['postgres:', 'postgresql:'].includes(target.protocol) ||
	!['localhost', '127.0.0.1'].includes(target.hostname) ||
	target.pathname !== '/wedding_test' || target.search || target.hash) {
	throw new Error('Gunakan hanya database lokal wedding_test.');
}

const pool = new Pool({ connectionString, max: 3 });
const db = drizzle(pool);
const workspaceId = randomUUID();
const themeId = randomUUID();
const themeVersionId = randomUUID();
const invitationId = randomUUID();
const guestId = randomUUID();
const token = randomBytes(32).toString('base64url');
const slug = 'test-' + invitationId;

beforeAll(async () => {
	await db.transaction(async (tx) => {
		await tx.insert(workspaces).values({ id: workspaceId, name: 'Uji RSVP' });
		await tx.insert(themes).values({ id: themeId, slug, enabled: true });
		await tx.insert(themeVersions).values({ id: themeVersionId, themeId, version: '1.0.0' });
		await tx.insert(invitations).values({
			id: invitationId, workspaceId, themeVersionId, slug, title: 'Uji RSVP', status: 'published',
			publishedAt: new Date(), rsvpEnabled: true, wishesEnabled: true
		});
		await tx.insert(guests).values({
			id: guestId, invitationId, displayName: 'Tamu Uji', maxAttendees: 2,
			tokenHash: createHash('sha256').update(token).digest('hex')
		});
	});
});

afterAll(async () => {
	try {
		await db.transaction(async (tx) => {
			for (const table of [wishes, rsvpRequests, rsvps, guests]) {
				await tx.delete(table).where(eq(table.invitationId, invitationId));
			}
			await tx.delete(invitations).where(eq(invitations.id, invitationId));
			await tx.delete(themeVersions).where(eq(themeVersions.id, themeVersionId));
			await tx.delete(themes).where(eq(themes.id, themeId));
			await tx.delete(workspaces).where(eq(workspaces.id, workspaceId));
		});
	} finally {
		await pool.end();
	}
});

function rsvp(count = '2', requestId: string = randomUUID()) {
	const data = new FormData();
	data.set('requestId', requestId);
	data.set('attending', count === '0' ? 'no' : 'yes');
	data.set('count', count);
	return data;
}

function wish(body = 'Semoga bahagia!') {
	const data = new FormData();
	data.set('displayName', '  Tamu Uji  ');
	data.set('body', body);
	data.set('status', 'approved');
	data.set('guestId', guestId);
	return data;
}

it('checks guest scope, quota and the exact payload before accepting an RSVP', async () => {
	expect(await guestAccess(db, slug, token)).toEqual({ displayName: 'Tamu Uji', maxAttendees: 2 });
	expect(await guestAccess(db, 'awan-dan-embun', token)).toBeNull();
	for (const bad of [undefined, 'Tamu Uji', randomBytes(32).toString('base64url')]) {
		expect(await submitRsvp(db, slug, bad, rsvp())).toMatchObject({ status: 403 });
	}
	const duplicate = rsvp();
	duplicate.append('count', '1');
	const conflicting = rsvp('2');
	conflicting.set('attending', 'no');
	for (const data of [rsvp('3'), rsvp('1.5'), rsvp('-1'), rsvp('2', 'invalid'), duplicate, conflicting]) {
		expect(await submitRsvp(db, slug, token, data)).toMatchObject({ status: 400 });
	}
});

it('serializes duplicate requests, rejects ID conflicts and never replays stale writes', async () => {
	const requestId = randomUUID();
	const confirm = () => submitRsvp(db, slug, token, rsvp('2', requestId));
	expect(await Promise.all([confirm(), confirm()])).toEqual([{ ok: true }, { ok: true }]);
	expect(await submitRsvp(db, slug, token, rsvp('1', requestId))).toMatchObject({ status: 409 });
	expect(await submitRsvp(db, slug, token, rsvp('0'))).toEqual({ ok: true });
	expect(await confirm()).toEqual({ ok: true });
	const rows = await db.select().from(rsvps).where(eq(rsvps.guestId, guestId));
	expect(rows).toMatchObject([{ attending: false, attendeeCount: 0 }]);
	const history = await db.select().from(rsvpRequests).where(eq(rsvpRequests.requestId, requestId));
	expect(history).toHaveLength(1);
});

it('stores public wishes pending review and rejects empty or oversized messages', async () => {
	for (const text of [' ', 'a'.repeat(2001), 'a\0b']) {
		expect(await submitWish(db, slug, undefined, wish(text))).toMatchObject({ status: 400 });
	}
	expect(await submitWish(db, slug, undefined, wish())).toEqual({ ok: true });
	const rows = await db.select().from(wishes).where(eq(wishes.invitationId, invitationId));
	expect(rows).toMatchObject([{ displayName: 'Tamu Uji', guestId: null, status: 'pending' }]);
});

it('rechecks revoked tokens, features, theme and publication when writing', async () => {
	await db.transaction(async (tx) => {
		await tx.update(guests).set({ revokedAt: new Date() }).where(eq(guests.id, guestId));
		expect(await guestAccess(tx, slug, token)).toBeNull();
		expect(await submitRsvp(tx, slug, token, rsvp())).toMatchObject({ status: 403 });
		await tx.update(guests).set({ revokedAt: null }).where(eq(guests.id, guestId));
		async function checkBlocked(status: number) {
			expect(await submitRsvp(tx, slug, token, rsvp())).toMatchObject({ status });
			expect(await submitWish(tx, slug, token, wish())).toMatchObject({ status });
		}
		await tx.update(invitations).set({ rsvpEnabled: false, wishesEnabled: false })
			.where(eq(invitations.id, invitationId));
		await checkBlocked(403);
		await tx.update(invitations).set({ rsvpEnabled: true, wishesEnabled: true })
			.where(eq(invitations.id, invitationId));
		await tx.update(themes).set({ enabled: false }).where(eq(themes.id, themeId));
		await checkBlocked(404);
		await tx.update(themes).set({ enabled: true }).where(eq(themes.id, themeId));
		await tx.update(invitations).set({ status: 'draft', publishedAt: null })
			.where(eq(invitations.id, invitationId));
		await checkBlocked(404);
		await tx.update(invitations).set({ status: 'published', publishedAt: new Date() })
			.where(eq(invitations.id, invitationId));
	});
});
