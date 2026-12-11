# Architecture and handoff

## Selected foundation

- One Next.js App Router application using TypeScript. `src/app` hosts pages and route handlers; `src/server` hosts server-only business operations.
- A separate HerEnglishSpace Supabase project provides Google OAuth, PostgreSQL, and storage. No Darso credentials, records, or assets are reused.
- The server owns privileged operations and checks roles. PostgreSQL policies protect direct data access. Booking capacity and expiry are enforced transactionally in the database.
- UI and server exchange the shapes in `src/contracts/domain.ts`. The contracts are a starting agreement; coordinate changes before altering fields or status strings.
- No public listing, price, schedule, payment instruction, or policy is seeded without verified source evidence or owner approval.

## Operation boundary

The data/backend owner defines implementations in `src/server`, `src/app/api`, and `supabase`. The frontend owner calls those operations and owns page/components in `src/app` outside `api`, `src/components`, and `src/styles`. Avoid direct Supabase mutations from client components. Keep service-role credentials server-only.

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
