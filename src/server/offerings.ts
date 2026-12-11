import type { Actor } from "@/server/access";
import { AppError, db, maybeOne, one, rows, tx, type Row } from "@/server/db";

const OFFERING_TYPES = ["course", "workshop", "club"];
const OPEN_SEATS = `greatest(0, s.capacity - (select count(*)::int from bookings b where b.session_id = s.id and (b.status = 'confirmed' or (b.status = 'awaiting_payment' and b.expires_at > now()))))`;

export async function listPublicOfferings(): Promise<unknown[]> {
  const list = await rows(db,
    `select o.id, o.type, o.title, o.description, o.status, o.image_url, p.id as teacher_id, p.display_name, p.avatar_url, p.role
       from offerings o join profiles p on p.id = o.teacher_id where o.status = 'published' and p.status = 'active' order by o.created_at desc`);
  return list.map((o) => ({ id: o.id, type: o.type, title: o.title, description: o.description, status: o.status, imageUrl: o.image_url,
    teacher: { id: o.teacher_id, displayName: o.display_name, avatarUrl: o.avatar_url, role: o.role } }));
}

export async function listPublicSessions(offeringId: string): Promise<unknown[]> {
  const list = await rows(db,
    `select s.id, s.offering_id, s.starts_at, s.ends_at, s.timezone, s.capacity, ${OPEN_SEATS} as available_seats, s.location_or_method
       from class_sessions s join offerings o on o.id = s.offering_id
      where s.offering_id = $1 and s.status = 'scheduled' and s.starts_at > now() and o.status = 'published' order by s.starts_at`, [offeringId]);
  return list.map((r) => ({ id: r.id, offeringId: r.offering_id, startsAt: r.starts_at, endsAt: r.ends_at, timezone: r.timezone, capacity: r.capacity, availableSeats: r.available_seats, locationOrMethod: r.location_or_method }));
}

export async function teacherOfferings(actor: Actor): Promise<Row[]> {
  return rows(db, "select id, type, title, description, status, image_url, source_url, verification_notes, created_at, updated_at from offerings where teacher_id = $1 order by created_at desc", [actor.id]);
}

export async function teacherSessions(actor: Actor): Promise<unknown[]> {
  const list = await rows(db,
    `select s.*, o.title, ${OPEN_SEATS} as available_seats from class_sessions s join offerings o on o.id = s.offering_id where o.teacher_id = $1 order by s.starts_at`, [actor.id]);
  return list.map((s) => ({ id: s.id, offeringId: s.offering_id, startsAt: s.starts_at, endsAt: s.ends_at, timezone: s.timezone, capacity: s.capacity, locationOrMethod: s.location_or_method, status: s.status, offeringTitle: s.title, availableSeats: s.available_seats }));
}

export async function adminSubmissions(): Promise<Row[]> {
  return rows(db, "select * from offerings where status = 'submitted' order by created_at");
}

type OfferingInput = { title: string; description: string; sourceUrl: string | null; verificationNotes: string | null };

function checkOffering(input: OfferingInput) {
  const title = input.title.trim();
  if (title.length < 1 || title.length > 180 || input.description.length > 10000 || (input.verificationNotes?.length ?? 0) > 10000) throw new AppError("VALIDATION");
  return title;
}

export async function createOffering(actor: Actor, type: string, input: OfferingInput): Promise<Row> {
  if (!OFFERING_TYPES.includes(type)) throw new AppError("VALIDATION");
  const title = checkOffering(input);
  return one(db, "insert into offerings(type, title, description, teacher_id, source_url, verification_notes) values ($1::offering_type, $2, $3, $4, $5, $6) returning *",
    [type, title, input.description, actor.id, input.sourceUrl, input.verificationNotes]);
}

export async function submitOffering(actor: Actor, id: string): Promise<Row> {
  return tx(async (client) => {
    const offering = await maybeOne(client, "update offerings set status = 'submitted', updated_at = now() where id = $1 and teacher_id = $2 and status in ('draft','changes_requested') returning *", [id, actor.id]);
    if (!offering) throw new AppError("FORBIDDEN");
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'offering_submitted', 'offering', $2)", [actor.id, id]);
    return offering;
  });
}

export async function reviewOffering(actor: Actor, id: string, approve: boolean): Promise<Row> {
  return tx(async (client) => {
    const offering = await maybeOne(client, "update offerings set status = $2::offering_status, updated_at = now() where id = $1 and status = 'submitted' returning *", [id, approve ? "published" : "changes_requested"]);
    if (!offering) throw new AppError("CONFLICT");
    const event = approve ? "offering_published" : "offering_changes_requested";
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, $2, 'offering', $3)", [actor.id, event, id]);
    await client.query("insert into notifications(recipient_id, event_type, linked_id) values ($1, $2, $3)", [offering.teacher_id, event, id]);
    return offering;
  });
}

/** Editing sends the listing back to draft; a published listing with live bookings cannot be edited. */
export async function updateOffering(actor: Actor, id: string, input: OfferingInput): Promise<Row> {
  const title = checkOffering(input);
  return tx(async (client) => {
    const current = await maybeOne(client, "select * from offerings where id = $1 and teacher_id = $2 for update", [id, actor.id]);
    if (!current) throw new AppError("FORBIDDEN");
    if (!["draft", "changes_requested", "published"].includes(current.status)) throw new AppError("CONFLICT");
    if (current.status === "published") {
      const live = await maybeOne(client, "select 1 from class_sessions s join bookings b on b.session_id = s.id where s.offering_id = $1 and b.status in ('awaiting_payment','confirmed') limit 1", [id]);
      if (live) throw new AppError("CONFLICT");
    }
    const updated = await one(client, "update offerings set title = $2, description = $3, source_url = $4, verification_notes = $5, status = 'draft', updated_at = now() where id = $1 returning *",
      [id, title, input.description, input.sourceUrl, input.verificationNotes]);
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'offering_edited', 'offering', $2)", [actor.id, id]);
    return updated;
  });
}

type SessionInput = { startsAt: string; endsAt: string; timezone: string; capacity: number; locationOrMethod: string | null };

function checkSession(input: SessionInput) {
  if (Date.parse(input.startsAt) <= Date.now() || Date.parse(input.endsAt) <= Date.parse(input.startsAt) || !Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 10000 || input.timezone.trim().length < 3) throw new AppError("VALIDATION");
}

export async function createSession(actor: Actor, offeringId: string, input: SessionInput): Promise<Row> {
  const owned = await maybeOne(db, "select 1 from offerings where id = $1 and teacher_id = $2 and status in ('draft','changes_requested')", [offeringId, actor.id]);
  if (!owned) throw new AppError("FORBIDDEN");
  checkSession(input);
  return one(db, "insert into class_sessions(offering_id, starts_at, ends_at, timezone, capacity, location_or_method) values ($1, $2, $3, $4, $5, $6) returning *",
    [offeringId, input.startsAt, input.endsAt, input.timezone.trim(), input.capacity, input.locationOrMethod]);
}

/** Edit or cancel a session of the teacher's own draft listing, only while it has no active bookings. */
export async function updateSession(actor: Actor, sessionId: string, input: SessionInput | "cancel"): Promise<Row> {
  return tx(async (client) => {
    const session = await maybeOne(client, "select * from class_sessions where id = $1 for update", [sessionId]);
    if (!session) throw new AppError("NOT_FOUND");
    const offering = await maybeOne(client, "select * from offerings where id = $1 and teacher_id = $2 for update", [session.offering_id, actor.id]);
    if (!offering) throw new AppError("FORBIDDEN");
    if (!["draft", "changes_requested"].includes(offering.status)) throw new AppError("CONFLICT");
    const active = await maybeOne(client, "select 1 from bookings where session_id = $1 and status in ('awaiting_payment','confirmed') limit 1", [sessionId]);
    if (active) throw new AppError("CONFLICT");
    if (input === "cancel") {
      const cancelled = await one(client, "update class_sessions set status = 'cancelled' where id = $1 returning *", [sessionId]);
      await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'session_cancelled', 'session', $2)", [actor.id, sessionId]);
      return cancelled;
    }
    checkSession(input);
    const updated = await one(client, "update class_sessions set starts_at = $2, ends_at = $3, timezone = $4, capacity = $5, location_or_method = $6, status = 'scheduled' where id = $1 returning *",
      [sessionId, input.startsAt, input.endsAt, input.timezone.trim(), input.capacity, input.locationOrMethod]);
    await client.query("insert into audit_events(actor_id, action, entity_type, entity_id) values ($1, 'session_edited', 'session', $2)", [actor.id, sessionId]);
    return updated;
  });
}
