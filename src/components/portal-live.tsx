"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Booking, Role } from "@/contracts/domain";
import { api, currentProfile, RequestError, signOut } from "@/components/auth-client";
import { Notice } from "@/components/site";
import { BookingStatusCard, MessageThread, type ThreadMessage } from "@/components/workflows";

type ProfileState = Awaited<ReturnType<typeof currentProfile>>;
type ManagedOffering = { id: string; type: string; title: string; description: string; status: string; source_url?: string | null; verification_notes?: string | null };
type NotificationRecord = { id: string; event_type: string; created_at: string; read_at: string | null };
type TeacherBooking = Booking & { offeringTitle: string; startsAt: string; conversationId: string | null };
type PaymentBooking = Booking & { studentName: string; offeringTitle: string; paymentReference: string | null };
type Conversation = { id: string; bookingId: string; bookingStatus: string; offeringTitle: string; lastMessageAt: string | null };
type MessageRecord = { id: string; sender_id: string; body: string; created_at: string };
type ManagedSession = { id: string; offeringId: string; offeringTitle: string; startsAt: string; endsAt: string; timezone: string; capacity: number; availableSeats: number; status: string };

export function PortalLive({ role, section, emptyTitle, emptyBody }: { role: Role; section?: string; emptyTitle: string; emptyBody: string }) {
  const [profile, setProfile] = useState<ProfileState | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(() => { currentProfile().then(setProfile).catch((cause) => { setProfile(null); setError(cause instanceof Error ? cause.message : "Account could not be loaded."); }); }, []);
  useEffect(() => { refresh(); window.addEventListener("hes-auth-change", refresh); return () => window.removeEventListener("hes-auth-change", refresh); }, [refresh]);
  if (profile === undefined) return <p role="status">Loading your account…</p>;
  if (!profile) return <><Notice title="Sign in to continue" tone="alert">{error ?? "Your account is not connected."}</Notice><Link className="button" href={`/sign-in?returnTo=${encodeURIComponent(`/${role}${section ? `/${section}` : ""}`)}`}>Sign in with Google</Link></>;
  if (profile.role !== role) return <Notice title="This space is not available to your account" tone="alert">Your account has {profile.role} access. <Link href={`/${profile.role}`}>Go to your space</Link>.</Notice>;
  if (profile.status && profile.status !== "active") return <Notice title="Account access is pending" tone="alert">Your account is currently {profile.status}. Contact an administrator for access.</Notice>;
  return <><div className="account-strip"><span>Signed in as {profile.displayName}</span><button type="button" onClick={() => { signOut(); setProfile(null); }}>Sign out</button></div>{role === "student" && (!section || section === "bookings") ? <StudentBookings /> : role === "student" && section === "notifications" ? <Notifications /> : (role === "student" || role === "teacher") && section === "messages" ? <Conversations viewerId={profile.id} /> : role === "teacher" && section === "programs" ? <TeacherPrograms /> : role === "teacher" && section === "sessions" ? <TeacherSessions /> : role === "teacher" && section === "bookings" ? <TeacherBookings /> : role === "admin" && section === "approvals" ? <AdminApprovals /> : role === "admin" && section === "payments" || role === "admin" && section === "bookings" ? <AdminPayments /> : role === "admin" && section === "invitations" ? <AdminInvitations /> : role === "student" && section === "profile" || role === "teacher" && section === "profile" ? <div className="record-card"><h2>{profile.displayName}</h2><p>Role: {profile.role}</p></div> : <section className="portal-empty"><h2>{emptyTitle}</h2><p>{emptyBody}</p>{role === "student" && <Link className="button" href="/offerings">Explore programs</Link>}</section>}</>;
}

function StudentBookings() {
  const [items, setItems] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<Booking[]>("/api/bookings").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Bookings could not be loaded.")); }, []);
  if (error) return <Notice title="Bookings could not be loaded" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading bookings…</p>;
  if (!items.length) return <section className="portal-empty"><h2>No bookings yet</h2><p>Reserve a published session to see its status here.</p><Link className="button" href="/offerings">Explore programs</Link></section>;
  return <div className="record-list">{items.map((booking) => <BookingStatusCard key={booking.id} booking={booking} />)}</div>;
}

function TeacherPrograms() {
  const [items, setItems] = useState<ManagedOffering[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => { api<ManagedOffering[]>("/api/teacher/offerings").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Programs could not be loaded.")); }, []);
  return <section className="portal-form"><h2>Your programs</h2>{items === null ? <p role="status">Loading programs…</p> : items.length ? <div className="record-list">{items.map((item) => <article className="record-card" key={item.id}><h3>{item.title}</h3><p>Status: {item.status}</p><p>{item.description}</p>{["draft", "changes_requested"].includes(item.status) && <><p><Link href={`/teacher/programs/${item.id}`}>Edit program</Link></p><button className="button" disabled={busy} onClick={async () => { setBusy(true); setError(null); try { await api(`/api/offerings/${item.id}/submit`, {}); setItems((current) => current?.map((row) => row.id === item.id ? { ...row, status: "submitted" } : row) ?? null); setSuccess("Program submitted for review."); } catch (cause) { setError(cause instanceof Error ? cause.message : "Program could not be submitted."); } finally { setBusy(false); } }}>Submit for review</button></>}</article>)}</div> : <p>No programs yet.</p>}<h2>Create a program draft</h2><p>Use approved program details. A draft stays private until submitted and approved.</p><form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(null); const form = event.currentTarget; const data = new FormData(form); try { const offering = await api<ManagedOffering>("/api/offerings", { type: data.get("type"), title: data.get("title"), description: data.get("description"), sourceUrl: data.get("sourceUrl"), verificationNotes: data.get("verificationNotes") }); setItems((current) => current ? [offering, ...current] : [offering]); setSuccess("Program draft created."); form.reset(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Program could not be created."); } finally { setBusy(false); } }}><label>Program type<select name="type" required><option value="course">Course</option><option value="workshop">Workshop</option><option value="club">Club</option></select></label><label>Title<input name="title" maxLength={180} required /></label><label>Description<textarea name="description" rows={5} required /></label><label>Source URL<input name="sourceUrl" type="url" /></label><label>Verification notes<textarea name="verificationNotes" rows={3} required /></label><button className="button" disabled={busy}>Create draft</button></form>{error && <Notice title="Program action failed" tone="alert">{error}</Notice>}{success && <Notice title={success}>You can review the updated status above.</Notice>}</section>;
}

function AdminInvitations() {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return <section className="portal-form"><h2>Create a staff invitation</h2><p>Share the invitation token with the intended person through an approved channel.</p><form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(null); setToken(null); const data = new FormData(event.currentTarget); try { const result = await api<{ token: string }>("/api/invitations", { email: data.get("email"), role: data.get("role") }); setToken(result.token); event.currentTarget.reset(); } catch (cause) { setError(cause instanceof RequestError ? cause.message : "Invitation could not be created."); } finally { setBusy(false); } }}><label>Email<input name="email" type="email" required /></label><label>Role<select name="role" required><option value="teacher">Teacher</option><option value="admin">Admin</option></select></label><button className="button" disabled={busy}>Create invitation</button></form>{error && <Notice title="Invitation failed" tone="alert">{error}</Notice>}{token && <Notice title="Invitation created">Token: <code>{token}</code>. Copy it now; it will not be shown again.</Notice>}</section>;
}

function AdminApprovals() {
  const [items, setItems] = useState<ManagedOffering[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { api<ManagedOffering[]>("/api/admin/submissions").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Submissions could not be loaded.")); }, []);
  if (error) return <Notice title="Submissions unavailable" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading submissions…</p>;
  if (!items.length) return <section className="portal-empty"><h2>No pending listings</h2><p>Teacher submissions will appear here for review.</p></section>;
  return <div className="record-list">{items.map((item) => <article className="record-card" key={item.id}><h2>{item.title}</h2><p>{item.description}</p>{item.source_url && <p>Source: <a href={item.source_url} target="_blank" rel="noopener noreferrer">Review source</a></p>}{item.verification_notes && <p>Verification notes: {item.verification_notes}</p>}<div className="action-row"><button className="button" disabled={busy !== null} onClick={() => review(item.id, true)}>Approve program</button><button className="button button-outline" disabled={busy !== null} onClick={() => review(item.id, false)}>Request changes</button></div></article>)}</div>;
  async function review(id: string, approve: boolean) { setBusy(id); setError(null); try { await api(`/api/offerings/${id}/review`, { approve }); setItems((current) => current?.filter((item) => item.id !== id) ?? null); } catch (cause) { setError(cause instanceof Error ? cause.message : "Review could not be saved."); } finally { setBusy(null); } }
}

function TeacherSessions() {
  const [items, setItems] = useState<ManagedOffering[] | null>(null);
  const [sessions, setSessions] = useState<ManagedSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { Promise.all([api<ManagedOffering[]>("/api/teacher/offerings"), api<ManagedSession[]>("/api/teacher/sessions")]).then(([programs, rows]) => { setItems(programs); setSessions(rows); }).catch((cause) => setError(cause instanceof Error ? cause.message : "Sessions could not be loaded.")); }, []);
  return <section className="portal-form"><h2>Your sessions</h2>{sessions === null ? <p role="status">Loading sessions…</p> : sessions.length ? <div className="record-list">{sessions.map((session) => <article className="record-card" key={session.id}><h3>{session.offeringTitle}</h3><p>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: session.timezone }).format(new Date(session.startsAt))} ({session.timezone})</p><p>{session.availableSeats} of {session.capacity} places available · {session.status}</p></article>)}</div> : <p>No sessions yet.</p>}<h2>Add a session</h2><p>Add only a confirmed date, time, capacity and meeting method. Times are entered in your browser timezone.</p>{items === null ? <p role="status">Loading your programs…</p> : items.length === 0 ? <p>Create a program draft first.</p> : <form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(null); setSuccess(null); const form = event.currentTarget; const data = new FormData(form); try { await api(`/api/offerings/${data.get("offeringId")}/sessions`, { startsAt: new Date(String(data.get("startsAt"))).toISOString(), endsAt: new Date(String(data.get("endsAt"))).toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, capacity: Number(data.get("capacity")), locationOrMethod: data.get("method") }); setSessions(await api<ManagedSession[]>("/api/teacher/sessions")); setSuccess("Session added."); form.reset(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Session could not be added."); } finally { setBusy(false); } }}><label>Program<select name="offeringId" required>{items.filter((item) => ["draft", "changes_requested", "published"].includes(item.status)).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label><label>Starts at<input name="startsAt" type="datetime-local" required /></label><label>Ends at<input name="endsAt" type="datetime-local" required /></label><label>Capacity<input name="capacity" type="number" min="1" step="1" required /></label><label>Meeting method<input name="method" required /></label><button className="button" disabled={busy}>Add session</button></form>}{error && <Notice title="Session action failed" tone="alert">{error}</Notice>}{success && <Notice title={success}>Review your program before publication.</Notice>}</section>;
}

function Notifications() {
  const [items, setItems] = useState<NotificationRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<NotificationRecord[]>("/api/notifications").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Notifications could not be loaded.")); }, []);
  if (error) return <Notice title="Notifications unavailable" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading notifications…</p>;
  if (!items.length) return <section className="portal-empty"><h2>You are all caught up</h2><p>Booking, payment and message updates will appear here.</p></section>;
  return <div className="record-list">{items.map((item) => <article className="record-card" key={item.id}><h2>{item.event_type.replaceAll("_", " ")}</h2><p>{new Date(item.created_at).toLocaleString()}</p>{!item.read_at && <button className="button button-outline" onClick={async () => { try { await api("/api/notifications/read", { notificationId: item.id }, "PATCH"); setItems((current) => current?.map((row) => row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row) ?? null); } catch (cause) { setError(cause instanceof Error ? cause.message : "Notification could not be updated."); } }}>Mark as read</button>}</article>)}</div>;
}

function TeacherBookings() {
  const [items, setItems] = useState<TeacherBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<TeacherBooking[]>("/api/teacher/bookings").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Bookings could not be loaded.")); }, []);
  if (error) return <Notice title="Bookings unavailable" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading bookings…</p>;
  if (!items.length) return <section className="portal-empty"><h2>No bookings yet</h2><p>Reservations for your programs will appear here.</p></section>;
  return <div className="record-list">{items.map((item) => <article className="record-card" key={item.id}><h2>{item.offeringTitle}</h2><p>Session: {new Date(item.startsAt).toLocaleString()}</p><p>Status: {item.status.replaceAll("_", " ")}</p>{item.conversationId && <Link href="/teacher/messages">Open messages</Link>}</article>)}</div>;
}

function AdminPayments() {
  const [items, setItems] = useState<PaymentBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { api<PaymentBooking[]>("/api/admin/payments").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Payments could not be loaded.")); }, []);
  if (error) return <Notice title="Payment review unavailable" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading payments…</p>;
  if (!items.length) return <section className="portal-empty"><h2>No payments to review</h2><p>Awaiting and confirmed bookings will appear here.</p></section>;
  return <div className="record-list">{items.map((item) => <article className="record-card" key={item.id}><h2>{item.offeringTitle}</h2><p>Student: {item.studentName}</p><p>Booking status: {item.status.replaceAll("_", " ")}</p>{item.paymentReference && <p>Verified reference: {item.paymentReference}</p>}{item.status === "awaiting_payment" && <form onSubmit={async (event) => { event.preventDefault(); setBusy(item.id); setError(null); const reference = String(new FormData(event.currentTarget).get("reference") ?? "").trim(); try { await api(`/api/bookings/${item.id}/confirm-payment`, { reference }); setItems((current) => current?.map((row) => row.id === item.id ? { ...row, status: "confirmed", paymentReference: reference } : row) ?? null); } catch (cause) { setError(cause instanceof Error ? cause.message : "Payment could not be confirmed."); } finally { setBusy(null); } }}><label>Verified payment reference<input name="reference" required maxLength={200} /></label><button className="button" disabled={busy !== null}>Confirm payment</button></form>}</article>)}</div>;
}

function Conversations({ viewerId }: { viewerId: string }) {
  const [items, setItems] = useState<Conversation[] | null>(null);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Conversation[]>("/api/conversations").then(setItems).catch((cause) => setError(cause instanceof Error ? cause.message : "Conversations could not be loaded.")); }, []);
  useEffect(() => { if (!selected) return; setMessages(null); api<MessageRecord[]>(`/api/conversations/${selected.id}/messages`).then((rows) => setMessages(rows.map((row) => ({ id: row.id, senderName: row.sender_id === viewerId ? "You" : "Participant", body: row.body, sentAt: row.created_at })))).catch((cause) => setError(cause instanceof Error ? cause.message : "Messages could not be loaded.")); }, [selected, viewerId]);
  if (error) return <Notice title="Messages unavailable" tone="alert">{error}</Notice>;
  if (!items) return <p role="status">Loading conversations…</p>;
  if (!items.length) return <section className="portal-empty"><h2>No conversations yet</h2><p>Messages linked to bookings will appear here.</p></section>;
  return <div className="conversation-layout"><nav aria-label="Conversations">{items.map((item) => <button className={selected?.id === item.id ? "selected" : ""} key={item.id} onClick={() => setSelected(item)}>{item.offeringTitle}<span>Booking {item.bookingStatus.replaceAll("_", " ")}</span></button>)}</nav>{selected && (messages ? <MessageThread context={`${selected.offeringTitle} · booking ${selected.bookingId}`} messages={messages} busy={busy} onSend={async (body) => { setBusy(true); setError(null); try { await api(`/api/conversations/${selected.id}/messages`, { body }); const rows = await api<MessageRecord[]>(`/api/conversations/${selected.id}/messages`); setMessages(rows.map((row) => ({ id: row.id, senderName: row.sender_id === viewerId ? "You" : "Participant", body: row.body, sentAt: row.created_at }))); } catch (cause) { setError(cause instanceof Error ? cause.message : "Message could not be sent."); } finally { setBusy(false); } }} /> : <p role="status">Loading messages…</p>)}</div>;
}

