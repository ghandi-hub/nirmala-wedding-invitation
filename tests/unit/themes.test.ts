import { describe, expect, it } from 'vitest';
import { themeMetadataSchema, unsupportedFeatures } from '../../src/lib/themes/contract';
import { listThemes, resolveTheme } from '../../src/lib/themes/registry';

describe('owner-approved theme registry', () => {
	it('exposes plain metadata without loading the renderer', () => {
		const themes = listThemes();
		expect(themes).toEqual([
			{
				slug: 'art-sunda',
				displayName: 'Art Sunda',
				category: 'Art Adat',
				version: '1.0.0',
				previewAsset: '/themes/art-sunda/cover.webp',
				available: true
			},
			{
				slug: 'art-sunda-blue',
				displayName: 'Art Sunda Blue',
				category: 'Art Adat',
				version: '1.0.0',
				previewAsset: '/themes/art-sunda-blue/cover.webp',
				available: true
			},
			{
				slug: 'anselma',
				displayName: 'Sekar Arum',
				category: 'Romantis',
				version: '1.0.0',
				previewAsset: '/themes/anselma/source/bg-cover.png',
				available: true
			},
			{
				slug: 'larasati',
				displayName: 'Larasati',
				category: 'Art Adat',
				version: '1.0.0',
				previewAsset: '/themes/larasati/preview.png',
				available: true
			}
		]);
		expect(JSON.parse(JSON.stringify(themes))).toEqual(themes);
	});

	it('only resolves exact approved slug and version pairs', () => {
		expect(() => resolveTheme('art-sunda', '2.0.0')).toThrow(RangeError);
		expect(() => resolveTheme('../art-sunda', '1.0.0')).toThrow(RangeError);
		expect(() => resolveTheme('art-sunda-2026', '1.0.0')).toThrow(RangeError);
	});

	it('validates settings per version and blocks arbitrary CSS', () => {
		const theme = resolveTheme('art-sunda', '1.0.0');
		expect(theme.settingsSchema.parse(theme.defaults)).toEqual(theme.defaults);
		const injected = { ...theme.defaults, accentColor: 'url(https://example.org)' };
		expect(theme.settingsSchema.safeParse(injected).success).toBe(false);
		expect(theme.settingsSchema.safeParse({ ...theme.defaults, html: '' }).success).toBe(false);
	});

	it('rejects external, traversing or cross-theme paths and duplicate features', () => {
		const { id, slug, displayName, category, version, previewAsset, features, motion, assets } =
			resolveTheme('art-sunda', '1.0.0');
		const metadata = themeMetadataSchema.parse({
			id, slug, displayName, category, version, previewAsset, features, motion, assets
		});
		for (const path of ['https://example.org/asset.jpg', '/themes/other/asset.jpg', '/themes/art-sunda/../asset.jpg']) {
			expect(themeMetadataSchema.safeParse({ ...metadata, previewAsset: path }).success).toBe(false);
		}
		expect(themeMetadataSchema.safeParse({ ...metadata, features: ['rsvp', 'rsvp'] }).success).toBe(false);
	});

	it('reports incompatible features without altering the requested set', () => {
		const requested = ['gallery', 'stories'] as const;
		expect(unsupportedFeatures({ features: ['gallery'] }, requested)).toEqual(['stories']);
		expect(requested).toEqual(['gallery', 'stories']);
	});
});
