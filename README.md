# Semester

Vacation planner for Swedish employees. Set up your leave entitlement once, then plan days on a year overview and a focused month grid that know about Swedish red days, half-day eves and your working week. The UI is in Swedish, and light and dark themes are included.

## Features

- **Three pools, one budget.** Normal (per accrual year), stored (carried over) and extra (labelled, optional expiry) days. You can have several stored and extra pools. The server picks which pool a day is drawn from.
- **Accrual year.** The allowance resets on your own accrual date, shown as "Semesterår" next to the calendar-year view.
- **Swedish holidays.** Fetched from Nager.Date and cached in the database. Half-day eves follow your rule and only apply to red days.
- **Day and range planning.** Plan a day in a popover, or a whole range in a modal. Both are charged by the same rules and blocked if you would overdraw.
- **Settings.** Allocation, working days, half-day rules and pools can be edited later. A pool that still has planned days cannot be deleted.
- **Desktop first**, with a mobile layout.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Base UI with shadcn-style components, Neon Postgres (raw SQL) and Neon Auth, Vitest.

## Getting started

```bash
npm install          # .npmrc enables legacy-peer-deps (vitest 5 vs a better-auth peer range)
# create .env.local with the variables below
npm run dev
```

Environment variables in `.env.local`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `NEON_AUTH_BASE_URL` | Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | Secret used to sign the auth session cookie |

## Database

Enable Neon Auth on the database first, then apply `db/schema.sql`. It is idempotent.

- **New database:** run `db/schema.sql`.
- **Existing database:** run `db/migrations/2026-11-16-hardening.sql` once. It removes duplicate normal pools, then adds CHECK constraints and the unique index.
- **Start over:** `db/reset_db.sql` drops the app tables. Run `db/schema.sql` afterwards.

Migrations are applied by hand and never from scripts.

## Scripts

| Command | |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npx tsc --noEmit` | Type check |

## Docs

Architecture and conventions are in `CLAUDE.md`, the visual language in `DESIGN.md` and product intent in `PRODUCT.md`.

## Author

Emil Carlsson, [emilcarlsson.se](https://emilcarlsson.se)
