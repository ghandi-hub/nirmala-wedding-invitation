import { themeMetadataSchema, type ThemeManifest } from '../contract';
import { artSundaSettingsSchema, type ArtSundaSettings } from '../art-sunda/manifest';

export const artSundaBlue: ThemeManifest<ArtSundaSettings> = Object.freeze({
  ...themeMetadataSchema.parse({
    id: 'art-sunda-blue',
    slug: 'art-sunda-blue',
    displayName: 'Art Sunda Blue',
    category: 'Art Adat',
    version: '1.0.0',
    previewAsset: '/themes/art-sunda-blue/cover.webp',
    features: ['audio', 'countdown', 'gallery', 'stories', 'gifts', 'rsvp', 'wishes'],
    motion: 'full',
    assets: [
      { role: 'opening', path: '/themes/art-sunda-blue/opening.mp4', required: false },
      { role: 'crest', path: '/themes/art-sunda-blue/bloom.svg', required: false },
      { role: 'cover', path: '/themes/art-sunda-blue/cover.webp', required: true },
      { role: 'flowers', path: '/themes/art-sunda-blue/sapphire-ornament.webp', required: false }
    ]
  }),
  defaults: Object.freeze(artSundaSettingsSchema.parse({ accentColor: '#9acbff', ornaments: true })),
  settingsSchema: artSundaSettingsSchema,
  loadRenderer: () => import('./Theme.svelte')
});
