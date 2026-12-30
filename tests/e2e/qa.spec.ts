import { test, expect } from '@playwright/test';

const viewports = [
	[360, 800],
	[390, 844],
	[430, 932],
	[768, 1024],
	[1440, 900]
] as const;

for (const [width, height] of viewports) {
	test(`viewport ${width}x${height}: no horizontal overflow`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await page.setViewportSize({ width, height });
		await page.goto('/invitation/awan-dan-embun?to=Sapa+Tamu');
		await page.getByText('Buka Undangan').click();
		const state = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			innerWidth: window.innerWidth
		}));
		expect(state.scrollWidth).toBeLessThanOrEqual(state.innerWidth);
		expect(errors).toEqual([]);
	});
}

test('keyboard focus: cover opens with Enter, dialog closes with Escape', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/invitation/awan-dan-embun');
	const open = page.getByRole('button', { name: 'Buka Undangan' });
	await expect(open).toBeEnabled();
	await open.focus();
	await page.keyboard.press('Enter');
	await expect(open).toHaveCount(0);
	await page.getByRole('button', { name: 'Buka foto 1', exact: true }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('reduced motion: opening has no video and no animated reveal hidden', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/invitation/awan-dan-embun?to=Sapa+Tamu');
	await page.getByText('Buka Undangan').click();
	await expect(page.locator('video')).toHaveCount(0);
	const h1Opacity = await page.getByLabel('Pembukaan').locator('h1').evaluate((el) => getComputedStyle(el).opacity);
	expect(h1Opacity).toBe('1');
});

test('XSS inputs render as text, never script', async ({ page }) => {
	const payload = '<script>alert(1)</script>';
	await page.goto('/invitation/awan-dan-embun?to=' + encodeURIComponent(payload));
	const name = await page.locator('strong').first().innerText().catch(() => '');
	expect(name).not.toContain('<script');
	expect(name).not.toContain('alert(1)');
	const html = await page.content();
	expect(html).not.toContain('<script>alert(1)</script>');
});

test('security headers on public invitation and dashboard login redirect', async ({ page, request }) => {
	const res = await page.goto('/invitation/awan-dan-embun');
	expect(res?.headers()['cache-control']).toContain('no-store');
	expect(res?.headers()['referrer-policy']).toBe('no-referrer');
	expect(res?.headers()['x-robots-tag']).toContain('noindex');
	expect(res?.headers()['x-content-type-options']).toBe('nosniff');
	expect(res?.headers()['x-frame-options']).toBe('DENY');
	expect(res?.headers()['permissions-policy']).toContain('camera=()');
	const dash = await request.get('/dashboard/guests', { maxRedirects: 0 });
	expect([302, 303, 307, 308]).toContain(dash.status());
});

test('public page has no console errors after open', async ({ page }) => {
	const errors: string[] = [];
	page.on('console', (msg) => {
		if (msg.type() === 'error') errors.push(msg.text());
	});
	await page.goto('/invitation/awan-dan-embun?to=Sapa+Tamu');
	await page.getByText('Buka Undangan').click();
	await page.waitForTimeout(500);
	expect(errors).toEqual([]);
});

test('performance lab measurement recorded for traceability', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const started = Date.now();
	await page.goto('/invitation/awan-dan-embun?to=Sapa+Tamu', { waitUntil: 'domcontentloaded' });
	const domMs = Date.now() - started;
	const timing = await page.evaluate(() => {
		const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
		return nav ? { responseStart: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd } : null;
	});
	expect(domMs).toBeGreaterThan(0);
	if (timing) {
		expect(timing.domContentLoaded).toBeGreaterThan(0);
	}
});
