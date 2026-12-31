import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

// Undangan dinamis milik workspace B (admin-b) agar tidak berbagi status
// dengan fixture publik yang dibaca spec lain secara paralel.
const invitationId = randomUUID();
const workspaceB = '00000000-0000-4000-8000-000000000004';
const themeVersionId = '00000000-0000-4000-8000-000000000006';
// Fixture terbit milik workspace A (admin-a). Dipakai untuk uji lintas workspace.
const otherInvitationId = '00000000-0000-4000-8000-000000000007';

test.beforeEach(async () => {
	const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
	try {
		await pool.query(
			"INSERT INTO invitations (id, workspace_id, theme_version_id, slug, title, status) VALUES ($1, $2, $3, $4, 'Editor E2E', 'draft')",
			[invitationId, workspaceB, themeVersionId, 'editor-e2e-' + invitationId]
		);
	} finally {
		await pool.end();
	}
});

test.afterEach(async () => {
	const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
	try {
		await pool.query('DELETE FROM invitation_partners WHERE invitation_id = $1', [invitationId]);
		await pool.query('DELETE FROM invitation_events WHERE invitation_id = $1', [invitationId]);
		await pool.query('DELETE FROM invitation_stories WHERE invitation_id = $1', [invitationId]);
		await pool.query('DELETE FROM gift_accounts WHERE invitation_id = $1', [invitationId]);
		await pool.query('DELETE FROM invitations WHERE id = $1', [invitationId]);
	} finally {
		await pool.end();
	}
});

async function login(page: import('@playwright/test').Page, email: string) {
	await page.goto('/login');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Kata sandi').fill('demo-password-123');
	await page.getByRole('button', { name: 'Masuk' }).click();
	await expect(page).toHaveURL(/\/dashboard\/?$/);
}

test('owner edits, previews, publishes and unpublishes in Studio', async ({ page }) => {
	await login(page, 'admin-b@example.invalid');
	await page.goto('/dashboard/invitations/' + invitationId);
	await expect(page.locator('.creator-studio')).toHaveAttribute('data-hydrated', 'true');
	await expect(page.getByRole('heading', { name: 'Mempelai' })).toBeVisible();
	await page.locator('#p1-name').fill('E2E Satu');
	await page.locator('#p2-name').fill('E2E Dua');
	await page.locator('.studio-sidebar').getByRole('button', { name: /Rangkaian Acara/ }).click();
	await expect(page.getByRole('heading', { name: 'Rangkaian Acara' })).toBeVisible();
	await page.getByRole('button', { name: 'Tambah Acara' }).click();
	await page.locator('#ev-title-0').fill('Acara E2E');
	await page.locator('#ev-date-0').fill('2032-06-12');
	await page.locator('#ev-start-0').fill('09:00');
	await page.locator('#ev-venue-0').fill('Pendopo E2E');
	await page.locator('#ev-addr-0').fill('Jalan Fiktif E2E 1');
	await page.getByRole('button', { name: 'Simpan perubahan' }).first().click();
	await expect(page.getByRole('button', { name: 'Tersimpan' }).first()).toBeVisible();

	await page.reload();
	await expect(page.locator('.creator-studio')).toHaveAttribute('data-hydrated', 'true');
	await expect(page.locator('#p1-name')).toHaveValue('E2E Satu');
	await expect(page.locator('#p2-name')).toHaveValue('E2E Dua');
	await page.locator('.studio-sidebar').getByRole('button', { name: /Publikasi & URL/ }).click();
	await expect(page.getByRole('heading', { name: 'Publikasi & URL' })).toBeVisible();
	await page.getByRole('button', { name: 'Publikasikan' }).click();
	await expect(page.locator('.studio-status')).toHaveText('Online');
	await page.getByRole('button', { name: 'Tarik publikasi' }).click();
	await expect(page.locator('.studio-status')).toHaveText('Draft');
});

test('another workspace cannot open the editor or the preview', async ({ page }) => {
	await login(page, 'admin-b@example.invalid');

	const editorResponse = await page.goto('/dashboard/invitations/' + otherInvitationId);
	expect(editorResponse?.status()).toBe(404);
	await expect(page.getByText('Undangan tidak ditemukan')).toBeVisible();

	const previewResponse = await page.goto('/dashboard/invitations/' + otherInvitationId + '/preview');
	expect(previewResponse?.status()).toBe(404);
});
