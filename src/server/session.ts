import { AppError } from "@/server/db";

export type SessionUser = { id: string };

/**
 * Identity of the signed-in user for the current request.
 * TODO(Task 7): replace with the Auth.js cookie session (`auth()`), returning the users.id.
 * Until then every authenticated endpoint answers UNAUTHENTICATED.
 */
export async function requireUser(): Promise<SessionUser> {
  throw new AppError("UNAUTHENTICATED");
}
