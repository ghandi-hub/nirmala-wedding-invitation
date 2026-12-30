import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(nodeScrypt) as unknown as (
  password: string, salt: string, keylen: number, options: { N: number; r: number; p: number }
) => Promise<Buffer>;
const N = 16384;
const R = 8;
const P = 1;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  const key = (await scrypt(password, salt, 32, { N, r: R, p: P })) as Buffer;
  return ['scrypt', N, R, P, salt, key.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, n, r, p, salt, encoded] = stored.split('$');
  if (algorithm !== 'scrypt' || !n || !r || !p || !salt || !encoded) return false;
  const expected = Buffer.from(encoded, 'base64url');
  const actual = (await scrypt(password, salt, expected.length, {
    N: Number(n), r: Number(r), p: Number(p)
  })) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
