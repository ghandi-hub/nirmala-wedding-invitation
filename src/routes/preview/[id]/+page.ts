import { error } from '@sveltejs/kit';
import { resolveTheme } from '$lib/themes/registry';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ data }) => {
  const theme = resolveTheme(data.themeSlug, data.version);
  if (!theme.loadRenderer) error(404, 'Tema tidak tersedia.');
  const { default: Renderer } = await theme.loadRenderer();
  return { ...data, Renderer };
};
