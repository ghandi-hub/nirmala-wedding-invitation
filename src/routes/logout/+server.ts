import { redirect } from '@sveltejs/kit';
import { getDatabase } from '$lib/server/db/client';
import { revokeSession, sessionCookie } from '$lib/server/auth/session';

export const POST = async ({ cookies }) => {
  await revokeSession(getDatabase(), cookies.get(sessionCookie));
  cookies.delete(sessionCookie, { path: '/' });
  redirect(303, '/login');
};
