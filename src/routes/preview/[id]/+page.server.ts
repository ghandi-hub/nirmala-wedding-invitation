import { error } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import { loadPreview } from '$lib/server/services/publication';
import { loadStudio } from '$lib/server/services/studio';
import { emptyStudioPreview, studioPreview } from '$lib/domain/studio-preview';
import { artSunda } from '$lib/themes/art-sunda/manifest';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, setHeaders, url }) => {
  if (!locals.user) error(403, 'Akses ditolak.');
  const db = getDatabase();
  const [row] = await db.select({ id: invitations.id }).from(invitations)
    .innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
    .where(and(eq(memberships.userId, locals.user.id), eq(invitations.id, params.id), isNull(invitations.deletedAt)));
  if (!row) error(404, 'Undangan tidak ditemukan.');
  setHeaders({ 'cache-control': 'private, no-store' });
  const studio = url.searchParams.get('studio') === '1';
  const preview = await loadPreview(db, row.id, 'Pratinjau Pemilik');
  if (studio) {
    const draft = await loadStudio(db, row.id);
    if (!draft) error(404, 'Undangan tidak ditemukan.');
    const base = preview?.invitation ?? emptyStudioPreview(draft.state.slug);
    return {
      themeSlug: preview?.themeSlug ?? artSunda.slug,
      version: preview?.version ?? artSunda.version,
      settings: preview?.settings ?? artSunda.defaults,
      invitation: studioPreview(base, draft.state),
      studio
    };
  }
  if (!preview) error(404, 'Pratinjau tidak tersedia.');
  return { ...preview, studio };
};
