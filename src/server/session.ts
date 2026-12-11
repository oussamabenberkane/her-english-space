import { auth } from "@/auth";
import { AppError } from "@/server/db";

export type SessionUser = { id: string };

/** Identity of the signed-in user, from the Auth.js session cookie. Throws UNAUTHENTICATED when there is none. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new AppError("UNAUTHENTICATED");
  return { id };
}
