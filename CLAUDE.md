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

**Semester** is a vacation planner. Sweden-only by design: Swedish holidays/weekdays are built in, there is no `country_code`, and all UI copy is Swedish (no i18n). Visual rules live in `DESIGN.md`, intent in `PRODUCT.md`; the owner decisions behind the 2026-11 review/hardening pass (and the review notes) are in `tasks/todo.md`.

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
- **Half-day eves** apply only to red days (national holidays, `röda dagar`), never to observances such as Julafton/Nyårsafton/Midsommarafton. For a red day H: Tuesday–Saturday → the eve (H−1) is the half day; Sunday → the preceding Friday; Monday → no half day. A target that is itself a holiday or non-working day is skipped. The rule lives in `halfDayDateForHoliday` (`src/lib/holidays.ts`). `evesAreFullDaysOff` (Dec 24, Dec 31, Midsummer Eve) only applies when half-days are enabled. Half days count 0.5, full-day-off eves 0, holidays are skipped.
- **One cost model.** Single-day and range planning both charge through the shared day classifier (`createDayClassifier` in `src/lib/day-calendar.ts`); the server never trusts a client-supplied cost. `isHalfDay` is only accepted on half-day eves (or any day under the `manual` rule). Ranges are capped at 366 days, already-planned days in a range are not double-charged, and expiry/accrual are checked against the planned date.
- Deleting a pool that has planned days is blocked: `saveSettingsAction` returns `{error, blockedPools}` naming the dates and saves nothing. Lowering a stored/extra pool below its used days is rejected too. (Lowering `annual_days` below days already planned is not blocked.) Planned days on a day that is no longer a working weekday stay visible, editable and removable.

## Code map

- `src/lib/` — pure logic and tests: `stockholm`, `date-key`, `holidays` (Nager.Date fetch/cache, half-day rule), `day-calendar` (classifier, `buildDayMap`), `day-map` (`DayCellState`, `DayInfo`), `pool-balance` (`fetchPoolBalance`, `pickPool`), `allocation` (pure plan/range allocation), `validation` (typed input parsers, Swedish errors), `year-data-loader` (shared by the page and `fetchYearDataAction`), `year-view`/`year-window` (view/year helpers; `year-view` touches the db, `year-window` is client-safe), `planner-state` (optimistic reducer with per-date rollback), `planning-*`, `year-grid` (timeline geometry, label placement, arrow-key navigation for the year grid), `use-element-width`, `day-labels`, `planner-constants`, `blocked-pools`, `theme`. Client components must not import modules that pull in `db.ts` (`day-calendar`, `holidays`, `pool-balance`, `year-view`).
- `src/actions/` — server actions: `auth`, `onboarding`, `planned-days`, `settings`, `year-data`. They validate input with `src/lib/validation.ts`, return `{error}` for expected failures (clients must also handle a thrown error), and write inside `withTransaction` (`src/lib/db-tx.ts`, Neon `Pool` over WebSocket) after `SELECT … FOR UPDATE` on the user's `user_settings` row, which serializes concurrent planning/settings calls per user.
- `src/components/ui/` — primitives actually in use (alert, button, calendar, date-picker, dialog, drawer, field, form-card, input, popover, radio-cards (onboarding only), stepper, switch, tooltip); `LegendBar` lives in `src/components/legend-bar.tsx`. Delete rather than keep unused ones. Give switches, radio groups, steppers and date pickers accessible names.
- `src/app/planning/_hooks/` — `use-planner` (dayMap + balance + serialized mutation queue), `use-year-window` (year/view/URL/loading). After any mutation the balance is re-read from the server (`fetchBalanceAction`) with a request token; no client-side delta math.
- Plan and settings modals: pure helpers `src/app/planning/_components/plan-summary.ts` (labels, deduction note, shortfall text) and `settings/settings-state.ts` (tab order, error-to-tab mapping, dirty check, tab keyboard model) carry the tests; `range-result`, `plan-pool-tiles`, `settings/settings-nav`, `half-day-rule-cards`, `weekday-chips` are the presentational parts. Settings keeps all three panels mounted and only hides the inactive ones.
- `src/app/_components/` — landing page components; `src/app/planning/_components/` — dashboard components (`summary-panel` with `year-timeline`, `year-toolbar`, `year-grid`, `upcoming-list`, `day-editor`); `src/app/onboarding/_components/` — wizard. Separate, all active.
- `src/app/globals.css` — theme tokens (light "Lera & papper", dark "Sommarkväll") plus the `mini-cell` day-cell classes (fixed 20px inside `.year-grid`, fluid on the landing page) built dynamically in `src/lib/day-labels.ts`. Check usage (including dynamic class names) before removing a token. Use tokens, never `bg-white`/`text-white`; there is no red, errors use `--warn`.
- `db/schema.sql` / `db/reset_db.sql` / `db/migrations/` — idempotent schema with CHECK constraints and a partial unique index (one normal pool per user), reset (drops only; re-run `schema.sql`), and the hardening migration for existing databases. Migrations are applied manually, never from scripts.

## Environment

`.env.local` needs `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.

## Lint status

`npm run lint` runs the Next 16 flat config and is clean. Keep it that way; fix React-compiler-era rule hits (`react-hooks/refs`, `set-state-in-effect`) rather than disabling them. Prefer `useSyncExternalStore` for browser-state hooks.

## Workflow

Plan in `tasks/todo.md`, record corrections in `tasks/lessons.md`, and verify with `npx tsc --noEmit && npm test` (and `npm run build` before finishing).
