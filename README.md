# HerEnglishSpace

Independent Next.js and Supabase application for students, teachers, and admins. The approved scope is in [`plans/`](plans/); API details and verification steps are in [`supabase/BACKEND_HANDOFF.md`](supabase/BACKEND_HANDOFF.md).

## Run locally

1. Use Node.js 20.9 or newer and run `npm install`.
2. Create a **new HerEnglishSpace Supabase project**. Configure its Google OAuth provider with a separate Google OAuth app. In Google Cloud, use the Supabase callback URL shown in that project's provider settings as the authorized redirect URI. Set the Supabase site URL to `http://localhost:3000` for local use and allow `http://localhost:3000/auth/callback` as an auth redirect. Configure equivalent site and auth redirect URLs for each deployed environment.
3. Copy `.env.example` to `.env.local`. Fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` from the new project. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only and out of Git. Never use Darso credentials, data, or storage.
4. Apply the SQL migrations in filename order to that project: `202612110001_core.sql`, `202612110002_operations.sql`, `202612110003_management.sql`, then `202612110004_dashboard_reads.sql`. Use the Supabase CLI or SQL editor against the independent project; verify the target project before applying.
5. Run `npm run dev` and open `http://localhost:3000`. Use `npm run typecheck` and `npm run build` for local checks.

## First admin and operations

New Google sign-ins receive the student role. After the intended first admin signs in with a verified Google email, a trusted operator invokes `bootstrap_first_admin(user_uuid)` once through Supabase REST RPC with the **new project's** service-role authorization. This operation is not exposed through the app and rejects a second bootstrap. Admins can then create one-use teacher/admin invitations; deliver returned tokens privately to matching verified-email users. See the backend handoff for invitation and API details.

Reservations currently use a **provisional 60-minute hold**. Before relying on expiry, configure an authenticated scheduled job to call `expire_reservations()` and verify that expired holds release capacity. The hold duration, job schedule, and late-payment handling need owner approval before public launch.

## Before public launch

Obtain owner-approved schedules, timezones, teacher identities, prices, payment instructions, contact details, cancellation/refund/reschedule rules, and image rights. The verified source ledger is [`content/verified/ledger.md`](content/verified/ledger.md); topic mentions alone do not establish a bookable offering. Resolve how conference listings fit the product before publishing them.

Run the role, privacy, concurrent-booking, expiry, payment, notification, accessibility, migration, and deployment checks in the backend handoff and plans against the configured project. The presence of app routes and migrations does not establish that these flows have passed integration testing.
