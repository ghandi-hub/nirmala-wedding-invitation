import { error } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships } from '$lib/server/db/schema';
import { loadPreview } from '$lib/server/services/publication';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user?.id) error(403, 'Akses ditolak.');
	const [row] = await getDatabase().select({ id: invitations.id })
		.from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.where(and(eq(memberships.userId, locals.user.id), eq(invitations.id, params.id)));
	if (!row) error(404, 'Undangan tidak ditemukan.');
	const preview = await loadPreview(getDatabase(), params.id, 'Pratinjau Pemilik');
	if (!preview) error(404, 'Pratinjau tidak dapat ditampilkan.');
	return {
		...preview,
		canonical: undefined,
		socialImage: undefined
	};
};
