import Link from "next/link";
import type { Booking, OfferingSummary, PaymentRecord, Session } from "@/contracts/domain";

const bookingLabels: Record<Booking["status"], string> = { awaiting_payment: "Awaiting payment", confirmed: "Confirmed", expired: "Expired", cancelled: "Cancelled" };

export function OfferingCard({ offering }: { offering: OfferingSummary }) {
  return <article className="record-card"><span>{offering.type}</span><h2><Link href={`/offerings/${offering.id}`}>{offering.title}</Link></h2><p>{offering.description}</p><p>With <Link href={`/teachers/${offering.teacher.id}`}>{offering.teacher.displayName}</Link></p></article>;
}

export function SessionChoice({ session, selected, onSelect }: { session: Session; selected: boolean; onSelect: (id: string) => void }) {
  const start = new Date(session.startsAt);
  const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: session.timezone }).format(start);
  return <label className="session-choice"><input type="radio" name="session" value={session.id} checked={selected} disabled={session.availableSeats < 1} onChange={() => onSelect(session.id)} /><span><strong>{date}</strong><br />{session.timezone}{session.locationOrMethod && <> · {session.locationOrMethod}</>}</span><span>{session.availableSeats > 0 ? `${session.availableSeats} places available` : "Full"}</span></label>;
}

export function BookingStatusCard({ booking, payment }: { booking: Booking; payment?: PaymentRecord }) {
  return <article className="record-card"><h2>{bookingLabels[booking.status]}</h2><p>Booking {booking.id}</p>{booking.expiresAt && booking.status === "awaiting_payment" && <p>Held until {new Date(booking.expiresAt).toLocaleString()}</p>}{payment && <p>Payment: {payment.status}</p>}</article>;
}

export function ApprovalCard({ offering, onApprove, onRequestChanges, busy = false }: { offering: OfferingSummary; onApprove: (id: string) => void; onRequestChanges: (id: string) => void; busy?: boolean }) {
  return <article className="record-card"><h2>{offering.title}</h2><p>{offering.description}</p><p>Submitted by {offering.teacher.displayName}</p><div className="action-row"><button className="button" disabled={busy} onClick={() => onApprove(offering.id)}>Approve program</button><button className="button button-outline" disabled={busy} onClick={() => onRequestChanges(offering.id)}>Request changes</button></div></article>;
}

export function PaymentReviewCard({ booking, payment, onConfirm, busy = false }: { booking: Booking; payment: PaymentRecord; onConfirm: (bookingId: string, reference: string) => void; busy?: boolean }) {
  return <article className="record-card"><h2>Payment review</h2><p>Booking {booking.id}</p><p>Status: {payment.status}</p>{payment.amountMinor !== null && payment.currency && <p>Recorded amount: {new Intl.NumberFormat("en", { style: "currency", currency: payment.currency }).format(payment.amountMinor / 100)}</p>}<form onSubmit={(event) => { event.preventDefault(); const reference = String(new FormData(event.currentTarget).get("reference") ?? "").trim(); if (reference) onConfirm(booking.id, reference); }}><label htmlFor={`reference-${booking.id}`}>Verified payment reference</label><input id={`reference-${booking.id}`} name="reference" required defaultValue={payment.reference ?? ""} /><button className="button" disabled={busy || booking.status !== "awaiting_payment"}>Confirm payment</button></form></article>;
}

export type ThreadMessage = { id: string; senderName: string; body: string; sentAt: string };
export function MessageThread({ context, messages, onSend, busy = false }: { context: string; messages: ThreadMessage[]; onSend: (body: string) => void; busy?: boolean }) {
  return <section className="thread"><h2>{context}</h2><div aria-live="polite">{messages.length ? messages.map((message) => <article className="message" key={message.id}><strong>{message.senderName}</strong><time dateTime={message.sentAt}>{new Date(message.sentAt).toLocaleString()}</time><p>{message.body}</p></article>) : <p>No messages in this conversation yet.</p>}</div><form onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = String(new FormData(form).get("message") ?? "").trim(); if (body) { onSend(body); form.reset(); } }}><label htmlFor="message-body">Message</label><textarea id="message-body" name="message" rows={4} required /><button className="button" disabled={busy}>Send message</button></form></section>;
}
