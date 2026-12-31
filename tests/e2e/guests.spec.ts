import { test, expect } from '@playwright/test';
import pg from 'pg';

const invitationId = '00000000-0000-4000-8000-000000000007';

test.afterEach(async () => {
	const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
	try {
		await pool.query(
			'DELETE FROM guests WHERE invitation_id = $1 AND display_name LIKE $2',
			[invitationId, 'Tamu E2E %']
		);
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


async function openCreateDialog(page: import('@playwright/test').Page) {
	// Tombol hanya bereaksi setelah hidrasi; ulangi klik sampai modal terbuka.
	await expect(async () => {
		const box = page.locator('.modal-box');
		if (await box.count()) return;
		await page.getByRole('button', { name: 'Tambah tamu', exact: true }).first().click();
		await expect(box).toBeVisible({ timeout: 1500 });
	}).toPass({ timeout: 15000 });
}

test('create guest shows personal link once, revoke and regenerate rotate access', async ({ page, browser }) => {
	await login(page, 'admin-a@example.invalid');
	await page.goto('/dashboard/guests');

	const name = 'Tamu E2E ' + Date.now();
	await openCreateDialog(page);
	const createDialog = page.locator('.modal-box');
	await createDialog.locator('input[id="guest-name"]').fill(name);
	await createDialog.locator('#guest-max').fill('2');
	await createDialog.getByRole('button', { name: 'Tambah tamu', exact: true }).click();

	await expect(page.getByText('Tamu dibuat')).toBeVisible();
	const linkInput = page.locator('#personal-link');
	await expect(linkInput).toBeVisible();
	const firstLink = await linkInput.inputValue();
	expect(firstLink).toMatch(/^http:\/\/127\.0\.0\.1:4178\/invitation\/awan-dan-embun\?guest=[A-Za-z0-9_-]{43}$/);

	// Copy button (clipboard may be unavailable in headless; fallback selects input)
	if (await page.getByRole('button', { name: 'Salin tautan' }).isVisible()) {
		await page.getByRole('button', { name: 'Salin tautan' }).click();
	}

	// Reload: raw token must disappear (shown once only)
	await page.reload();
	await expect(page.locator('#personal-link')).toHaveCount(0);
	const htmlAfterReload = await page.content();
	expect(htmlAfterReload).not.toContain(firstLink.split('?guest=')[1]);
	// Row present with active status
	const createdRow = page.locator('.table tbody tr').filter({ hasText: name });
	await expect(createdRow).toContainText('Menunggu RSVP');

	// Guest link works: open in fresh context, RSVP form accepts the guest
	const guestContext = await browser.newContext();
	const guestPage = await guestContext.newPage();
	await guestPage.goto(firstLink);
	await expect(guestPage).toHaveURL(/\/invitation\/awan-dan-embun$/);
	expect(await guestPage.content()).toContain(name);
	await guestContext.close();

	// Revoke: row flips to Dicabut, old link no longer grants guest access
	const row = page.locator('.table tbody tr').filter({ hasText: name });
	await row.getByRole('button', { name: 'Aksi untuk ' + name }).click();
	await page.locator('#guest-actions-menu').getByRole('button', { name: 'Cabut tautan' }).click();
	await page.locator('.modal-box').getByRole('button', { name: 'Ya, cabut' }).click();
	await expect(page.getByText('Tautan tamu dicabut')).toBeVisible();
	await expect(page.locator('.table tbody tr').filter({ hasText: name }).getByText('Dicabut')).toBeVisible();

	const guestId = await (async () => {
		const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
		try {
			const [row2] = (await pool.query('SELECT id FROM guests WHERE invitation_id = $1 AND display_name = $2', [invitationId, name])).rows;
			return row2?.id ?? '';
		} finally {
			await pool.end();
		}
	})();
	expect(guestId).not.toBe('');
	const revokedContext = await browser.newContext();
	const revokedPage = await revokedContext.newPage();
	await revokedPage.goto(firstLink);
	await expect(revokedPage).toHaveURL(/\/invitation\/awan-dan-embun$/);
	// Revoked token: guest name must NOT be personalized in
	const body = await revokedPage.locator('body').innerText();
	expect(body).not.toContain(name);
	await revokedContext.close();

	// Regenerate without explicit confirmation is rejected server-side
	// (SvelteKit action fail() returns HTTP 200 with a failure payload, so assert on body + DB state)
	const noConfirm = await page.request.post('/dashboard/guests?/regenerate', { form: { guestId } });
	expect(await noConfirm.text()).toContain('Konfirmasi pembuatan tautan baru diperlukan');

	const regenRow = page.locator('.table tbody tr').filter({ hasText: name });
	await regenRow.getByRole('button', { name: 'Aksi untuk ' + name }).click();
	await page.locator('#guest-actions-menu').getByRole('button', { name: 'Buat tautan baru' }).click();
	const regenDialog = page.locator('.modal-box');
	await regenDialog.locator('#confirm-regenerate').check();
	await regenDialog.getByRole('button', { name: 'Buat tautan baru' }).click();
	await expect(page.getByText('Tautan baru dibuat')).toBeVisible();
	const secondLink = await page.locator('#personal-link').inputValue();
	expect(secondLink).not.toBe(firstLink);
	expect(secondLink).toMatch(/^http:\/\/127\.0\.0\.1:4178\/invitation\/awan-dan-embun\?guest=[A-Za-z0-9_-]{43}$/);

	// Old link dead, new link alive
	const oldContext = await browser.newContext();
	const oldPage = await oldContext.newPage();
	await oldPage.goto(firstLink);
	expect(await oldPage.locator('body').innerText()).not.toContain(name);
	await oldContext.close();

	const newContext = await browser.newContext();
	const newPage = await newContext.newPage();
	await newPage.goto(secondLink);
	expect(await newPage.locator('body').innerText()).toContain(name);
	await newContext.close();
});

test('cross-workspace guest access is blocked', async ({ page, browser }) => {
	// Admin A creates a guest
	await login(page, 'admin-a@example.invalid');
	await page.goto('/dashboard/guests');
	const name = 'Tamu E2E lintas ' + Date.now();
	await openCreateDialog(page);
	const createDialog = page.locator('.modal-box');
	await createDialog.locator('#guest-name').fill(name);
	await createDialog.getByRole('button', { name: 'Tambah tamu', exact: true }).click();
	await expect(page.locator('#personal-link')).toBeVisible();
	await page.reload();

	// Admin B must not see admin A's guest, even with explicit invitation id
	const otherContext = await browser.newContext();
	const otherPage = await otherContext.newPage();
	await login(otherPage, 'admin-b@example.invalid');
	await otherPage.goto(`/dashboard/guests?invitation=${invitationId}`);
	await expect(otherPage.getByRole('cell', { name })).toHaveCount(0);
	const bodyText = await otherPage.locator('body').innerText();
	expect(bodyText).not.toContain(name);
	// And admin B cannot mutate that guest (revoke/regenerate return 404)
	const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
	try {
		const [row] = (await pool.query('SELECT id FROM guests WHERE invitation_id = $1 AND display_name = $2', [invitationId, name])).rows;
		expect(row?.id).toBeTruthy();
		// Direct action POST as admin B: Kit wraps fail() in a 200 payload, so
		// assert on the failure message and prove the DB row is untouched.
		const form = await otherPage.evaluate(async (guestId) => {
			const res = await fetch('/dashboard/guests?/revoke', {
				method: 'POST',
				body: new URLSearchParams({ guestId }),
				headers: { 'content-type': 'application/x-www-form-urlencoded' }
			});
			return { status: res.status, text: await res.text() };
		}, row.id);
		expect(form.text).toContain('tidak ditemukan');
		const after = (await pool.query('SELECT revoked_at FROM guests WHERE id = $1', [row.id])).rows[0];
		expect(after.revoked_at).toBeNull();
		await otherContext.close();
	} finally {
		await pool.end();
	}
});

test('guest name over 160 characters is rejected server-side', async ({ page }) => {
	await login(page, 'admin-a@example.invalid');
	await page.goto('/dashboard/guests');
	// HTML maxlength stops browser submit, so post the action directly.
	const res = await page.request.post('/dashboard/guests?/create', {
		form: { invitationId, displayName: 'x'.repeat(161), maxAttendees: '1' }
	});
	expect(await res.text()).toContain('karakter');
	const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
	try {
		const rows = (await pool.query('SELECT id FROM guests WHERE display_name = $1', ['x'.repeat(161)])).rows;
		expect(rows).toHaveLength(0);
	} finally {
		await pool.end();
	}
});
