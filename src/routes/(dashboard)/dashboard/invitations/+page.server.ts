import { and, eq, isNull } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async ({locals}) => {
  const userId=locals.user?.id;
  const rows=userId?await getDatabase().select({id:invitations.id,title:invitations.title,slug:invitations.slug,status:invitations.status,updatedAt:invitations.updatedAt,revision:invitations.revision}).from(invitations).innerJoin(memberships,eq(memberships.workspaceId,invitations.workspaceId)).where(and(eq(memberships.userId,userId),isNull(invitations.deletedAt))):[];
  return {invitations:rows};
};

export const actions: Actions = {
  delete: async ({ request, locals }) => {
    const invitationId = String((await request.formData()).get('invitationId') ?? '');
    if (!invitationId || !locals.user) return fail(400, { message: 'Undangan tidak valid.' });
    const db = getDatabase();
    const scope = await db.select({ id: invitations.id }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).where(and(eq(invitations.id, invitationId), eq(memberships.userId, locals.user.id), isNull(invitations.deletedAt)));
    if (!scope[0]) return fail(404, { message: 'Undangan tidak ditemukan.' });
    // Draft yang diarsipkan tetap harus memenuhi constraint publikasi: publishedAt dikosongkan.
    const result = await db.update(invitations).set({ deletedAt: new Date(), status: 'draft', publishedAt: null }).where(and(eq(invitations.id, invitationId), isNull(invitations.deletedAt))).returning({ id: invitations.id });
    if (!result[0]) return fail(404, { message: 'Undangan tidak ditemukan.' });
    return { message: 'Undangan dipindahkan ke arsip.' };
  }
};
