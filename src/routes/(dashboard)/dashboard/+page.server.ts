import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;
  const rows = userId ? await getDatabase().select({ id: invitations.id, title: invitations.title, slug: invitations.slug, status: invitations.status, updatedAt: invitations.updatedAt, revision: invitations.revision }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).where(and(eq(memberships.userId, userId), isNull(invitations.deletedAt))) : [];
  return { invitations: rows };
};
