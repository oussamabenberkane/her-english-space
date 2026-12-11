# API reference and verification

Routes live under `src/app/api` (catch-all `[...path]`, plus `cron/expire-reservations` and, with sign-in, `auth/*`). Responses are `{ data, error }`. Protected routes read the Auth.js session cookie; there is no bearer token. Every POST/PATCH must carry a same-origin `Origin` header. Role and active-status checks happen in `src/server/access.ts`; business rules and transactions are in the other `src/server` modules.

| Method | Path | Input | Permission |
| --- | --- | --- | --- |
| GET | `/api/offerings` | none | public, published only |
| GET | `/api/offerings/{id}/sessions` | none | public, published only |
| GET | `/api/teacher/offerings` | none | teacher: own listings |
| GET | `/api/teacher/sessions` | none | teacher: sessions with live seat counts |
| GET | `/api/teacher/bookings` | none | teacher: related bookings and conversation IDs |
| POST | `/api/offerings` | `type`, `title`, `description`, `sourceUrl?`, `verificationNotes?` | teacher |
| PATCH | `/api/offerings/{id}` | `title`, `description`, `sourceUrl?`, `verificationNotes?` | owning teacher; returns listing to draft |
| POST | `/api/offerings/{id}/sessions` | `startsAt`, `endsAt`, `timezone`, `capacity`, `locationOrMethod?` | owning teacher, draft listing |
| PATCH | `/api/sessions/{id}` | same fields, or `{ "cancel": true }` | owning teacher, draft listing, no active bookings |
| POST | `/api/offerings/{id}/submit` | `{}` | owning teacher |
| GET | `/api/admin/submissions` | none | admin |
| GET | `/api/admin/payments` | none | admin; up to 200 awaiting or confirmed bookings |
| POST | `/api/offerings/{id}/review` | `{ "approve": true/false }` | admin |
| POST | `/api/bookings` | `sessionId` | student; capacity-safe reservation |
| GET | `/api/bookings` | none | own bookings (teachers: also their sessions'; admins: all) |
| POST | `/api/bookings/{id}/confirm-payment` | `reference`, optional `amountMinor`, `currency`, `method` | admin; idempotent for the same reference, otherwise `CONFLICT` |
| GET/POST | `/api/conversations/{id}/messages` | POST: `body` (max 10 messages per minute per sender) | participant or admin |
| GET | `/api/conversations` | none | own, related, or admin conversations |
| GET | `/api/notifications` | none | recipient |
| PATCH | `/api/notifications/read` | `notificationId` | recipient |
| GET | `/api/auth/profile` | none | signed-in user |
| POST | `/api/invitations` | `email`, `role` | admin; returns a one-time raw token (valid 7 days) |
| POST | `/api/invitations/accept` | `token` | invited, Google-verified-email user |
| GET | `/api/cron/expire-reservations` | `Authorization: Bearer $CRON_SECRET` | Vercel Cron only |

Public offerings, bookings, sessions, profile and dashboard reads return camelCase fields. Teacher/admin mutations, offerings lists, messages and notifications return database snake_case rows; adapt at the UI boundary until the shared contract expands.

## Verification still to run against a real Neon project

1. `npm run db:migrate` on a clean database succeeds and a second run applies nothing.
2. Sign in as an admin, a teacher and two students. Bootstrap the admin, invite and accept the teacher, then create and approve a one-seat offering/session.
3. Send simultaneous `POST /api/bookings` requests from the two students for the same session. Expect exactly one booking and one `CAPACITY_FULL`. Repeat after the hold lapses: the seat is released and the old booking becomes `expired`, with or without the cron having run.
4. Try a listing edit as a student and an approval as a teacher: expect `FORBIDDEN`. Try reading another student's messages and marking their notification read: expect `FORBIDDEN`/`NOT_FOUND`. Send a mutation with a foreign `Origin`: expect `FORBIDDEN`.
5. Confirm a payment as admin, retry with the same reference (one payment, one audit event), then with a different reference (`CONFLICT`).
6. Check student and teacher notifications for booking, payment, expiry, review, invitation acceptance and message events.
