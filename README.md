# HerEnglishSpace

Independent mobile-first learning platform for students, teachers, and admins. See [architecture](docs/architecture.md), [file ownership](docs/ownership.md), and the approved [plans](plans/).

## Local setup

1. Use Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and provide credentials from a new HerEnglishSpace Supabase project.
4. Run `npm run dev` after the frontend owner adds the App Router entry pages.

The repository scaffold intentionally has no page or backend implementation yet. `npm run typecheck` checks the shared contracts now; app build verification belongs to the integration phase.
