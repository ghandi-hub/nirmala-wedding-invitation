import type { Handle, HandleServerError } from '@sveltejs/kit';

export const handle: Handle = async ({event, resolve}) => {
  const response = await resolve(event);
  if (!event.url.pathname.startsWith('/invitation/')) return response;
  response.headers.set('cache-control', 'private, no-store');
  response.headers.set('referrer-policy', 'no-referrer');
  response.headers.set('x-robots-tag', 'noindex');
  return response;
};

export const handleError: HandleServerError = ({event, status}) => {
  console.error({ event: 'request_failed', route: event.route.id, status });
  return {message: 'Halaman belum dapat dimuat. Silakan coba lagi.'};
};
