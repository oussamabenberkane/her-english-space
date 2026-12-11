# Architecture and handoff

## Selected foundation

- One Next.js App Router application using TypeScript. `src/app` hosts pages and route handlers; `src/server` hosts server-only business operations.
- Vercel hosts the app and a Neon Postgres database holds the data (`db/migrations`, applied with `npm run db:migrate`). Google sign-in uses Auth.js (`src/auth.ts`, `@auth/neon-adapter`) with database sessions in an HttpOnly cookie; `src/server/session.ts` `requireUser()` reads it. No Darso credentials, records, or assets are reused.
- The browser never talks to the database. Route handlers in `src/app/api` check the caller's role and active status (`src/server/access.ts`) and reject cross-origin mutations, then call `src/server` operations that run in transactions with `SELECT ... FOR UPDATE`. Booking capacity is enforced by locking the session row; expired holds never count toward capacity, whether or not the daily cron has run.
- UI and server exchange the shapes in `src/contracts/domain.ts`. The contracts are a starting agreement; coordinate changes before altering fields or status strings.
- No public listing, price, schedule, payment instruction, or policy is seeded without verified source evidence or owner approval.

## Operation boundary

The data/backend owner defines implementations in `src/server`, `src/app/api`, `db`, and `scripts`. The frontend owner calls those operations and owns page/components in `src/app` outside `api`, `src/components`, and `src/styles`. Client components call only the API routes. Keep `DATABASE_URL` and auth secrets server-only.

Initial operations to agree before UI integration:

| Operation | Input | Result | Permission |
| --- | --- | --- | --- |
| List published offerings | filters | `OfferingSummary[]` | Public |
| List offering sessions | offering ID | `Session[]` | Public; approved offering only |
| Reserve session | session ID | `Booking` or `CAPACITY_FULL` | Student; atomic |
| List my bookings | none | `Booking[]` | Student |
| Submit offering | offering ID | updated status | Owning teacher |
| Approve offering | offering ID | updated status | Admin |
| Confirm payment | booking ID, verified reference | `PaymentRecord`, confirmed booking | Admin |
| Read/send messages | conversation ID, message | thread/message | Participant or admin |

The backend owner must publish route paths, request schemas, and auth behavior before frontend integration. The frontend owner may use typed adapters locally until those routes exist; adapters must not imply unverified content is real.

## Decisions still required before release

- Reservation hold length, expiry cleanup, and late-payment outcome.
- Cancellation, refund, and reschedule policy.
- Verified content, prices, schedules, staff identities, contact details, payment instructions, and image rights.
- Conference listing treatment: separate event content or an approved expansion of `OfferingType`.
- Notification delivery channels and operational responsibilities.

## Start conditions

Data/backend may start schema and permission work now, leaving the unresolved booking policy configurable until approved. Frontend may start structural screens and states now using the shared types, with no invented prices or schedules. Neither stream should publish real listings or finalize booking expiry behavior until owner details arrive.
