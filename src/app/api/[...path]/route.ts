import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { db, errorResponse, ok, readBody, requireToken, rpc, stringField, uuidField } from "@/server/supabase";

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    const path = (await context.params).path;
    const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
    if (path.length === 1 && path[0] === "offerings") {
      return ok(await rpc("list_public_offerings", null, {}));
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "sessions") {
      return ok(await rpc("list_public_sessions", null, { p_offering_id: uuidField(path[1]) }));
    }
    if (path.length === 1 && path[0] === "bookings") {
      requireToken(request);
      return ok(await db("bookings?select=id,student_id,session_id,status,reserved_at,expires_at,confirmed_at&order=reserved_at.desc", token));
    }
    if (path.length === 3 && path[0] === "conversations" && path[2] === "messages") {
      requireToken(request);
      return ok(await rpc("thread_messages", token, { p_conversation_id: uuidField(path[1]) }));
    }
    if (path.length === 2 && path[0] === "auth" && path[1] === "profile") {
      requireToken(request);
      return ok(await rpc("current_profile", token, {}));
    }
    throw new Error("NOT_FOUND");
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest, context: Context) {
  try {
    const path = (await context.params).path;
    const token = requireToken(request);
    const body = await readBody(request);
    if (path.length === 1 && path[0] === "bookings") {
      return ok(await rpc("reserve_session", token, { p_session_id: uuidField(body.sessionId) }));
    }
    if (path.length === 3 && path[0] === "bookings" && path[2] === "confirm-payment") {
      return ok(await rpc("confirm_payment", token, {
        p_booking_id: uuidField(path[1]), p_reference: stringField(body.reference, 200),
        p_amount_minor: typeof body.amountMinor === "number" ? body.amountMinor : null,
        p_currency: typeof body.currency === "string" ? body.currency : null,
        p_method: typeof body.method === "string" ? body.method : null,
      }));
    }
    if (path.length === 1 && path[0] === "offerings") {
      const type = stringField(body.type, 20);
      if (!["course", "workshop", "club"].includes(type)) throw new Error("VALIDATION");
      return ok(await rpc("create_offering", token, { p_type: type, p_title: stringField(body.title, 180), p_description: typeof body.description === "string" ? body.description : "", p_source_url: body.sourceUrl ?? null, p_verification_notes: body.verificationNotes ?? null }));
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "submit") {
      return ok(await rpc("submit_offering", token, { p_offering_id: uuidField(path[1]) }));
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "sessions") {
      const startsAt = stringField(body.startsAt, 50);
      const endsAt = stringField(body.endsAt, 50);
      if (!Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt)) || !Number.isInteger(body.capacity)) throw new Error("VALIDATION");
      return ok(await rpc("create_session", token, { p_offering_id: uuidField(path[1]), p_starts_at: startsAt, p_ends_at: endsAt, p_timezone: stringField(body.timezone, 100), p_capacity: body.capacity, p_location_or_method: typeof body.locationOrMethod === "string" ? body.locationOrMethod : null }));
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "review") {
      if (typeof body.approve !== "boolean") throw new Error("VALIDATION");
      return ok(await rpc("review_offering", token, { p_offering_id: uuidField(path[1]), p_approve: body.approve }));
    }
    if (path.length === 3 && path[0] === "conversations" && path[2] === "messages") {
      return ok(await rpc("send_booking_message", token, { p_conversation_id: uuidField(path[1]), p_body: stringField(body.body, 4000) }));
    }
    if (path.length === 2 && path[0] === "invitations" && path[1] === "accept") {
      return ok(await rpc("accept_staff_invitation", token, { p_token: stringField(body.token, 256) }));
    }
    if (path.length === 1 && path[0] === "invitations") {
      const rawToken = randomBytes(32).toString("hex");
      const role = stringField(body.role, 10);
      if (role !== "teacher" && role !== "admin") throw new Error("VALIDATION");
      const invitation = await rpc("create_staff_invitation", token, { p_email: stringField(body.email, 320), p_role: role, p_token: rawToken, p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString() });
      return ok({ invitation, token: rawToken });
    }
    throw new Error("NOT_FOUND");
  } catch (error) { return errorResponse(error); }
}
