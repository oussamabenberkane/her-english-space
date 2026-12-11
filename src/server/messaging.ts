import type { Actor } from "@/server/access";
import { AppError, db, maybeOne, one, rows, tx, type Row } from "@/server/db";

/** Student, owning teacher and admins may use a booking conversation. */
async function participants(conversationId: string) {
  return maybeOne(db,
    `select b.student_id, o.teacher_id from conversations c join bookings b on b.id = c.booking_id
       join class_sessions s on s.id = b.session_id join offerings o on o.id = s.offering_id where c.id = $1`, [conversationId]);
}

export async function sendBookingMessage(actor: Actor, conversationId: string, body: string): Promise<Row> {
  const text = body.trim();
  if (text.length < 1 || text.length > 4000) throw new AppError("VALIDATION");
  const who = await participants(conversationId);
  if (!who) throw new AppError("NOT_FOUND");
  if (actor.id !== who.student_id && actor.id !== who.teacher_id && actor.role !== "admin") throw new AppError("FORBIDDEN");
  return tx(async (client) => {
    // Serialize one sender's messages so the 10-per-minute limit cannot be raced.
    await client.query("select 1 from profiles where id = $1 for update", [actor.id]);
    const recent = await one(client, "select count(*)::int as n from messages where sender_id = $1 and created_at > now() - interval '1 minute'", [actor.id]);
    if (recent.n >= 10) throw new AppError("VALIDATION");
    const message = await one(client, "insert into messages(conversation_id, sender_id, body) values ($1, $2, $3) returning *", [conversationId, actor.id, text]);
    const recipient = actor.id === who.student_id ? who.teacher_id : actor.id === who.teacher_id ? who.student_id : null;
    if (recipient) await client.query("insert into notifications(recipient_id, event_type, linked_id) values ($1, 'message', $2)", [recipient, conversationId]);
    return message;
  });
}

export async function threadMessages(actor: Actor, conversationId: string): Promise<Row[]> {
  const who = await participants(conversationId);
  if (!who || (actor.id !== who.student_id && actor.id !== who.teacher_id && actor.role !== "admin")) throw new AppError("FORBIDDEN");
  return rows(db, "select * from messages where conversation_id = $1 order by created_at", [conversationId]);
}

export async function myConversations(actor: Actor): Promise<unknown[]> {
  const list = await rows(db,
    `select c.id, b.id as booking_id, b.status as booking_status, o.title, b.student_id, o.teacher_id,
            (select max(m.created_at) from messages m where m.conversation_id = c.id) as last_message_at
       from conversations c join bookings b on b.id = c.booking_id join class_sessions s on s.id = b.session_id join offerings o on o.id = s.offering_id
      where b.student_id = $1 or o.teacher_id = $1 or $2::boolean order by c.created_at desc limit 200`, [actor.id, actor.role === "admin"]);
  return list.map((c) => ({ id: c.id, bookingId: c.booking_id, bookingStatus: c.booking_status, offeringTitle: c.title, studentId: c.student_id, teacherId: c.teacher_id, lastMessageAt: c.last_message_at }));
}

export async function listNotifications(actor: Actor): Promise<Row[]> {
  return rows(db, "select id, event_type, linked_id, created_at, read_at from notifications where recipient_id = $1 order by created_at desc limit 100", [actor.id]);
}

export async function markNotificationRead(actor: Actor, id: string): Promise<Row> {
  return one(db, "update notifications set read_at = coalesce(read_at, now()) where id = $1 and recipient_id = $2 returning *", [id, actor.id]);
}
