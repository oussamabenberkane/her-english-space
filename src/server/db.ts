import { Pool } from "@neondatabase/serverless";
import type { ApiError } from "@/contracts/domain";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export type Db = { query: (text: string, params?: unknown[]) => Promise<{ rows: Row[]; rowCount: number | null }> };

export class AppError extends Error {
  constructor(public code: ApiError["code"]) { super(code); }
}

let pool: Pool | undefined;
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    pool = new Pool({ connectionString });
  }
  return pool;
}

/** Single statement on any pooled connection. */
export const db: Db = { query: (text, params) => getPool().query(text, params as unknown[]) as Promise<{ rows: Row[]; rowCount: number | null }> };

/** Runs `work` inside one transaction on one connection; rolls back on any throw. */
export async function tx<T>(work: (client: Db) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await work(client as unknown as Db);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function rows(client: Db, text: string, params: unknown[] = []): Promise<Row[]> {
  return (await client.query(text, params)).rows;
}

export async function maybeOne(client: Db, text: string, params: unknown[] = []): Promise<Row | null> {
  return (await client.query(text, params)).rows[0] ?? null;
}

export async function one(client: Db, text: string, params: unknown[] = []): Promise<Row> {
  const row = await maybeOne(client, text, params);
  if (!row) throw new AppError("NOT_FOUND");
  return row;
}
