import { themeMetadataSchema, type ThemeManifest } from '../contract';
import { artSundaSettingsSchema, type ArtSundaSettings } from '../art-sunda/manifest';

export const anselma: ThemeManifest<ArtSundaSettings> = Object.freeze({
  ...themeMetadataSchema.parse({
    id: 'anselma', slug: 'anselma', displayName: 'Sekar Arum', category: 'Romantis',
    version: '1.0.0', previewAsset: '/themes/anselma/source/bg-cover.png',
    features: ['audio', 'countdown', 'gallery', 'stories', 'gifts', 'rsvp', 'wishes'],
    motion: 'full',
    assets: [
      { role: 'opening', path: '/themes/anselma/source/vid-mb.mp4', required: false },
      { role: 'cover', path: '/themes/anselma/source/bg-cover.png', required: true },
      { role: 'frame', path: '/themes/anselma/source/frame-cover.png', required: true }
    ]
  }),
  defaults: Object.freeze(artSundaSettingsSchema.parse({ accentColor: '#842d29', ornaments: true })),
  settingsSchema: artSundaSettingsSchema,
  loadRenderer: () => import('./Theme.svelte')
});
