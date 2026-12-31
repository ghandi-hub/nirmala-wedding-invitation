import { redirect } from '@sveltejs/kit';
import { finishGoogle, googleConfig } from '$lib/server/auth/google';
import { googleSession } from '$lib/server/auth/google-session';
import { setSessionCookie } from '$lib/server/auth/session';
import { getDatabase } from '$lib/server/db/client';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies, url, locals }) => {
  if (locals.user) redirect(303, '/dashboard');
  const config = googleConfig(url);
  if (!config) redirect(303, '/login?google=failed');
  let destination = '/login?google=failed';
  try {
    const identity = await finishGoogle(config, cookies, url);
    if (identity) {
      const token = await googleSession(getDatabase(), identity.subject, identity.email);
      if (token) {
        setSessionCookie(cookies, token, url);
        destination = identity.destination;
      } else {
        destination = '/login?google=unavailable';
      }
    } else if (url.searchParams.get('error') === 'access_denied') {
      destination = '/login?google=cancelled';
    }
  } catch {
    console.warn({ event: 'google_auth_failed' });
  }
  redirect(303, destination);
};
