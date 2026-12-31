import { error } from '@sveltejs/kit';
import { createDemo } from '$lib/server/demo';
import { listThemes, resolveTheme } from '$lib/themes/registry';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url, setHeaders }) => {
  const entry = listThemes().find(theme => theme.slug === params.slug && theme.available);
  if (!entry) error(404, 'Tema tidak tersedia.');
  const theme = resolveTheme(entry.slug, entry.version);
  setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });
  return { themeSlug: theme.slug, version: theme.version, displayName: theme.displayName,
    previewAsset: theme.previewAsset, invitation: createDemo(url.searchParams.get('to')), settings: theme.defaults };
};
