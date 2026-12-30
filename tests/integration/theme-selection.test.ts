import { randomBytes, randomUUID } from 'node:crypto';
import { eq, TransactionRollbackError } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { fixture, seed } from '../../scripts/fixtures';
import {
	invitations, invitationStories, invitationThemeSettings, sessions, themes, themeVersions
} from '../../src/lib/server/db/schema';
import { selectTheme } from '../../src/lib/server/services/theme-selection';
import * as registry from '../../src/lib/themes/registry';

const connectionString = process.env.TEST_DATABASE_URL;
const url = URL.parse(connectionString ?? '');
if (!url || !['postgres:', 'postgresql:'].includes(url.protocol) ||
	!['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/wedding_test' ||
	url.search || url.hash) throw new Error('Gunakan database wedding_test lokal.');
const pool = new Pool({ connectionString, max: 1 });
const db = drizzle(pool);
const tokenHash = randomBytes(32).toString('hex');
const invitationId = randomUUID();
const targetId = randomUUID();
const command = {
	invitationId, workspaceId: fixture.workspace, revision: 1,
	slug: 'test-' + randomUUID(), version: '1.0.0'
};
const settings = { accentColor: '#abcdef', ornaments: false };

beforeAll(async () => { await seed(db); });
afterAll(async () => { await pool.end(); });
afterEach(() => { vi.restoreAllMocks(); });

async function isolated(run: (tx: NodePgDatabase) => Promise<void>) {
	const resolve = registry.resolveTheme;
	const source = resolve('art-sunda', '1.0.0');
	vi.spyOn(registry, 'resolveTheme').mockImplementation((slug, version) =>
		slug === command.slug && version === command.version
			? { ...source, slug, id: slug, features: ['wishes'] }
			: resolve(slug, version)
	);
	await expect(db.transaction(async (tx) => {
		await tx.insert(sessions).values({
			userId: fixture.admin, tokenHash, expiresAt: new Date(Date.now() + 600_000)
		});
		const themeId = randomUUID();
		await tx.insert(themes).values({ id: themeId, slug: command.slug, enabled: true });
		await tx.insert(themeVersions).values({
			id: targetId, themeId, version: command.version, selectable: true
		});
		await tx.insert(invitations).values({
			id: invitationId, workspaceId: fixture.workspace, themeVersionId: fixture.version,
			slug: 'test-' + invitationId, title: 'Rintik dan Senja', rsvpEnabled: true
		});
		await tx.insert(invitationThemeSettings).values({
			invitationId, themeVersionId: fixture.version, settings
		});
		await tx.insert(invitationStories).values({ invitationId, title: 'Awal', body: 'Senja.', position: 1 });
		await run(tx);
		tx.rollback();
	})).rejects.toBeInstanceOf(TransactionRollbackError);
}

it('requires exact feature confirmation, preserves content and restores version settings', () =>
	isolated(async (tx) => {
		const confirmed = { ...command, confirmedUnsupported: ['stories', 'rsvp'] };
		expect(await selectTheme(tx, tokenHash, command)).toMatchObject({
			ok: false, status: 409, unsupported: ['stories', 'rsvp']
		});
		expect(await selectTheme(tx, tokenHash, { ...command, confirmedUnsupported: ['rsvp'] }))
			.toMatchObject({ ok: false, status: 409 });
		expect(await selectTheme(tx, tokenHash, confirmed)).toEqual({ ok: true, revision: 2 });
		expect(await tx.select().from(invitations).where(eq(invitations.id, invitationId)))
			.toMatchObject([{ themeVersionId: targetId, title: 'Rintik dan Senja', rsvpEnabled: true, status: 'draft' }]);
		expect(await selectTheme(tx, tokenHash, confirmed)).toMatchObject({ ok: false, status: 409 });
		expect(await selectTheme(tx, tokenHash, { ...command, slug: 'art-sunda', revision: 2 }))
			.toEqual({ ok: true, revision: 3 });
		expect(await tx.select().from(invitationThemeSettings)
			.where(eq(invitationThemeSettings.invitationId, invitationId)))
			.toEqual([{ invitationId, themeVersionId: fixture.version, settings }]);
		expect(await tx.select().from(invitationStories).where(eq(invitationStories.invitationId, invitationId)))
			.toMatchObject([{ body: 'Senja.' }]);
	}));

it('rejects cross-workspace access and revoked sessions', () =>
	isolated(async (tx) => {
		expect(await selectTheme(tx, tokenHash, { ...command, workspaceId: fixture.otherWorkspace }))
			.toMatchObject({ ok: false, status: 403 });
		expect(await selectTheme(tx, tokenHash, { ...command, invitationId: fixture.draft }))
			.toMatchObject({ ok: false, status: 404 });
		await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.tokenHash, tokenHash));
		expect(await selectTheme(tx, tokenHash, command)).toMatchObject({ ok: false, status: 403 });
	}));

it('rejects unregistered versions, invalid stored settings and unavailable destinations', () =>
	isolated(async (tx) => {
		expect(await selectTheme(tx, tokenHash, { ...command, version: '2.0.0' }))
			.toMatchObject({ ok: false, status: 422 });
		await tx.insert(invitationThemeSettings).values({
			invitationId, themeVersionId: targetId, settings: { ...settings, accentColor: 'invalid' }
		});
		expect(await selectTheme(tx, tokenHash, command)).toMatchObject({
			status: 422, message: 'Pengaturan tema tersimpan tidak valid.'
		});
		await tx.update(themeVersions).set({ selectable: false }).where(eq(themeVersions.id, targetId));
		expect(await selectTheme(tx, tokenHash, command)).toMatchObject({
			status: 422, message: 'Versi tema tidak tersedia.'
		});
		expect(await tx.select().from(invitations).where(eq(invitations.id, invitationId)))
			.toMatchObject([{ themeVersionId: fixture.version, revision: 1 }]);
	}));
