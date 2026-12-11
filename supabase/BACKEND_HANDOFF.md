# Backend handoff

The Next.js route at `/api/[...path]` accepts a Supabase access token in `Authorization: Bearer <token>` for protected operations. Responses use `{ data, error }`. The frontend should obtain the token through the independent HerEnglishSpace Supabase Google OAuth project. Public listing routes need no token. No service-role key belongs in the browser.

| Method | Path | Input | Permission |
| --- | --- | --- | --- |
| GET | `/api/offerings` | none | public, published only |
| GET | `/api/offerings/{id}/sessions` | none | public, published only |
| GET | `/api/teacher/offerings` | none | signed-in teacher's listings |
| GET | `/api/teacher/sessions` | none | teacher's sessions with live seat counts |
| GET | `/api/teacher/bookings` | none | teacher's related bookings and conversation IDs |
| POST | `/api/offerings` | `type`, `title`, `description`, `sourceUrl?`, `verificationNotes?` | teacher |
| PATCH | `/api/offerings/{id}` | `title`, `description`, `sourceUrl?`, `verificationNotes?` | owning teacher; returns listing to draft |
| POST | `/api/offerings/{id}/sessions` | `startsAt`, `endsAt`, `timezone`, `capacity`, `locationOrMethod?` | owning teacher, draft listing |
| PATCH | `/api/sessions/{id}` | same fields, or `{ "cancel": true }` | owning teacher, draft listing, no active bookings |
| POST | `/api/offerings/{id}/submit` | `{}` | owning teacher |
| GET | `/api/admin/submissions` | none | admin |
| GET | `/api/admin/payments` | none | admin; up to 200 awaiting or confirmed bookings with payment review fields |
| POST | `/api/offerings/{id}/review` | `{ "approve": true/false }` | admin |
| POST | `/api/bookings` | `sessionId` | student; capacity-safe reservation |
| GET | `/api/bookings` | none | own or related bookings per database policy |
| POST | `/api/bookings/{id}/confirm-payment` | `reference`, optional `amountMinor`, `currency`, `method` | admin |
| GET/POST | `/api/conversations/{id}/messages` | POST: `body` | participant or admin |
| GET | `/api/conversations` | none | own, related, or admin conversations |
| GET | `/api/notifications` | none | recipient |
| PATCH | `/api/notifications/read` | `notificationId` | recipient |
| GET | `/api/auth/profile` | none | signed-in user |
| POST | `/api/invitations` | `email`, `role` | admin; returns a one-time raw token to deliver privately |
| POST | `/api/invitations/accept` | `token` | invited, verified-email user |

Public offerings, bookings, sessions, profile, and dashboard read endpoints return camel-case fields. Teacher/admin mutation and message/notification responses currently use database snake-case fields; adapt those at the UI boundary until the shared contract expands.

## Invitation and first admin

New Supabase auth users start as students. Configure **Google as the only enabled provider** in the new project. After the owner's first Google sign-in, an operator with the new project's service-role credentials invokes `bootstrap_first_admin(user_uuid)` once through the Supabase REST RPC using the service-role bearer token in a trusted operator environment. It rejects a second bootstrap. Do not expose this operation through the app. Thereafter admins issue one-use invitations; the recipient signs in with a verified matching email and accepts the token. The API returns raw invitation tokens only once and does not email them.

## Database verification when the project is available

1. Apply migrations 001–003 to a clean, independent Supabase project. Confirm `supabase db reset` succeeds if using Supabase CLI locally.
2. Create a Google-signed-in admin, teacher, and two students. Bootstrap the admin, invite/accept the teacher, then create and approve a one-seat offering/session.
3. Send simultaneous `POST /api/bookings` requests with the two different student bearer tokens and the same session ID. Assert exactly one `awaiting_payment` response, one `CAPACITY_FULL`, and one active booking row. Repeat after the hold expires; assert a seat is released and the old booking becomes `expired`.
4. Try teacher listing edit as a student and approval as a teacher; expect `FORBIDDEN`. Try reading another student's messages and marking their notification read; expect no data or `FORBIDDEN`/`NOT_FOUND`.
5. Confirm payment as admin, then retry with the same reference; assert one confirmed payment and one audit event. Retry with a different reference and expect `CONFLICT`.
6. Check the teacher and student notifications for booking, payment, expiry, review, invitation acceptance, and message events.

The reservation function currently defaults to a **provisional 60-minute hold**. The app route does not permit clients to choose a duration. Configure an authenticated service job to invoke `expire_reservations()` on an agreed schedule. Owner policy is required before changing the hold, late payment handling, or cancellation behavior.
