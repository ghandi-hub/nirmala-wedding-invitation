import { error, fail, redirect } from '@sveltejs/kit';
import { createHash } from 'node:crypto';
import { dev } from '$app/environment';
import { guestDisplayName } from '$lib/domain/guests';
import { slugSchema } from '$lib/domain/invitations';
import { getDatabase } from '$lib/server/db/client';
import { loadPublication } from '$lib/server/services/publication';
import { guestAccess, submitRsvp, submitWish } from '$lib/server/services/responses';
import { createLimiter } from '$lib/server/security/limits';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

const allow = createLimiter(12, 60_000, 4096);
const missing = 'Undangan tidak tersedia atau belum diterbitkan.';
const cookieName = 'invitation_guest';

// Detect another tab switching guests. The binding never grants access.
function binding(token: string) {
  return createHash('sha256').update('rsvp-form:' + token).digest('base64url');
}

export const load: PageServerLoad = async ({ params, cookies, url }) => {
  const {slug} = params;
  if (!slugSchema.safeParse(slug).success) error(404, missing);
  const db = getDatabase();
  const path = '/invitation/' + slug;
  const incoming = url.searchParams.get('guest');
  const token = cookies.get(cookieName);
  const guest = await guestAccess(db, slug, incoming ?? token);
  if (incoming !== null) {
    if (guest) {
      cookies.set(cookieName, incoming, {
        path, httpOnly:true, secure: !dev && !['127.0.0.1','localhost'].includes(url.hostname),
        sameSite:'lax', maxAge: 24 * 3600
      });
    } else {
      cookies.delete(cookieName, { path });
    }
    redirect(303, path);
  }
  const data = await loadPublication(db,slug, guest?.displayName ?? guestDisplayName(url.searchParams));
  if (!data) error(404, missing);
  if (guest && token) {
    data.invitation.rsvp.maxAttendees = guest.maxAttendees;
    data.invitation.rsvp.formBinding = binding(token);
  }
  return {
    ...data,
    canonical: url.origin + path,
    socialImage: data.socialImage ? new URL(data.socialImage,url.origin).href : undefined
  };
};

async function respond(event: RequestEvent, kind: 'rsvp' | 'wish') {
  if (!allow(kind + ':' + event.getClientAddress())) {
    return fail(429, { message:'Terlalu banyak percobaan. Coba lagi dalam satu menit.' });
  }
  const request = event.request;
  if (Number(request.headers.get('content-length')) > 32768) {
    return fail(413, {message:'Kiriman terlalu panjang.'});
  }
  let data: FormData;
  try { data = await request.formData(); }
  catch { return fail(400,{message:'Formulir tidak valid.'}); }
  const token = event.cookies.get(cookieName);
  if (kind === 'rsvp' && token && data.get('formBinding') !== binding(token)) {
    return fail(409, {message:'Tautan tamu berubah. Buka kembali tautan pribadi Anda.'});
  }
  const submit = kind === 'rsvp' ? submitRsvp : submitWish;
  const result = await submit(getDatabase(),event.params.slug,token,data);
  if (!result.ok) return fail(result.status,{message:result.message});
  return {message:kind === 'rsvp' ? 'Konfirmasi kehadiran tersimpan.' : 'Ucapan diterima dan menunggu persetujuan.'};
}

export const actions = {
  rsvp: event => respond(event,'rsvp'),
  wish: event => respond(event,'wish')
} satisfies Actions;
