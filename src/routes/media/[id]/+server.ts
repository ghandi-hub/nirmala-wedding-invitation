import { error } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, invitationMedia, mediaAssets, memberships, themes, themeVersions } from '$lib/server/db/schema';
import { getObjectStorage } from '$lib/server/storage/minio';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) error(404);
  const db = getDatabase();
  const [asset] = await db.select({
    key: mediaAssets.objectKey, mime: mediaAssets.mimeType, status: invitations.status,
    themeEnabled: themes.enabled, workspaceId: invitations.workspaceId, attached: invitationMedia.id
  }).from(mediaAssets)
    .innerJoin(invitations, eq(invitations.id, mediaAssets.invitationId))
    .leftJoin(invitationMedia, and(eq(invitationMedia.assetId, mediaAssets.id), eq(invitationMedia.invitationId, invitations.id)))
    .innerJoin(themeVersions, eq(themeVersions.id, invitations.themeVersionId))
    .innerJoin(themes, eq(themes.id, themeVersions.themeId))
    .where(and(eq(mediaAssets.id, params.id), eq(mediaAssets.status, 'ready'), isNull(invitations.deletedAt)));
  if (!asset) error(404);
  if (asset.status !== 'published' || !asset.themeEnabled || !asset.attached) {
    if (!locals.user?.id) error(404);
    const [member] = await db.select({ id: memberships.userId }).from(memberships)
      .where(and(eq(memberships.userId, locals.user.id), eq(memberships.workspaceId, asset.workspaceId)));
    if (!member) error(404);
  }
  const object = await getObjectStorage().get(asset.key);
  if (!object) error(404);
  return new Response(object.body, { headers: {
    'content-type': asset.mime, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff'
  } });
};
