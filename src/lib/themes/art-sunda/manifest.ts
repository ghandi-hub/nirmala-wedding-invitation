import { z } from 'zod';
import { themeMetadataSchema, type ThemeManifest } from '../contract';

export const artSundaSettingsSchema = z.strictObject({
	accentColor: z.string().regex(/^#[a-fA-F0-9]{6}$/),
	ornaments: z.boolean()
});
export type ArtSundaSettings = z.output<typeof artSundaSettingsSchema>;

// Production visibility also requires a selectable database version.
export const artSunda: ThemeManifest<ArtSundaSettings> = Object.freeze({
	...themeMetadataSchema.parse({
		id: 'art-sunda',
		slug: 'art-sunda',
		displayName: 'Art Sunda',
		category: 'Art Adat',
		version: '1.0.0',
		previewAsset: '/themes/art-sunda/cover.webp',
		features: ['audio', 'countdown', 'gallery', 'stories', 'gifts', 'rsvp', 'wishes'],
		motion: 'full',
		assets: [
            { role: 'opening', path: '/themes/art-sunda/opening.mp4', required: false },
            { role: 'land', path: '/themes/art-sunda/land.webp', required: true },
            { role: 'crest', path: '/themes/art-sunda/wayang.png', required: false },
			{ role: 'cover', path: '/themes/art-sunda/cover.webp', required: true },
			{
				role: 'flowers',
				path: '/themes/art-sunda/flowers.webp',
				required: false
			}
		]
	}),
	defaults: Object.freeze(artSundaSettingsSchema.parse({ accentColor: '#564438', ornaments: true })),
	settingsSchema: artSundaSettingsSchema,
	loadRenderer: () => import('./Theme.svelte')
});
