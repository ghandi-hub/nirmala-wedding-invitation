import { error, fail } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';
import { uploadInvitationMedia } from '$lib/server/services/media';
export const load:PageServerLoad=async({locals,params})=>{if(!locals.user?.id)error(403,'Akses ditolak');const [row]=await getDatabase().select({id:invitations.id,title:invitations.title,slug:invitations.slug,status:invitations.status,closingText:invitations.closingText,revision:invitations.revision,rsvpEnabled:invitations.rsvpEnabled,wishesEnabled:invitations.wishesEnabled}).from(invitations).innerJoin(memberships,eq(memberships.workspaceId,invitations.workspaceId)).where(and(eq(memberships.userId,locals.user.id),eq(invitations.id,params.id)));if(!row)error(404,'Undangan tidak ditemukan');return{invitation:row};};

export const actions = {
	upload: async ({ locals, params, request }) => {
		if (!locals.user?.id) return fail(403, { message: 'Akses dashboard ditolak.' });
		const form = await request.formData();
		const file = form.get('file');
		let result;
		try {
			result = await uploadInvitationMedia(getDatabase(), locals.user.id, params.id, file as File, String(form.get('role') ?? ''), Number(form.get('position') ?? 0), String(form.get('altText') ?? ''));
		} catch (error) {
			console.error({ event: 'media_upload_failed', error: error instanceof Error ? error.message : 'unknown' });
			return fail(500, { message: 'Media gagal disimpan. Periksa object storage dan coba lagi.' });
		}
		return result.ok ? { message: 'Media berhasil diunggah.' } : fail(result.status, { message: result.message });
	}
};
