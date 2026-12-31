import { randomBytes } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';

const flowCookie = dev ? 'google_flow' : '__Host-google_flow';
const lifetime = 600;
const flowSchema = z.object({
  state: z.string().length(43),
  nonce: z.string().length(43),
  verifier: z.string().min(43).max(128),
  expires: z.number(),
  destination: z.enum(['/dashboard', '/dashboard/invitations'])
});

export function googleConfig(url: URL) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = env.GOOGLE_REDIRECT_URI?.trim();
  if (!clientId || !clientSecret || redirectUri !== url.origin + '/auth/google/callback') return null;
  if (url.protocol !== 'https:' && !(dev && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
  return { clientId, clientSecret, redirectUri };
}

type Config = NonNullable<ReturnType<typeof googleConfig>>;

export async function beginGoogle(config: Config, cookies: Cookies, destination: string) {
  const client = new OAuth2Client(config);
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const state = randomBytes(32).toString('base64url');
  const nonce = randomBytes(32).toString('base64url');
  const target = new URL(client.generateAuthUrl({
    scope: ['openid', 'email'], prompt: 'select_account', state,
    code_challenge: codeChallenge, code_challenge_method: CodeChallengeMethod.S256
  }));
  target.searchParams.set('nonce', nonce);
  cookies.set(flowCookie, JSON.stringify({
    state, nonce, verifier: codeVerifier, expires: Date.now() + lifetime * 1000, destination
  }), { path: '/', httpOnly: true, secure: !dev || config.redirectUri.startsWith('https:'), sameSite: 'lax', maxAge: lifetime });
  return target.href;
}

export async function finishGoogle(config: Config, cookies: Cookies, url: URL) {
  const raw = cookies.get(flowCookie);
  cookies.delete(flowCookie, { path: '/', secure: !dev || url.protocol === 'https:' });
  if (!raw) return null;
  const flow = flowSchema.parse(JSON.parse(raw));
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096 || url.searchParams.has('error') ||
    flow.expires <= Date.now() || flow.state !== url.searchParams.get('state')) return null;

  const client = new OAuth2Client(config);
  const { tokens } = await client.getToken({ code, codeVerifier: flow.verifier });
  if (!tokens.id_token) return null;
  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: config.clientId });
  const claims = ticket.getPayload();
  if (!claims || claims.nonce !== flow.nonce || claims.email_verified !== true) return null;
  return {
    subject: z.string().min(1).max(255).parse(claims.sub),
    email: z.email().max(254).parse(claims.email).toLowerCase(),
    destination: flow.destination
  };
}
