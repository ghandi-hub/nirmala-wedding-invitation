import type { Handle, HandleServerError } from '@sveltejs/kit';
import { getDatabase } from '$lib/server/db/client';
import { getSessionUser, sessionCookie } from '$lib/server/auth/session';
import { memberships } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const handle: Handle = async ({event, resolve}) => {
  event.locals.user = await getSessionUser(getDatabase(), event.cookies.get(sessionCookie));
  event.locals.userId = event.locals.user?.id;
  if (event.locals.user) {
    const [membership] = await getDatabase().select({ workspaceId: memberships.workspaceId })
      .from(memberships).where(eq(memberships.userId, event.locals.user.id)).limit(1);
    event.locals.workspaceId = membership?.workspaceId;
  }
  const response = await resolve(event);
  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('x-frame-options', event.url.pathname.startsWith('/preview/') ? 'SAMEORIGIN' : 'DENY');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('cross-origin-opener-policy', 'same-origin');
  if (event.url.pathname.startsWith('/invitation/') || event.url.pathname.startsWith('/dashboard') ||
    event.url.pathname === '/login' || event.url.pathname.startsWith('/auth/')) {
    response.headers.set('cache-control', 'private, no-store');
    response.headers.set('referrer-policy', 'no-referrer');
    if (event.url.pathname.startsWith('/invitation/')) response.headers.set('x-robots-tag', 'noindex');
  }
  return response;
};

export const handleError: HandleServerError = ({event, status}) => {
  console.error({ event: 'request_failed', route: event.route.id, status });
  return {message: 'Halaman belum dapat dimuat. Silakan coba lagi.'};
};
