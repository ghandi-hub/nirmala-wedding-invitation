import { error } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';
export const load:PageServerLoad=async({locals,params})=>{if(!locals.user?.id)error(403,'Akses ditolak');const [row]=await getDatabase().select({id:invitations.id,title:invitations.title,slug:invitations.slug,status:invitations.status,closingText:invitations.closingText,revision:invitations.revision,rsvpEnabled:invitations.rsvpEnabled,wishesEnabled:invitations.wishesEnabled}).from(invitations).innerJoin(memberships,eq(memberships.workspaceId,invitations.workspaceId)).where(and(eq(memberships.userId,locals.user.id),eq(invitations.id,params.id)));if(!row)error(404,'Undangan tidak ditemukan');return{invitation:row};};
