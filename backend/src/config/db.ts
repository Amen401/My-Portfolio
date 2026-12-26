import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

/**
 * Shared PostgreSQL connection pool.
 * Always pass parameterized values ($1, $2, ...) to prevent SQL injection.
 */
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error on idle client:', err.message);
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  values?: unknown[],
): Promise<pg.QueryResult<T>> {
  return pool.query<T>(text, values);
}

export async function checkDatabaseHealth(): Promise<boolean> {
  await pool.query('SELECT 1');
  return true;
}

export async function closePool(): Promise<void> {
  await pool.end();
}
