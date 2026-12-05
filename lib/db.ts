import 'server-only';
import { Pool, type PoolConfig } from 'pg';
import { attachDatabasePool } from '@vercel/functions';

function databaseConfig(): PoolConfig {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (connectionString) {
    let url: URL;
    try {
      url = new URL(connectionString);
      if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error();
    } catch {
      throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
    }
    // pg URL SSL options override the ssl object. Enforce certificate verification
    // here, including when the provider URL contains sslmode=require.
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl', 'uselibpqcompat']) {
      url.searchParams.delete(key);
    }
    // PgBouncer rejects untracked startup settings. Cloud server timeouts are
    // provisioned at database level; query_timeout remains a client-side bound.
    for (const key of ['options', 'statement_timeout', 'lock_timeout', 'idle_in_transaction_session_timeout']) {
      url.searchParams.delete(key);
    }
    return { connectionString: url.toString(), ssl: { rejectUnauthorized: true } };
  }

  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || '5432');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid TCP port.');
  }
  const local = ['localhost', '127.0.0.1', '::1'].includes(host);
  return {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host,
    port,
    database: process.env.DB_NAME,
    ssl: local ? false : { rejectUnauthorized: true },
  };
}

// Reuse one small pool per process, including across development hot reloads.
const globalForDatabase = globalThis as typeof globalThis & { hospitalPool?: Pool };
const pool = globalForDatabase.hospitalPool ?? new Pool({
  ...databaseConfig(),
  max: 5,
  idleTimeoutMillis: 5_000,
  connectionTimeoutMillis: 10_000,
  ...(process.env.DATABASE_URL?.trim() ? {} : { statement_timeout: 30_000 }),
  query_timeout: 35_000,
  allowExitOnIdle: true,
});

if (!globalForDatabase.hospitalPool) {
  // Do not log driver errors: they can contain connection or record details.
  pool.on('error', () => console.error('An idle database connection failed.'));
  if (process.env.VERCEL === '1') attachDatabasePool(pool);
  globalForDatabase.hospitalPool = pool;
}

export default pool;
