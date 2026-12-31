import { error, json } from '@sveltejs/kit';
import { and, eq, isNull, ne } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships, users } from '$lib/server/db/schema';
import { slugSchema } from '$lib/domain/invitations';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.user) error(403);
  const db = getDatabase();
  const [owned] = await db.select({ id: invitations.id }).from(invitations)
    .innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(invitations.id, params.id), eq(memberships.userId, locals.user.id), isNull(users.disabledAt), isNull(invitations.deletedAt)));
  if (!owned) error(404);
  const slug = slugSchema.safeParse(url.searchParams.get('slug'));
  if (!slug.success) return json({ available: false });
  const [used] = await db.select({ id: invitations.id }).from(invitations)
    .where(and(eq(invitations.slug, slug.data), ne(invitations.id, params.id)));
  return json({ available: !used }, { headers: { 'cache-control': 'private, no-store' } });
};
