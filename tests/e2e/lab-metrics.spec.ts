import { test, expect } from '@playwright/test';

test('lab metrics: LCP, CLS, transfer size', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/invitation/awan-dan-embun?to=Sapa+Tamu', { waitUntil: 'load' });
	const metrics = await page.evaluate(async () => {
		const lcp = await new Promise<number>((resolve) => {
			let value = 0;
			new PerformanceObserver((list) => {
				for (const entry of list.getEntries()) value = entry.startTime;
			}).observe({ type: 'largest-contentful-paint', buffered: true });
			setTimeout(() => resolve(value), 1500);
		});
		const cls = await new Promise<number>((resolve) => {
			let value = 0;
			new PerformanceObserver((list) => {
				for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
					if (!entry.hadRecentInput) value += entry.value ?? 0;
				}
			}).observe({ type: 'layout-shift', buffered: true });
			setTimeout(() => resolve(value), 1500);
		});
		const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
		const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
		return {
			lcp: Math.round(lcp),
			cls: Number(cls.toFixed(4)),
			ttfb: Math.round(nav.responseStart),
			domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
			transferBytes: resources.reduce((total, r) => total + (r.transferSize || 0), 0) + (nav.transferSize || 0),
			requests: resources.length + 1
		};
	});
	console.log('LAB_METRICS ' + JSON.stringify(metrics));
	expect(metrics.lcp).toBeGreaterThan(0);
});
