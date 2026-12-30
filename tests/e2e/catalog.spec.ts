import { test, expect } from '@playwright/test';

for (const [width, height] of [[360,800],[390,844],[430,932],[768,1024],[1440,900]] as const) {
  test('Katalog SSR tanpa tema aktif ' + width, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) });
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height });
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    const html = await response!.text();
    expect(html).toContain('Segera hadir');
    expect(html).not.toMatch(/postgresql:|DATABASE_URL|Art Sunda|awan-dan-embun/);
    await expect(page.getByRole('heading', {name: 'Segera hadir'})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
}

