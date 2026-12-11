// One-time operator script: promotes an existing, Google-verified user to the first admin.
// The person must have signed in once so their profile exists.
// Usage: node --env-file=.env.local scripts/bootstrap-admin.mjs person@example.com
import { Pool } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
const email = process.argv[2]?.trim().toLowerCase();
if (!url || !email) { console.error("Usage: DATABASE_URL=... node scripts/bootstrap-admin.mjs <email>"); process.exit(1); }

const pool = new Pool({ connectionString: url });
const client = await pool.connect();
try {
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(727002)");
  const admins = await client.query("select 1 from profiles where role = 'admin' limit 1");
  if (admins.rowCount) throw new Error("An admin already exists. Use staff invitations instead.");
  const user = await client.query(`select id from users where lower(email) = $1 and "emailVerified" is not null`, [email]);
  if (!user.rowCount) throw new Error("No user with that verified email. Sign in with Google once first.");
  const id = user.rows[0].id;
  const updated = await client.query("update profiles set role = 'admin', updated_at = now() where id = $1", [id]);
  if (!updated.rowCount) throw new Error("User has no profile.");
  await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'first_admin_bootstrapped', 'profile', $1)", [id]);
  await client.query("commit");
  console.log(`${email} is now the first admin.`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
