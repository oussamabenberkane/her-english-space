import type { Role } from "@/contracts/domain";
import { AppError, db, maybeOne } from "@/server/db";
import { requireUser } from "@/server/session";

export type Actor = { id: string; role: Role; status: string; displayName: string; avatarUrl: string | null };

/**
 * Loads the caller's profile and enforces role and active status.
 * `allowSuspended` is only for reads the old SQL layer also allowed for suspended accounts (profile, notifications, own bookings).
 */
export async function requireActor(roles?: Role[], options: { allowSuspended?: boolean } = {}): Promise<Actor> {
  const user = await requireUser();
  const row = await maybeOne(db, "select id, role, status, display_name, avatar_url from profiles where id = $1", [user.id]);
  if (!row) throw new AppError("UNAUTHENTICATED");
  const actor: Actor = { id: row.id, role: row.role, status: row.status, displayName: row.display_name, avatarUrl: row.avatar_url };
  if (!options.allowSuspended && actor.status !== "active") throw new AppError("FORBIDDEN");
  if (roles && !roles.includes(actor.role)) throw new AppError("FORBIDDEN");
  return actor;
}
