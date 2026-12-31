import { themeMetadataSchema, type ThemeManifest } from '../contract';
import { artSundaSettingsSchema, type ArtSundaSettings } from '../art-sunda/manifest';

export const larasati: ThemeManifest<ArtSundaSettings> = Object.freeze({
  ...themeMetadataSchema.parse({
    id: 'larasati', slug: 'larasati', displayName: 'Larasati', category: 'Art Adat',
    version: '1.0.0', previewAsset: '/themes/larasati/preview.png',
    features: ['audio', 'countdown', 'gallery', 'stories', 'gifts', 'rsvp', 'wishes'],
    motion: 'full',
    assets: [
      { role: 'opening', path: '/themes/larasati/bg-min.png', required: false },
      { role: 'cover', path: '/themes/larasati/preview.png', required: true },
      { role: 'frame', path: '/themes/larasati/orn-frame-2-min.png', required: true }
    ]
  }),
  defaults: Object.freeze(artSundaSettingsSchema.parse({ accentColor: '#613947', ornaments: true })),
  settingsSchema: artSundaSettingsSchema,
  loadRenderer: () => import('./Theme.svelte')
});
