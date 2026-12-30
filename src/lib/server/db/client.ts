import { env } from '$env/dynamic/private';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';

function createDatabase() {
  if (!env.DATABASE_URL) throw new Error('Konfigurasi database belum tersedia.');
  const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000
  });
  pool.on('error', () => console.error({ event: 'database_connection_error' }));
  return drizzle(pool);
}

let database: ReturnType<typeof createDatabase> | undefined;
export function getDatabase() {
  return database ??= createDatabase();
}
