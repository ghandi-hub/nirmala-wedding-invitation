import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { seed } from './fixtures';

if (existsSync('.env')) loadEnvFile();
const action = process.argv[2];
if (!action || !['test', 'migrate', 'seed'].includes(action)) throw Error('Perintah tidak valid.');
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
  if (action === 'seed') await seed(db);
  else await migrate(db, { migrationsFolder: './drizzle' });
  console.log(action, expected, 'selesai');
} catch {
  console.error('Operasi database gagal. Periksa koneksi, migrasi dan target lokal.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
