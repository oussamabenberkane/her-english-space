// Applies db/migrations/*.sql in filename order, once each. Usage: node --env-file=.env.local scripts/migrate.mjs
import { readdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set."); process.exit(1); }
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");
const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();

const pool = new Pool({ connectionString: url });
const client = await pool.connect();
try {
  await client.query("select pg_advisory_lock(727001)");
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
  for (const name of files) {
    if (done.has(name)) continue;
    const sql = await readFile(join(dir, name), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into schema_migrations(name) values ($1)", [name]);
      await client.query("commit");
      console.log(`applied ${name}`);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      console.error(`failed ${name}: ${error instanceof Error ? error.message : error}`);
      process.exitCode = 1;
      break;
    }
  }
  await client.query("select pg_advisory_unlock(727001)").catch(() => {});
} finally {
  client.release();
  await pool.end();
}
