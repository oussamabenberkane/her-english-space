import type { Actor } from "@/server/access";
import { BOOKING_HOLD_MINUTES } from "@/server/config";
import { AppError, db, maybeOne, one, rows, tx, type Db, type Row } from "@/server/db";

const BOOKING_COLUMNS = "id, student_id, session_id, status, reserved_at, expires_at, confirmed_at";

/** Marks every lapsed hold expired (triggers notify student and teacher). Safe to call anywhere, any number of times. */
export async function expireReservations(client: Db = db): Promise<number> {
  const result = await client.query("update bookings set status = 'expired', updated_at = now() where status = 'awaiting_payment' and expires_at <= now()");
  return result.rowCount ?? 0;
}

/** Capacity-safe reservation: the session row is locked so concurrent students are serialized. */
export async function reserveSession(actor: Actor, sessionId: string): Promise<Row> {
  if (!Number.isInteger(BOOKING_HOLD_MINUTES) || BOOKING_HOLD_MINUTES < 1 || BOOKING_HOLD_MINUTES > 1440) throw new AppError("VALIDATION");
  return tx(async (client) => {
    const session = await maybeOne(client,
      `select s.* from class_sessions s join offerings o on o.id = s.offering_id
        where s.id = $1 and s.status = 'scheduled' and s.starts_at > now() and o.status = 'published' for update of s`, [sessionId]);
    if (!session) throw new AppError("NOT_FOUND");
    await client.query("update bookings set status = 'expired', updated_at = now() where session_id = $1 and status = 'awaiting_payment' and expires_at <= now()", [sessionId]);
    const mine = await maybeOne(client, "select 1 from bookings where session_id = $1 and student_id = $2 and status in ('awaiting_payment','confirmed')", [sessionId, actor.id]);
    if (mine) throw new AppError("CONFLICT");
    const count = await one(client, "select count(*)::int as n from bookings where session_id = $1 and status in ('awaiting_payment','confirmed')", [sessionId]);
    if (count.n >= session.capacity) throw new AppError("CAPACITY_FULL");
    const booking = await one(client,
      "insert into bookings(student_id, session_id, expires_at) values ($1, $2, now() + make_interval(mins => $3::int)) returning *", [actor.id, sessionId, BOOKING_HOLD_MINUTES]);
    await client.query("insert into conversations(booking_id) values ($1)", [booking.id]);
    await client.query("insert into notifications(recipient_id, event_type, linked_id) values ($1, 'booking_reserved', $2)", [actor.id, booking.id]);
    return booking;
  });
}

type PaymentInput = { reference: string; amountMinor: number | null; currency: string | null; method: string | null };

/** Admin confirms a verified payment. Idempotent for the same reference; any other repeat is CONFLICT. */
export async function confirmPayment(actor: Actor, bookingId: string, input: PaymentInput): Promise<Row> {
  const reference = input.reference.trim();
  if (!reference) throw new AppError("VALIDATION");
  if (input.amountMinor !== null && (!Number.isSafeInteger(input.amountMinor) || input.amountMinor < 0)) throw new AppError("VALIDATION");
  return tx(async (client) => {
    const booking = await maybeOne(client, "select * from bookings where id = $1 for update", [bookingId]);
    if (!booking) throw new AppError("NOT_FOUND");
    if (booking.status === "confirmed") {
      const same = await maybeOne(client, "select 1 from payment_records where booking_id = $1 and reference = $2 and status = 'confirmed'", [bookingId, reference]);
      if (same) return booking;
      throw new AppError("CONFLICT");
    }
    if (booking.status !== "awaiting_payment" || new Date(booking.expires_at).getTime() <= Date.now()) throw new AppError("CONFLICT");
    const payment = await one(client,
      `insert into payment_records(booking_id, status, amount_minor, currency, method, reference, verified_by, verified_at)
       values ($1, 'confirmed', $2, $3, $4, $5, $6, now()) returning id`, [bookingId, input.amountMinor, input.currency, input.method, reference, actor.id]);
    const confirmed = await one(client, "update bookings set status = 'confirmed', confirmed_at = now(), expires_at = null, updated_at = now() where id = $1 returning *", [bookingId]);
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id, summary) values ($1, 'payment_confirmed', 'booking', $2, $3::jsonb)",
      [actor.id, bookingId, JSON.stringify({ payment_id: payment.id, reference })]);
    await client.query("insert into notifications(recipient_id, event_type, linked_id) values ($1, 'payment_confirmed', $2)", [confirmed.student_id, bookingId]);
    return confirmed;
  });
}

/** Own bookings; teachers also see bookings on their sessions and admins see all (the old RLS rule). Stale holds are expired first. */
export async function listBookings(actor: Actor): Promise<Row[]> {
  await expireReservations();
  return rows(db,
    `select ${BOOKING_COLUMNS.split(", ").map((c) => `b.${c}`).join(", ")} from bookings b
      where b.student_id = $1 or $2::boolean
         or exists (select 1 from class_sessions s join offerings o on o.id = s.offering_id where s.id = b.session_id and o.teacher_id = $1)
      order by b.reserved_at desc limit 500`, [actor.id, actor.role === "admin"]);
}

export async function teacherBookings(actor: Actor): Promise<unknown[]> {
  await expireReservations();
  const list = await rows(db,
    `select b.*, o.title as offering_title, s.starts_at, c.id as conversation_id
       from bookings b join class_sessions s on s.id = b.session_id join offerings o on o.id = s.offering_id
       left join conversations c on c.booking_id = b.id
      where o.teacher_id = $1 order by b.reserved_at desc limit 500`, [actor.id]);
  return list.map((b) => ({ id: b.id, studentId: b.student_id, sessionId: b.session_id, status: b.status, reservedAt: b.reserved_at, expiresAt: b.expires_at, confirmedAt: b.confirmed_at, offeringTitle: b.offering_title, startsAt: b.starts_at, conversationId: b.conversation_id }));
}

export async function adminPaymentReview(): Promise<unknown[]> {
  await expireReservations();
  const list = await rows(db,
    `select b.*, p.display_name as student_name, o.title as offering_title, pr.reference, pr.verified_at
       from bookings b join profiles p on p.id = b.student_id join class_sessions s on s.id = b.session_id join offerings o on o.id = s.offering_id
       left join lateral (select reference, verified_at from payment_records where booking_id = b.id and status = 'confirmed' order by verified_at desc limit 1) pr on true
      where b.status in ('awaiting_payment','confirmed') order by b.reserved_at desc limit 200`);
  return list.map((b) => ({ id: b.id, studentId: b.student_id, studentName: b.student_name, sessionId: b.session_id, offeringTitle: b.offering_title, status: b.status, reservedAt: b.reserved_at, expiresAt: b.expires_at, confirmedAt: b.confirmed_at, paymentReference: b.reference, verifiedAt: b.verified_at }));
}

export function bookingWire(r: Row) {
  return { id: r.id, studentId: r.student_id, sessionId: r.session_id, status: r.status, reservedAt: r.reserved_at, expiresAt: r.expires_at, confirmedAt: r.confirmed_at };
}
