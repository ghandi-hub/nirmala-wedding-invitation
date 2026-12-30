import { fail } from '@sveltejs/kit';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { createGuest } from '$lib/server/services/guests';
import { getDatabase } from '$lib/server/db/client';
import { guests, invitations, memberships } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const userId = locals.user!.id;
  const db = getDatabase();
  const owned = await db.select({ id: invitations.id, title: invitations.title, slug: invitations.slug }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).where(and(eq(memberships.userId, userId), isNull(invitations.deletedAt)));
  const invitationId = url.searchParams.get('invitation') ?? owned[0]?.id;
  const rows = invitationId ? await db.select({ id: guests.id, displayName: guests.displayName, maxAttendees: guests.maxAttendees, revokedAt: guests.revokedAt }).from(guests).where(eq(guests.invitationId, invitationId)).orderBy(desc(guests.createdAt)) : [];
  return { invitations: owned, selectedId: invitationId, guests: rows };
};

export const actions: Actions = {
  create: async ({ request, locals, url }) => {
    const form = await request.formData();
    const result = await createGuest(getDatabase(), locals.user!.id, String(form.get('invitationId') ?? url.searchParams.get('invitation') ?? ''), String(form.get('displayName') ?? ''), Number(form.get('maxAttendees') ?? 1));
    if (!result.ok) return fail(result.status, { message: result.message });
    return { message: `Tamu dibuat. Link personal: /invitation/ (token: ${result.token})` };
  }
};
