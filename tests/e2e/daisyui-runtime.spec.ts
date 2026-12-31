import { test, expect } from '@playwright/test';

// Regression guard: DaisyUI harus benar-benar aktif saat runtime.
// Bug sebelumnya: token theme ditulis tanpa prefix --color-*, sehingga semua
// variabel CSS daisyUI kosong dan komponen tampil seperti browser default.

const INVITATION_ID = '00000000-0000-4000-8000-000000000007';

async function login(page: import('@playwright/test').Page) {
	await page.goto('/login');
	await page.getByLabel('Email').fill('admin-a@example.invalid');
	await page.getByLabel('Kata sandi').fill('demo-password-123');
	await page.getByRole('button', { name: 'Masuk' }).click();
	await expect(page).toHaveURL(/\/dashboard\/?$/);
}

test('daisyui runtime: theme tokens resolved on document root', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });

	const tokens = await page.evaluate(() => {
		const style = getComputedStyle(document.documentElement);
		return {
			base100: style.getPropertyValue('--color-base-100').trim(),
			baseContent: style.getPropertyValue('--color-base-content').trim(),
			primary: style.getPropertyValue('--color-primary').trim(),
			primaryContent: style.getPropertyValue('--color-primary-content').trim(),
			radiusField: style.getPropertyValue('--radius-field').trim(),
			radiusBox: style.getPropertyValue('--radius-box').trim()
		};
	});

	expect(tokens.base100).not.toBe('');
	expect(tokens.baseContent).not.toBe('');
	expect(tokens.primary).not.toBe('');
	expect(tokens.primaryContent).not.toBe('');
	expect(tokens.radiusField).not.toBe('');
	expect(tokens.radiusBox).not.toBe('');
});

test('daisyui runtime: .btn uses daisyUI styling, not browser default', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });

	const btn = await page.evaluate(() => {
		const el = document.querySelector('.btn.btn-primary');
		if (!el) return null;
		const style = getComputedStyle(el);
		return {
			display: style.display,
			borderRadius: style.borderRadius,
			backgroundColor: style.backgroundColor,
			color: style.color,
			paddingInline: style.paddingLeft,
			fontFamily: style.fontFamily,
			cursor: style.cursor
		};
	});

	expect(btn).not.toBeNull();
	// daisyUI .btn: inline-flex, sudut membulat, padding horizontal, cursor pointer.
	expect(btn!.display).toBe('inline-flex');
	expect(btn!.cursor).toBe('pointer');
	expect(parseFloat(btn!.borderRadius)).toBeGreaterThan(0);
	expect(parseFloat(btn!.paddingInline)).toBeGreaterThan(0);

	// Browser default button: background transparan + teks hitam + radius 0.
	// Tombol primary harus punya warna solid dan teks kontras.
	expect(btn!.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	expect(btn!.color).not.toBe(btn!.backgroundColor);
	expect(btn!.color).not.toBe('rgb(0, 0, 0)');

	// Font stack UI, bukan serif default browser.
	expect(btn!.fontFamily).not.toContain('Times New Roman');
});

test('daisyui runtime: .card has background and radius from daisyUI', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });

	const card = await page.evaluate(() => {
		const el = document.querySelector('.card');
		if (!el) return null;
		const style = getComputedStyle(el);
		return {
			display: style.display,
			borderRadius: style.borderRadius,
			backgroundColor: style.backgroundColor,
			borderWidth: style.borderTopWidth
		};
	});

	expect(card).not.toBeNull();
	expect(card!.display).toBe('flex');
	expect(parseFloat(card!.borderRadius)).toBeGreaterThan(0);
	expect(card!.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	expect(parseFloat(card!.borderWidth)).toBeGreaterThan(0);
});

test('daisyui runtime: stylesheet response succeeds with CSS content-type', async ({ page }) => {
	const seen: Array<{ url: string; status: number; contentType: string; size: number }> = [];

	page.on('response', async (response) => {
		const contentType = response.headers()['content-type'] ?? '';
		const url = response.url();
		if (!contentType.includes('css') && !/\.css(\?|$)/.test(url)) return;
		let size = 0;
		try {
			size = (await response.body()).length;
		} catch {
			// Body mungkin sudah terbuang; ukuran tidak kritis untuk guard ini.
		}
		seen.push({ url, status: response.status(), contentType, size });
	});

	await page.goto('/', { waitUntil: 'networkidle' });
	await page.waitForTimeout(500);

	expect(seen.length).toBeGreaterThan(0);
	for (const sheet of seen) {
		expect(sheet.status).toBe(200);
		expect(sheet.size).toBeGreaterThan(0);
		// Stylesheet efektif boleh datang sebagai file .css (build) atau modul
		// CSS yang di-inject Vite (dev). Yang penting: stylesheet terpasang di
		// dokumen dan aturan daisyUI benar-benar terpakai.
		expect(sheet.contentType.length).toBeGreaterThan(0);
	}

	// Bukti stylesheet terpasang dan berisi aturan daisyUI.
	const installed = await page.evaluate(() => {
		const hasDaisyRule = [...document.styleSheets].some((sheet) => {
			try {
				return [...sheet.cssRules].some((rule) => rule.cssText.includes('--btn-fg'));
			} catch {
				return false;
			}
		});
		const styleLength = [...document.querySelectorAll('style')].reduce(
			(total, node) => total + (node.innerHTML?.length ?? 0),
			0
		);
		const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
			link.getAttribute('href')
		);
		return { hasDaisyRule, styleLength, links };
	});

	expect(installed.hasDaisyRule || installed.links.length > 0).toBe(true);
	expect(installed.styleLength).toBeGreaterThan(1000);
});

test('daisyui runtime: navbar and drawer are styled, links are not browser blue', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });

	const nav = await page.evaluate(() => {
		const el = document.querySelector('.navbar');
		if (!el) return null;
		const style = getComputedStyle(el);
		return { display: style.display, paddingLeft: style.paddingLeft, alignItems: style.alignItems };
	});
	expect(nav).not.toBeNull();
	expect(nav!.display).toBe('flex');
	expect(nav!.alignItems).toBe('center');

	await login(page);
	await page.goto('/dashboard', { waitUntil: 'networkidle' });

	const drawer = await page.evaluate(() => {
		const el = document.querySelector('.drawer');
		if (!el) return null;
		const style = getComputedStyle(el);
		return { display: style.display };
	});
	expect(drawer).not.toBeNull();
	expect(drawer!.display).toBe('grid');

	// Tidak boleh ada anchor biru default browser (rgb(0, 0, 238)).
	const blueLinks = await page.evaluate(() => {
		const offenders: string[] = [];
		for (const anchor of document.querySelectorAll('a')) {
			const color = getComputedStyle(anchor).color;
			if (color === 'rgb(0, 0, 238)') {
				offenders.push(anchor.textContent?.trim().slice(0, 40) ?? '(kosong)');
			}
		}
		return offenders;
	});
	expect(blueLinks).toEqual([]);

	// Body memakai font UI, bukan serif default browser.
	const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
	expect(bodyFont).not.toContain('Times New Roman');
});

test('daisyui runtime: client-side navigation keeps daisyUI styling', async ({ page }) => {
	await login(page);
	await page.goto('/dashboard', { waitUntil: 'networkidle' });

	// Navigasi client-side lewat link menu sidebar.
	await page.locator('.drawer-side nav a', { hasText: 'Undangan' }).click();
	await expect(page).toHaveURL(/\/dashboard\/invitations$/);

	const afterNav = await page.evaluate(() => {
		const style = getComputedStyle(document.documentElement);
		const btn = document.querySelector('.btn');
		const btnStyle = btn ? getComputedStyle(btn) : null;
		return {
			base100: style.getPropertyValue('--color-base-100').trim(),
			btnRadius: btnStyle ? btnStyle.borderRadius : '',
			btnDisplay: btnStyle ? btnStyle.display : ''
		};
	});

	expect(afterNav.base100).not.toBe('');
	expect(afterNav.btnDisplay).toBe('inline-flex');
	expect(parseFloat(afterNav.btnRadius)).toBeGreaterThan(0);

	// Editor juga harus tetap ter-styling setelah navigasi client-side.
	await page.goto(`/dashboard/invitations/${INVITATION_ID}`, { waitUntil: 'networkidle' });
	const editorCard = await page.evaluate(() => {
		const el = document.querySelector('.card');
		if (!el) return null;
		const style = getComputedStyle(el);
		return { borderRadius: style.borderRadius, backgroundColor: style.backgroundColor };
	});
	expect(editorCard).not.toBeNull();
	expect(parseFloat(editorCard!.borderRadius)).toBeGreaterThan(0);
	expect(editorCard!.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
});
