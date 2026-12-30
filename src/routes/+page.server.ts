import { eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { themes, themeVersions } from '$lib/server/db/schema';
import { listThemes } from '$lib/themes/registry';

export async function load() {
  const versions = await getDatabase()
    .select({ slug: themes.slug, version: themeVersions.version,
      enabled: themes.enabled, selectable: themeVersions.selectable })
    .from(themes)
    .innerJoin(themeVersions, eq(themes.id, themeVersions.themeId));
  const catalog = listThemes().filter(theme => theme.available && versions.some(row =>
    row.slug === theme.slug && row.version === theme.version && row.enabled && row.selectable
  ));
  return { catalog };
}
