# HerEnglishSpace

Next.js application for students, teachers, and admins, hosted on Vercel with a Neon Postgres database. The approved scope is in [`plans/`](plans/); API details and verification steps are in [`docs/api.md`](docs/api.md).

## Run locally

1. Use Node.js 22 or newer (the Neon driver relies on the built-in WebSocket) and run `npm install`.
2. Create a Neon project (any region near your Vercel region). Copy its **pooled** connection string.
3. Copy `.env.example` to `.env.local` and fill `DATABASE_URL`, `AUTH_SECRET` (`npx auth secret`), `CRON_SECRET` (any long random string) and `NEXT_PUBLIC_SITE_URL`. `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` are used by Google sign-in. Never commit `.env.local`.
4. Create the tables: `npm run db:migrate`. It applies `db/migrations/*.sql` in order, once each, and is safe to re-run.
5. Run `npm run dev` and open `http://localhost:3000`. Use `npm run typecheck` and `npm run build` for local checks.

## Deploy on Vercel

1. Import the repository as a Vercel project and add `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `CRON_SECRET` and `NEXT_PUBLIC_SITE_URL` (your production URL) in Project Settings, Environment Variables. Use a separate Neon branch or database for previews if you want isolation.
2. Run `npm run db:migrate` once against the production `DATABASE_URL` (from your machine, with that variable set) before the first deploy and after adding any new migration.
3. [`vercel.json`](vercel.json) schedules `/api/cron/expire-reservations` daily at 03:00 UTC, the most frequent schedule the Hobby plan allows. Vercel sends `Authorization: Bearer $CRON_SECRET`; the route rejects anything else. **Seat capacity never depends on this job:** lapsed holds are ignored when availability is computed, expired inside the reservation transaction, and expired whenever bookings or payments are read. The cron only tidies old rows and sends the expiry notifications on a quiet day. On the Pro plan, tighten it (for example `*/10 * * * *`) so expiry notifications arrive promptly.

## First admin and operations

New Google sign-ins receive the student role. After the intended first admin has signed in once with a verified Google email, a trusted operator runs `npm run db:bootstrap-admin -- person@example.com` against the production `DATABASE_URL`. The script refuses if any admin already exists or if the email is not Google-verified, and it is not exposed through the app. Admins can then create one-use teacher/admin invitations (valid 7 days); deliver the returned token privately to the matching verified-email user.

Reservations use a **provisional 60-minute hold**, defined once as `BOOKING_HOLD_MINUTES` in [`src/server/config.ts`](src/server/config.ts). The hold duration and late-payment handling need owner approval before public launch.

## Before public launch

Obtain owner-approved schedules, timezones, teacher identities, prices, payment instructions, contact details, cancellation/refund/reschedule rules, and image rights. The verified source ledger is [`content/verified/ledger.md`](content/verified/ledger.md); topic mentions alone do not establish a bookable offering. Resolve how conference listings fit the product before publishing them.

Run the role, privacy, concurrent-booking, expiry, payment, notification, accessibility, migration, and deployment checks in [`docs/api.md`](docs/api.md) and the plans against a configured Neon project. The presence of app routes and migrations does not establish that these flows have passed integration testing.
