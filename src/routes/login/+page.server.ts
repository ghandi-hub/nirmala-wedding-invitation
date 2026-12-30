import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { eq } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { users } from '$lib/server/db/schema';
import { createSession, sessionCookie } from '$lib/server/auth/session';
import { verifyPassword } from '$lib/server/auth/password';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  if (locals.user) redirect(303, '/dashboard');
};

export const actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim().toLowerCase();
    const password = String(form.get('password') ?? '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 8) {
      return fail(400, { message: 'Email atau kata sandi tidak valid.' });
    }
    const [user] = await getDatabase().select().from(users).where(eq(users.emailNormalized, email));
    if (!user || user.disabledAt || !(await verifyPassword(password, user.passwordHash))) {
      return fail(401, { message: 'Email atau kata sandi salah.' });
    }
    const token = await createSession(getDatabase(), user.id);
    cookies.set(sessionCookie, token, {
      path: '/', httpOnly: true, sameSite: 'lax',
      secure: !dev && url.protocol === 'https:', maxAge: 60 * 60 * 8
    });
    redirect(303, '/dashboard');
  }
} satisfies Actions;
