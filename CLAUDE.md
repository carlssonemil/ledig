# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

## Commands

```bash
npm run dev        # dev server
npm run build      # production build (also type-checks)
npm test           # vitest run (pure-logic and token/contrast tests under src/**/*.test.ts[x])
npm run lint       # eslint . (flat config in eslint.config.mjs, eslint-config-next)
npx tsc --noEmit   # type check
```

`.npmrc` sets `legacy-peer-deps=true` (vitest 5 vs a `better-auth` peer range pulled in by `@neondatabase/auth`). Never write to the live database from scripts; test logic through the pure functions.

## Product

**Semester** is a vacation planner. Sweden-only by design: Swedish holidays/weekdays are built in, there is no `country_code`, and all UI copy is Swedish (no i18n). Visual rules live in `DESIGN.md`, intent in `PRODUCT.md`; decisions for the current cleanup are in `tasks/todo.md`.

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `@base-ui/react` primitives (shadcn-style, see `components.json`), Neon Postgres via raw tagged SQL (`src/lib/db.ts`), Neon Auth (`src/lib/auth/server.ts`).

## Routes

| Route | Notes |
|---|---|
| `/` | Landing page. Never redirects. Footer links to emilcarlsson.se. |
| `/sign-in`, `/sign-up` | `src/app/(auth)`; server actions in `src/actions/auth.ts` |
| `/onboarding` | 3-step wizard: basics (annual days, accrual start), rules (half-days, working days), carry-over (stored/extra batches). Completed users are redirected to `/planning`. |
| `/planning` | Main dashboard (server component fetches, `DashboardClient` renders) |
| `/api/auth/[...path]` | Neon Auth handler |

There is no holidays API route; holidays are fetched server-side through `src/lib/holidays.ts` and cached in `national_holidays`.

## Domain rules

- **"Today" is Europe/Stockholm** on server and client (`src/lib/stockholm.ts`). Do not use `CURRENT_DATE` or `toISOString()` for today.
- **Pools** (`vacation_day_pools`): `normal` (one per user, `day_count` follows `annual_days`), `stored` (carried-over), `extra` (labelled, optional expiry). Multiple stored/extra pools are normal.
- **Pool choice is server-side.** Actions take a pool *type*, never a pool id. Among pools of that type with `accrual_date <= date <= expiry_date` and enough remaining capacity, the earliest expiry wins.
- **Accrual year** starts on `(accrual_month, accrual_day)`; Feb 29 clamps to Feb 28 in non-leap years. The normal pool allowance is per accrual year in both views. In calendar view the balance shown is for the accrual window containing today (if today is in the viewed year) or the first day of the viewed year, and the UI says which accrual year it is.
- **Half-day eves**: the eve is the day before an eve-eligible holiday. Eve on Saturday moves the half day to the preceding Friday; Sunday or Monday eves give no half day. `evesAreFullDaysOff` only applies when half-days are enabled. Half days count 0.5, full-day-off eves 0, holidays are skipped. Range planning charges exactly like single-day planning through the shared day classifier (`src/lib/day-calendar.ts`).
- Deleting a pool that has planned days is blocked with an `{error}` listing the dates. Planned days on a day that is no longer a working weekday stay visible, editable and removable.

## Code map

- `src/lib/` — pure logic and tests: `stockholm`, `holidays`, `day-calendar`, `day-map` (`DayCellState`, `DayInfo`), `pool-balance`, `planning-*`, `day-labels` (cell class names/styles), `planner-constants` (weekday order, half-day rule options, `accrualToIso`; shared by onboarding and settings), `theme`.
- `src/actions/` — server actions: `auth`, `onboarding`, `planned-days`, `settings`, `year-data`. Actions may return `{error}`; clients must handle both that and a thrown error.
- `src/components/ui/` — primitives actually in use (button, calendar, date-picker, dialog, drawer, field, input, popover, radio-cards, stepper, switch, tooltip). Delete rather than keep unused ones. Give switches, radio groups, steppers and date pickers accessible names.
- `src/app/_components/` — landing page components; `src/app/planning/_components/` — dashboard components; `src/app/onboarding/_components/` — wizard. Separate, all active.
- `src/app/globals.css` — theme tokens (light "Lera & papper", dark "Sommarkväll") plus `mf-cell` / `mini-cell` day-cell classes built dynamically in `src/lib/day-labels.ts`. Check usage (including dynamic class names) before removing a token. Use tokens, never `bg-white`/`text-white`; there is no red, errors use `--warn`.
- `db/schema.sql` / `db/reset_db.sql` — schema (needs Neon Auth enabled first) and reset.

## Environment

`.env.local` needs `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.

## Lint status

`npm run lint` runs the Next 16 flat config. React-compiler-era rules (`react-hooks/refs`, `set-state-in-effect`) flag some planning and hook files; fix them when touching those files rather than disabling the rules.

## Workflow

Plan in `tasks/todo.md`, record corrections in `tasks/lessons.md`, and verify with `npx tsc --noEmit && npm test` (and `npm run build` before finishing).
