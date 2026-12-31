import { fail, redirect } from '@sveltejs/kit';
import { beginGoogle, googleConfig } from '$lib/server/auth/google';
import { eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { users } from '$lib/server/db/schema';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { verifyPassword } from '$lib/server/auth/password';
import type { Actions, PageServerLoad } from './$types';

function destination(url: URL) {
  return url.searchParams.get('redirect') === '/dashboard/invitations' ? '/dashboard/invitations' : '/dashboard';
}

export const load: PageServerLoad = ({ locals, url }) => {
  if (locals.user) redirect(303, destination(url));
  const error = url.searchParams.get('google');
  return {
    googleEnabled: !!googleConfig(url),
    message: error === 'cancelled' ? 'Proses masuk dengan Google dibatalkan.'
      : error === 'unavailable' ? 'Akun ini tidak bisa masuk dengan Google. Jika sudah punya akun, gunakan email dan kata sandi.'
      : error === 'failed' ? 'Belum bisa masuk dengan Google. Silakan coba lagi.' : null
  };
};

// Bounded per-process window for both sign-in methods.
const attempts = new Map<string, { until: number; count: number }>();
function allowed(address: string) {
  const now = Date.now();
  const current = attempts.get(address);
  if (current && current.until > now) return ++current.count <= 120;
  if (attempts.size >= 4096) {
    for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key);
    if (attempts.size >= 4096) return false;
  }
  attempts.set(address, { until: now + 60000, count: 1 });
  return true;
}

export const actions = {
  default: async ({ request, cookies, url, getClientAddress, locals }) => {
    if (locals.user) redirect(303, destination(url));
    if (!allowed(getClientAddress())) return fail(429, { message: 'Terlalu banyak percobaan. Coba lagi sebentar.' });
    const form = await request.formData();
    if (form.get('provider') === 'google') {
      const config = googleConfig(url);
      if (!config) return fail(503, { message: 'Google belum tersedia. Silakan masuk dengan email.' });
      redirect(303, await beginGoogle(config, cookies, destination(url)));
    }
    const email = String(form.get('email') ?? '').trim().toLowerCase();
    const password = String(form.get('password') ?? '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 8) {
      return fail(400, { message: 'Email atau kata sandi tidak valid.' });
    }
    const [user] = await getDatabase().select().from(users).where(eq(users.emailNormalized, email));
    if (!user?.passwordHash || user.disabledAt || !(await verifyPassword(password, user.passwordHash))) {
      return fail(401, { message: 'Email atau kata sandi salah.' });
    }
    const token = await createSession(getDatabase(), user.id);
    setSessionCookie(cookies, token, url);
    redirect(303, destination(url));
  }
} satisfies Actions;
