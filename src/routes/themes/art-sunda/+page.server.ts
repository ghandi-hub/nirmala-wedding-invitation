import { createDemo } from '$lib/server/demo';
import { resolveTheme } from '$lib/themes/registry';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });
  const theme = resolveTheme('art-sunda','1.0.0');
  return { invitation: createDemo(url.searchParams.get('to')), settings: theme.defaults };
};
