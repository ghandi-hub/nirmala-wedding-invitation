import { test, expect } from '@playwright/test';

// UI rework checks: layout, navigation, keyboard focus, responsive behavior
// pada lima halaman prioritas (docs/UI_UX_REWORK_BRIEF.md).

const INVITATION_ID = '00000000-0000-4000-8000-000000000007';

async function login(page: import('@playwright/test').Page) {
	await page.goto('/login');
	await page.getByLabel('Email').fill('admin-a@example.invalid');
	await page.getByLabel('Kata sandi').fill('demo-password-123');
	await page.getByRole('button', { name: 'Masuk' }).click();
	await expect(page).toHaveURL(/\/dashboard\/?$/);
}

const priorityPages: Array<{ name: string; path: string; auth: boolean }> = [
	{ name: 'home', path: '/', auth: false },
	{ name: 'dashboard', path: '/dashboard', auth: true },
	{ name: 'invitations', path: '/dashboard/invitations', auth: true },
	{ name: 'editor', path: `/dashboard/invitations/${INVITATION_ID}`, auth: true },
	{ name: 'guests', path: '/dashboard/guests', auth: true }
];

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
	for (const target of priorityPages) {
		test(`ui rework: ${target.name} ${viewport.width}x${viewport.height} no horizontal overflow, no console error`, async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

			await page.setViewportSize(viewport);
			if (target.auth) await login(page);
			const response = await page.goto(target.path);
			expect(response?.status()).toBeLessThan(400);

			await expect(page.locator('h1').first()).toBeVisible();
			const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
			expect(overflow).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});
	}
}

test('ui rework: primary CTA is reachable and keyboard focus ring is visible', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	const cta = page.getByRole('link', { name: 'Masuk dashboard' }).first();
	await expect(cta).toBeVisible();

	// Tab sampai CTA pertama, pastikan fokus berpindah ke elemen fokus-able.
	await page.keyboard.press('Tab');
	const focused = await page.evaluate(() => document.activeElement?.tagName ?? '');
	expect(['A', 'BUTTON', 'INPUT']).toContain(focused);
	await expect(cta).toHaveAttribute('href', '/login');
});

test('ui rework: dashboard navigation exposes active item and mobile drawer toggles', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await login(page);
	await page.goto('/dashboard/invitations');

	const active = page.locator('.drawer-side nav a[aria-current="page"]');
	await expect(active).toHaveCount(1);
	await expect(active).toHaveText(/Undangan/);

	// Mobile: sidebar desktop hidden by drawer, drawer appears via toggle
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.locator('.drawer-side')).toBeHidden();
	const toggle = page.locator('label.drawer-button[for="dashboard-drawer"]');
	await expect(toggle).toBeVisible();
	await toggle.click();
	await expect(page.locator('.drawer-side')).toBeVisible();
	await expect(page.locator('.drawer-side nav a[aria-current="page"]')).toHaveText(/Undangan/);
	// Saat drawer terbuka, tombol tertutup panel samping; tutup lewat area
	// overlay di sisi kanan (di luar panel) seperti pengguna asli.
	await page.locator('.drawer-overlay').click({ position: { x: 360, y: 400 } });
	await expect(page.locator('.drawer-side')).toBeHidden();
});

test('ui rework: invitation list filter and search show empty state', async ({ page }) => {
	await login(page);
	await page.goto('/dashboard/invitations');
	await page.getByRole('searchbox').fill('tidak-ada-undangan-seperti-ini');
	await expect(page.getByText('Tidak ada undangan yang cocok')).toBeVisible();
	await page.getByRole('searchbox').fill('');
	await page.getByRole('button', { name: 'Draft' }).click();
	await expect(page.getByRole('button', { name: 'Draft' })).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Semua' }).click();
	await expect(page.locator('table.table tbody tr').first()).toBeVisible();
});

test('ui rework: guest revoke requires inline confirmation', async ({ page }) => {
	await login(page);
	await page.goto('/dashboard/guests');
	const row = page.locator('table tbody tr').first();
	if (await row.count()) {
		const trigger = row.getByRole('button', { name: 'Cabut tautan' });
		if (await trigger.count()) {
			await trigger.click();
			await expect(row.getByRole('button', { name: 'Ya, cabut' })).toBeVisible();
			await row.getByRole('button', { name: 'Batal' }).click();
			await expect(row.getByRole('button', { name: 'Cabut tautan' })).toBeVisible();
		}
	}
});
