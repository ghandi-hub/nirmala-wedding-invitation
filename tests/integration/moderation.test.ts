import { createHash, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
	guests, invitations, memberships, rsvps, themes, themeVersions, users, wishes, workspaces
} from '../../src/lib/server/db/schema';
import { createGuest } from '../../src/lib/server/services/guests';
import { listWishes, moderateWish, rsvpSummary } from '../../src/lib/server/services/moderation';
import { submitWish } from '../../src/lib/server/services/responses';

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
const slugA = 'moderation-a-' + invitationA;
const slugB = 'moderation-b-' + invitationB;
let wishA = '';
let wishB = '';
const guestIds: string[] = [];

beforeAll(async () => {
	await db.transaction(async (tx) => {
		await tx.insert(users).values([
			{ id: userA, emailNormalized: 'moderator-a-' + userA + '@example.invalid', passwordHash: 'unused' },
			{ id: userB, emailNormalized: 'moderator-b-' + userB + '@example.invalid', passwordHash: 'unused' }
		]);
		await tx.insert(workspaces).values([
			{ id: workspaceA, name: 'Moderation Suite A' },
			{ id: workspaceB, name: 'Moderation Suite B' }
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
				slug: slugA, title: 'Moderation Suite A', status: 'published',
				publishedAt: new Date(), rsvpEnabled: true, wishesEnabled: true
			},
			{
				id: invitationB, workspaceId: workspaceB, themeVersionId,
				slug: slugB, title: 'Moderation Suite B', status: 'published',
				publishedAt: new Date(), rsvpEnabled: true, wishesEnabled: true
			}
		]);
	});
	const g1 = await createGuest(db, userA, invitationA, 'Tamu Hadir', 4);
	const g2 = await createGuest(db, userA, invitationA, 'Tamu Tolak', 2);
	const g3 = await createGuest(db, userA, invitationA, 'Tamu Diam', 2);
	if (!g1.ok || !g2.ok || !g3.ok) throw new Error('seed tamu gagal');
	guestIds.push(g1.guestId, g2.guestId, g3.guestId);
	await db.insert(rsvps).values([
		{ invitationId: invitationA, guestId: g1.guestId, attending: true, attendeeCount: 3 },
		{ invitationId: invitationA, guestId: g2.guestId, attending: false, attendeeCount: 0 }
	]);
	const form = new FormData();
	form.set('displayName', 'Tamu A');
	form.set('body', 'Selamat untuk pasangan A ' + randomUUID());
	const submitted = await submitWish(db, slugA, undefined, form);
	if (!submitted.ok) throw new Error('submit wish A gagal');
	const formB = new FormData();
	formB.set('displayName', 'Tamu B');
	formB.set('body', 'Selamat untuk pasangan B ' + randomUUID());
	const submittedB = await submitWish(db, slugB, undefined, formB);
	if (!submittedB.ok) throw new Error('submit wish B gagal');
	const [rowA] = await db.select().from(wishes).where(eq(wishes.invitationId, invitationA));
	const [rowB] = await db.select().from(wishes).where(eq(wishes.invitationId, invitationB));
	if (!rowA || !rowB) throw new Error('wish seed gagal');
	wishA = rowA.id;
	wishB = rowB.id;
});

afterAll(async () => {
	try {
		await db.transaction(async (tx) => {
			await tx.delete(wishes).where(eq(wishes.invitationId, invitationA));
			await tx.delete(wishes).where(eq(wishes.invitationId, invitationB));
			await tx.delete(rsvps).where(eq(rsvps.invitationId, invitationA));
			await tx.delete(guests).where(eq(guests.invitationId, invitationA));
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

it('rsvp summary counts attending, not attending, unanswered', async () => {
	const result = await rsvpSummary(db, userA, invitationA);
	expect(result.ok).toBe(true);
	if (!result.ok) return;
	expect(result.summary).toEqual({
		totalGuests: 3,
		attendingGuests: 1,
		notAttendingGuests: 1,
		unansweredGuests: 1,
		attendingCount: 3
	});
});

it('rsvp summary rejects cross-workspace caller with 404', async () => {
	const result = await rsvpSummary(db, userB, invitationA);
	expect(result.ok).toBe(false);
	if (result.ok) return;
	expect(result.status).toBe(404);
});

it('moderation approves a wish, audits moderator, and is idempotent', async () => {
	const result = await moderateWish(db, userA, wishA, 'approved');
	expect(result.ok).toBe(true);
	const [row] = await db.select().from(wishes).where(eq(wishes.id, wishA));
	if (!row) throw new Error('wish hilang');
	expect(row.status).toBe('approved');
	expect(row.moderatedBy).toBe(userA);
	expect(row.moderatedAt).not.toBeNull();
	const again = await moderateWish(db, userA, wishA, 'approved');
	expect(again.ok).toBe(true);
});

it('moderation rejects another workspace wish with 404 and leaves it pending', async () => {
	const result = await moderateWish(db, userA, wishB, 'approved');
	expect(result.ok).toBe(false);
	if (result.ok) return;
	expect(result.status).toBe(404);
	const [row] = await db.select().from(wishes).where(eq(wishes.id, wishB));
	if (!row) throw new Error('wish hilang');
	expect(row.status).toBe('pending');
});

it('listWishes filters by status and scopes to workspace', async () => {
	const pending = await listWishes(db, userA, invitationA, 'pending');
	expect(pending.ok).toBe(true);
	if (pending.ok) expect(pending.wishes).toHaveLength(0);
	const approved = await listWishes(db, userA, invitationA, 'approved');
	expect(approved.ok).toBe(true);
	if (approved.ok) expect(approved.wishes.map((w) => w.id)).toEqual([wishA]);
	const cross = await listWishes(db, userB, invitationA);
	expect(cross.ok).toBe(false);
});

it('hash of guest token never appears in summary or wish rows', async () => {
	const summary = await rsvpSummary(db, userA, invitationA);
	expect(JSON.stringify(summary)).not.toMatch(/[0-9a-f]{64}/);
	const list = await listWishes(db, userA, invitationA);
	if (list.ok) expect(JSON.stringify(list.wishes)).not.toContain('tokenHash');
	expect(createHash('sha256').update('x').digest('hex')).toHaveLength(64);
});
