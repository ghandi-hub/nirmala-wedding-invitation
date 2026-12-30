import { loadEnvFile } from 'node:process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { fixture, seed } from './fixtures';
import { guests } from '../src/lib/server/db/schema';

if (existsSync('.env')) loadEnvFile();
const action = process.argv[2];
if (!action || !['test', 'migrate', 'seed', 'guest'].includes(action)) throw Error('Perintah tidak valid.');
const testing = action === 'test';
const connectionString = testing ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
const expected = testing ? 'wedding_test' : 'wedding_dev';
function localDatabase(value: string | undefined) {
  if (!value || process.env.NODE_ENV === 'production') return false;
  const url = URL.parse(value);
  return url && ['postgresql:', 'postgres:'].includes(url.protocol) &&
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
    url.pathname === '/' + expected && !url.search && !url.hash;
}
if (!localDatabase(connectionString)) throw Error('Butuh database lokal ' + expected);
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000 });
try {
  const result = await pool.query('SELECT current_database() AS name');
  if (result.rows[0].name !== expected) throw Error('Target database salah.');
  const db = drizzle(pool);
  if (action === 'guest') {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const folder = join(homedir(), '.wedding-local');
    mkdirSync(folder, { recursive:true, mode:0o700 });
    const url = 'http://127.0.0.1:4173/invitation/awan-dan-embun?guest=' + token;
    await db.transaction(async tx => {
      await tx.insert(guests).values({
        id:'00000000-0000-4000-8000-000000000060', invitationId:fixture.published,
        displayName:'Rani dan Dimas', maxAttendees:2, tokenHash
      }).onConflictDoUpdate({target:guests.id, set:{tokenHash,revokedAt:null}});
      writeFileSync(join(folder,'rsvp.html'),
        '<!doctype html><html lang="id"><meta charset="utf-8"><title>RSVP lokal</title>' +
        '<a rel="noreferrer" href="' + url + '">Buka undangan pribadi untuk mencoba RSVP</a></html>',
        {mode:0o600});
    });
  }
  else if (action === 'seed') await seed(db);
  else {
    await migrate(db, { migrationsFolder: './drizzle' });
    if (testing) await seed(db);
  }
  console.log(action, expected, 'selesai');
} catch {
  console.error('Operasi database gagal. Periksa koneksi, migrasi dan target lokal.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
