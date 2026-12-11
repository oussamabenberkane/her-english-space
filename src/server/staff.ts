import { createHash } from "node:crypto";
import type { Actor } from "@/server/access";
import { AppError, maybeOne, one, tx, type Row } from "@/server/db";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const DAY_MS = 86_400_000;

export async function createStaffInvitation(actor: Actor, email: string, role: string, token: string, expiresAt: Date): Promise<Row> {
  const cleanEmail = email.trim().toLowerCase();
  if ((role !== "teacher" && role !== "admin") || !/^[^@ ]+@[^@ ]+\.[^@ ]+$/.test(cleanEmail) || token.length < 32 || expiresAt.getTime() <= Date.now() || expiresAt.getTime() > Date.now() + 30 * DAY_MS) throw new AppError("VALIDATION");
  return tx(async (client) => {
    const invitation = await one(client,
      "insert into staff_invitations(email, role, token_digest, expires_at, inviter_id) values ($1, $2::app_role, $3, $4, $5) returning id, email, role, expires_at, inviter_id, accepted_by, accepted_at, created_at",
      [cleanEmail, role, digest(token), expiresAt.toISOString(), actor.id]);
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'staff_invited', 'staff_invitation', $2)", [actor.id, invitation.id]);
    return invitation;
  });
}

/** One-use token; the signed-in user's Google-verified email must match the invited email. */
export async function acceptStaffInvitation(actor: Actor, token: string): Promise<Row> {
  if (token.length < 32) throw new AppError("FORBIDDEN");
  return tx(async (client) => {
    const user = await maybeOne(client, `select lower(email) as email from users where id = $1 and "emailVerified" is not null`, [actor.id]);
    const invitation = await maybeOne(client, "select * from staff_invitations where token_digest = $1 and accepted_at is null and expires_at > now() for update", [digest(token)]);
    if (!invitation || !user?.email || invitation.email.toLowerCase() !== user.email) throw new AppError("FORBIDDEN");
    const profile = await one(client, "update profiles set role = $2::app_role, updated_at = now() where id = $1 returning *", [actor.id, invitation.role]);
    await client.query("update staff_invitations set accepted_at = now(), accepted_by = $2 where id = $1", [invitation.id, actor.id]);
    if (invitation.role === "teacher") await client.query("insert into teacher_profiles(user_id) values ($1) on conflict do nothing", [actor.id]);
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'invitation_accepted', 'staff_invitation', $2)", [actor.id, invitation.id]);
    return profile;
  });
}
