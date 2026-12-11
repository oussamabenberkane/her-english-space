import { NextRequest } from "next/server";
import { requireActor } from "@/server/access";
import { handle } from "@/server/http";

// Static route: it wins over the Auth.js catch-all (api/auth/[...nextauth]) and the API catch-all (api/[...path]).
export async function GET(request: NextRequest) {
  return handle(request, async () => {
    const actor = await requireActor(undefined, { allowSuspended: true });
    return { id: actor.id, displayName: actor.displayName, avatarUrl: actor.avatarUrl, role: actor.role, status: actor.status };
  });
}
