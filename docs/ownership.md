# File ownership during parallel work

| Owner | Exclusive edit area | Coordinate before editing |
| --- | --- | --- |
| Repository/scaffold chat | Root config (`package.json`, lockfile, `tsconfig.json`, `.gitignore`, `.env.example`), `src/contracts`, `docs/architecture.md`, `docs/ownership.md` | All changes after handoff |
| Data/backend chat | `db/**`, `scripts/**`, `vercel.json`, `src/server/**`, `src/app/api/**`, backend tests | Contract types and root dependencies |
| Frontend chat | `src/app/**` except `src/app/api/**`, `src/components/**`, `src/styles/**`, frontend tests | Contract types and root dependencies |
| Content/launch chat | `content/verified/**` (source ledger), `content/approved/**` (future publication content), `docs/content/**`, `docs/operations/**` | Public claims, seeds, and launch configuration |

Root config and `src/contracts/domain.ts` changes need a short cross-chat handoff before editing. Do not commit generated `.next`, local `.env` files, or the ignored Instagram capture. The source plans in `plans/**` remain the approved baseline; proposed scope changes go through the product owner.
