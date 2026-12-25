# Ledig

Know how many vacation days you have left, and when you're off next.

A vacation planner for Swedish employees. Set up your vacation once, then see and plan the whole year in one calendar that knows Swedish red days, eves, half-days and your working week. The UI is in Swedish, with light and dark themes.

Live at [ledig.emca.app](https://ledig.emca.app). The app was called Semester until December 2026.

## Features

- **The year at a glance.** Days left, next vacation, twelve months and a list of what's planned.
- **Three kinds of days.** Normal (per vacation year), saved and extra, each with its own colour. Saved and extra days come in batches with an optional expiry date, and the one that expires first is used first.
- **Planning and editing in dialogs**, with undo for every change to the calendar.
- **Half-days and marks.** Half-days follow your rule or are marked by hand. A vacation day always costs one whole day. Free days can be marked as workdays.
- **Any vacation year.** It can start on any date. When that isn't 1 January, press the year in the title to switch between vacation year and calendar year.
- **Swedish holidays** from Nager.Date, cached in the database.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Base UI, Neon Postgres (raw SQL) and Neon Auth, Vitest.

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
- **Existing database:** run the files in `db/migrations/` that haven't been run yet, in this order.
  1. `2026-11-16-hardening.sql` removes duplicate normal pools, then adds CHECK constraints and the unique index.
  2. `2026-12-25-ledig.sql` adds `day_marks`, keeps planned half-days as marks and makes the eves free.
  3. `2026-12-25-holidays.sql` lets older databases save holidays for new years.
  4. `2026-12-25-drop-half-day.sql` removes `planned_days.is_half_day`. It refuses to run before number 2. The version of the app from before Ledig doesn't work after it.
- **Start over:** `db/reset_db.sql` drops the app tables. Run `db/schema.sql` afterwards.

Every migration can be run again without harm. They are applied by hand and never from scripts.

## Releasing

Vercel builds every branch and releases `main`. Run a migration that adds something just before merging the code that needs it, and one that removes something only after the live version has stopped using it. A new address for the site must also be added to the trusted domains in Neon Auth, or login won't work there.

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
