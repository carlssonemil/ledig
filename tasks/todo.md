# Codebase review fixes (2026-11-16)

Source of truth for decisions. All work happens in /Users/emil/dev/semester (uncommitted tree, NOT the git worktree).
Verification gate for every phase: `npx tsc --noEmit` clean, `npx vitest run` green, and (final) `npx next build` passes.
Do NOT run anything that writes to the live database (no scripts that mutate data); test logic via pure functions.

## Owner decisions
1. Multiple stored/extra pools are real. Server picks the pool: action input is a pool TYPE, never a pool id.
   Pick rule: among pools of that type with accrual_date <= planned date <= expiry_date and enough remaining capacity, take earliest expiry first.
2. `accrual_day` matters. Normal-pool accrual year starts on (accrual_month, accrual_day). Feb 29 clamps to Feb 28 in non-leap years.
3. Normal pool allowance is per accrual year, ALWAYS — also in Kalenderår view. In calendar view the balance shown is for the accrual window containing an anchor date: today if today is inside the viewed calendar year, else the first day of the viewed year. UI labels which accrual year the balance refers to.
4. Range planning charges exactly like single-day planning (half-day eves 0.5, full-day-off eves 0 / skipped, holidays skipped). Server and preview use the same shared day classifier.
5. Half-day eve rule (CORRECTED by owner): only for red days (national holidays). Eve = day before the red day H. H on Tue–Sat -> the eve itself is the half day. H on Sunday (eve Saturday) -> preceding Friday is the half day. H on Monday -> no half day. Target that is itself a holiday/non-working is skipped.
   `evesAreFullDaysOff` only applies when half-days are enabled.
6. Changing annual_days rewrites the normal pool day_count (accepted).
7. Deleting a pool that has planned days is BLOCKED: return `{error}` listing the affected dates (Swedish copy); UI shows it.
8. "Today" is Europe/Stockholm everywhere (server and client). No CURRENT_DATE / toISOString for today.
9. View toggle + year navigation available on <lg screens if it fits/looks good (desktop-first).
10. Remove "Kom ihåg mig".
11. Completed users hitting /onboarding redirect to /planning. `/` never redirects. Footer: "© {current year} Emil Carlsson" linking https://emilcarlsson.se (no "Semester AB").
12. Delete unused UI files/exports/variants/tokens.
13. Planned days on a now non-working weekday stay visible, editable, removable.
14. Delete design/, docs/superpowers/, .impeccable/, .superset/, semester-dev-plan.md.

## Phases
- [x] A. Core lib (src/lib, db/schema.sql, db.ts, auth/server.ts env checks): stockholm.ts, accrual window w/ day, holidays.ts (eve rule, timeout, atomic insert, gating), shared `day-calendar` classifier + dayMap builder, pool-balance, day-map types (DayCellState moves into lib/day-map.ts; delete ui/day-cell.tsx), tests, schema constraints/unique normal-pool index/idempotent, reset_db.sql.
- [x] D. Onboarding/landing/ui/css/deps/docs cleanup (parallel with A): src/app/onboarding/**, src/app/_components/**, src/components/**, globals.css, package.json, README/CLAUDE.md/components.json/tsconfig, auth forms (rememberMe), providers.tsx, footer, repo clutter deletion, creates src/lib/planner-constants.ts (weekdays, half-day rule options, accrualToIso).
- [x] B. Server actions (after A): planned-days, settings, onboarding, year-data, auth, planning/page.tsx data layer, proxy matcher, delete holidays API route, validation + transactions (+ row lock to serialize per user).
- [x] C. Planning UI (after B): dashboard-client refactor, error handling/rollback, race guards, URL/back sync, a11y, mobile view/year nav, settings-modal, plan modal, perf, dead state.
- [x] E. Final verification: tsc, vitest, next build, grep for leftovers, docs update.

## Review (2026-11-16)
- Final: `tsc` clean, vitest 198/198, eslint clean, `next build` passes.
- Not verified in a browser: all dashboard/settings/plan-modal UI, popover focus, mobile nav, switch-thumb colors.
- Not run against the live DB: db/schema.sql and db/migrations/2026-11-16-hardening.sql (must be applied manually; migration dedupes normal pools and adds CHECKs).
- Build logs a harmless neon-auth cookie warning for /sign-in and /sign-up (dynamic routes during prerender).
