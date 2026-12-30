import { z } from 'zod';
import { themeMetadataSchema, type ThemeManifest } from '../contract';

const settingsSchema = z.strictObject({
	accentColor: z.string().regex(/^#[a-fA-F0-9]{6}$/),
	ornaments: z.boolean()
});
export type ArtSundaSettings = z.output<typeof settingsSchema>;

// These paths describe planned assets. No production rendering until assets and UI are ready.
export const artSunda: ThemeManifest<ArtSundaSettings> = Object.freeze({
	...themeMetadataSchema.parse({
		id: 'art-sunda',
		slug: 'art-sunda',
		displayName: 'Art Sunda',
		category: 'Art Adat',
		version: '1.0.0',
		previewAsset: null,
		features: ['audio', 'countdown', 'gallery', 'stories', 'gifts', 'rsvp', 'wishes'],
		motion: 'full',
		assets: [
			{ role: 'cover', path: '/themes/art-sunda/images/cover.jpg', required: true },
			{
				role: 'flowers',
				path: '/themes/art-sunda/ornaments/bunga-minang.png',
				required: false
			}
		]
	}),
	defaults: Object.freeze(settingsSchema.parse({ accentColor: '#564438', ornaments: true })),
	settingsSchema,
	loadRenderer: null
});
