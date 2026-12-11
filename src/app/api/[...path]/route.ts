import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { requireActor } from "@/server/access";
import { adminPaymentReview, bookingWire, confirmPayment, listBookings, reserveSession, teacherBookings } from "@/server/bookings";
import { AppError } from "@/server/db";
import { handle, isoField, optionalText, optionalUrl, readBody, stringField, timezoneField, uuidField } from "@/server/http";
import { listNotifications, markNotificationRead, myConversations, sendBookingMessage, threadMessages } from "@/server/messaging";
import { adminSubmissions, createOffering, createSession, listPublicOfferings, listPublicSessions, reviewOffering, submitOffering, teacherOfferings, teacherSessions, updateOffering, updateSession } from "@/server/offerings";
import { acceptStaffInvitation, createStaffInvitation } from "@/server/staff";

type Context = { params: Promise<{ path: string[] }> };
const INVITATION_DAYS = 7;

export async function GET(request: NextRequest, context: Context) {
  return handle(request, async () => {
    const path = (await context.params).path;
    const route = path.join("/");
    if (route === "offerings") return listPublicOfferings();
    if (path.length === 3 && path[0] === "offerings" && path[2] === "sessions") return listPublicSessions(uuidField(path[1]));
    if (route === "teacher/offerings") return teacherOfferings(await requireActor(["teacher"]));
    if (route === "teacher/sessions") return teacherSessions(await requireActor(["teacher"]));
    if (route === "teacher/bookings") return teacherBookings(await requireActor(["teacher"]));
    if (route === "admin/submissions") { await requireActor(["admin"]); return adminSubmissions(); }
    if (route === "admin/payments") { await requireActor(["admin"]); return adminPaymentReview(); }
    if (route === "conversations") return myConversations(await requireActor());
    if (route === "notifications") return listNotifications(await requireActor(undefined, { allowSuspended: true }));
    if (route === "bookings") return (await listBookings(await requireActor(undefined, { allowSuspended: true }))).map(bookingWire);
    if (path.length === 3 && path[0] === "conversations" && path[2] === "messages") return threadMessages(await requireActor(), uuidField(path[1]));
    if (route === "auth/profile") {
      const actor = await requireActor(undefined, { allowSuspended: true });
      return { id: actor.id, displayName: actor.displayName, avatarUrl: actor.avatarUrl, role: actor.role, status: actor.status };
    }
    throw new AppError("NOT_FOUND");
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handle(request, async () => {
    const path = (await context.params).path;
    const route = path.join("/");
    const body = await readBody(request);
    if (path.length === 2 && path[0] === "offerings") {
      const actor = await requireActor(["teacher"]);
      return updateOffering(actor, uuidField(path[1]), { title: stringField(body.title, 180), description: optionalText(body.description, 10000) ?? "", sourceUrl: optionalUrl(body.sourceUrl), verificationNotes: optionalText(body.verificationNotes, 10000) });
    }
    if (path.length === 2 && path[0] === "sessions") {
      const actor = await requireActor(["teacher"]);
      if (body.cancel === true) return updateSession(actor, uuidField(path[1]), "cancel");
      if (typeof body.capacity !== "number") throw new AppError("VALIDATION");
      return updateSession(actor, uuidField(path[1]), { startsAt: isoField(body.startsAt), endsAt: isoField(body.endsAt), timezone: timezoneField(body.timezone), capacity: body.capacity, locationOrMethod: optionalText(body.locationOrMethod, 500) });
    }
    if (route === "notifications/read") return markNotificationRead(await requireActor(undefined, { allowSuspended: true }), uuidField(body.notificationId));
    throw new AppError("NOT_FOUND");
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handle(request, async () => {
    const path = (await context.params).path;
    const route = path.join("/");
    const body = await readBody(request);
    if (route === "bookings") return bookingWire(await reserveSession(await requireActor(["student"]), uuidField(body.sessionId)));
    if (path.length === 3 && path[0] === "bookings" && path[2] === "confirm-payment") {
      const actor = await requireActor(["admin"]);
      return bookingWire(await confirmPayment(actor, uuidField(path[1]), {
        reference: stringField(body.reference, 200),
        amountMinor: typeof body.amountMinor === "number" ? body.amountMinor : null,
        currency: typeof body.currency === "string" ? body.currency : null,
        method: typeof body.method === "string" ? body.method : null,
      }));
    }
    if (route === "offerings") {
      const actor = await requireActor(["teacher"]);
      return createOffering(actor, stringField(body.type, 20), { title: stringField(body.title, 180), description: optionalText(body.description, 10000) ?? "", sourceUrl: optionalUrl(body.sourceUrl), verificationNotes: optionalText(body.verificationNotes, 10000) });
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "submit") return submitOffering(await requireActor(["teacher"]), uuidField(path[1]));
    if (path.length === 3 && path[0] === "offerings" && path[2] === "sessions") {
      const actor = await requireActor(["teacher"]);
      if (typeof body.capacity !== "number") throw new AppError("VALIDATION");
      return createSession(actor, uuidField(path[1]), { startsAt: isoField(body.startsAt), endsAt: isoField(body.endsAt), timezone: timezoneField(body.timezone), capacity: body.capacity, locationOrMethod: optionalText(body.locationOrMethod, 500) });
    }
    if (path.length === 3 && path[0] === "offerings" && path[2] === "review") {
      const actor = await requireActor(["admin"]);
      if (typeof body.approve !== "boolean") throw new AppError("VALIDATION");
      return reviewOffering(actor, uuidField(path[1]), body.approve);
    }
    if (path.length === 3 && path[0] === "conversations" && path[2] === "messages") return sendBookingMessage(await requireActor(), uuidField(path[1]), stringField(body.body, 4000));
    if (route === "invitations/accept") return acceptStaffInvitation(await requireActor(undefined, { allowSuspended: true }), stringField(body.token, 256));
    if (route === "invitations") {
      const actor = await requireActor(["admin"]);
      const rawToken = randomBytes(32).toString("hex");
      const invitation = await createStaffInvitation(actor, stringField(body.email, 320), stringField(body.role, 10), rawToken, new Date(Date.now() + INVITATION_DAYS * 86_400_000));
      return { invitation, token: rawToken };
    }
    throw new AppError("NOT_FOUND");
  });
}
