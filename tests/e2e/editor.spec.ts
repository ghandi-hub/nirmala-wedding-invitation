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

test('owner completes draft, publishes, previews and unpublishes from the editor', async ({ page }) => {
	await login(page, 'admin-b@example.invalid');
	await page.goto('/dashboard/invitations/' + invitationId);
	await expect(page.getByText('EDITOR UNDANGAN')).toBeVisible();
	await expect(page.locator('.status')).toHaveText('Draft');

	// Pasangan 1.
	const partnerForm = page.locator('form[action*="add_partner"]');
	await partnerForm.locator('select[name="position"]').selectOption('1');
	await partnerForm.getByLabel('Nama tampil').fill('E2E Satu');
	await partnerForm.getByRole('button', { name: 'Simpan pasangan' }).click();
	await expect(page.getByText('Mitra disimpan.')).toBeVisible();

	// Pasangan 2.
	await page.locator('form[action*="add_partner"] select[name="position"]').selectOption('2');
	await page.locator('form[action*="add_partner"]').getByLabel('Nama tampil').fill('E2E Dua');
	await page.locator('form[action*="add_partner"]').getByRole('button', { name: 'Simpan pasangan' }).click();
	await expect(page.getByText('Mitra disimpan.')).toBeVisible();

	// Satu acara agar syarat terbit terpenuhi.
	const eventForm = page.locator('form[action*="add_event"]');
	await eventForm.getByLabel('Judul').fill('Acara E2E');
	await eventForm.getByLabel('Mulai (ISO)').fill('2032-06-12T09:00:00+07:00');
	await eventForm.getByLabel('Tempat').fill('Pendopo E2E');
	await eventForm.getByLabel('Alamat').fill('Jalan Fiktif E2E 1');
	await eventForm.getByRole('button', { name: 'Tambah acara' }).click();
	await expect(page.getByText('Acara ditambahkan.')).toBeVisible();

	// Pratinjau pemilik memakai proyeksi yang sama dengan halaman publik.
	await page.goto('/dashboard/invitations/' + invitationId + '/preview');
	await page.getByRole('button', { name: 'Buka Undangan' }).click();
	await expect(page.getByText('E2E Satu').first()).toBeVisible();
	await expect(page.getByText('E2E Dua').first()).toBeVisible();

	// Terbitkan (wajib konfirmasi).
	await page.goto('/dashboard/invitations/' + invitationId);
	const publishForm = page.locator('form[action*="?/publish"]');
	await publishForm.locator('input[name="confirm"]').check();
	await publishForm.getByRole('button', { name: 'Terbitkan' }).click();
	await expect(page.getByRole('status')).toContainText('Undangan terbit');
	await expect(page.locator('.status')).toHaveText('Terbit');

	// Batalkan publikasi.
	await page.goto('/dashboard/invitations/' + invitationId);
	const unpublishForm = page.locator('form[action*="?/unpublish"]');
	await unpublishForm.locator('input[name="confirm"]').check();
	await unpublishForm.getByRole('button', { name: 'Batal Publikasi' }).click();
	await expect(page.getByRole('status')).toContainText('Kembali ke mode draft');
	await expect(page.locator('.status')).toHaveText('Draft');
});

test('another workspace cannot open the editor or the preview', async ({ page }) => {
	await login(page, 'admin-b@example.invalid');

	const editorResponse = await page.goto('/dashboard/invitations/' + otherInvitationId);
	expect(editorResponse?.status()).toBe(404);
	await expect(page.getByText('Undangan tidak ditemukan')).toBeVisible();

	const previewResponse = await page.goto('/dashboard/invitations/' + otherInvitationId + '/preview');
	expect(previewResponse?.status()).toBe(404);
});
