import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import { env } from './env.js';

function needsSsl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
    if (sslMode === 'require' || sslMode === 'verify-ca' || sslMode === 'verify-full') {
      return true;
    }
    const host = parsed.hostname.toLowerCase();
    return Boolean(host && host !== 'localhost' && host !== '127.0.0.1' && host !== '::1');
  } catch {
    return false;
  }
}

/**
 * Shared PostgreSQL connection pool (supports local Postgres and SSL cloud Postgres like Prisma Postgres).
 * Always pass parameterized values ($1, $2, ...) to prevent SQL injection.
 */
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ...(needsSsl(env.DATABASE_URL) ? { ssl: { rejectUnauthorized: false } } : {}),
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error on idle client:', err.message);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values?: unknown[],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, values);
}

export async function checkDatabaseHealth(): Promise<boolean> {
  await pool.query('SELECT 1');
  return true;
}

export async function closePool(): Promise<void> {
  await pool.end();
}
