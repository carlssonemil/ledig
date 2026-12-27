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

---

# Planning page: year-only overview — Implementation Plan (2026-11-18)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the focused-month section of `/planning` with a dense year grid (20 px digit-less cells, date in tooltip) and a year timeline in the summary band.

**Architecture:** Pure geometry/navigation helpers in a new client-safe `src/lib/year-grid.ts` (tested), a `YearGrid` and a `YearTimeline` component built on them, and `DashboardClient` rewired to render them; month-focus state, month stepping and the mobile month nav are deleted. Data flow (`usePlanner`, `useYearWindow` fetch/slide/URL, `DayEditor`, `HeatmapContext`) is unchanged.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `@base-ui/react` (Popover/Tooltip/Drawer wrappers in `src/components/ui`), motion/react, vitest (`renderToString` smoke tests).

**Spec:** `docs/superpowers/specs/2026-11-18-planning-year-overview-design.md` (approved by the owner 2026-11-18). Mockup reference: `.superpowers/brainstorm/*/content/planning-dense.html` (option B).

**Commits:** do not commit or push unless the owner asks (project rule). Each task ends with a verification step instead.

## Global Constraints

- Swedish UI copy only; "today" is Europe/Stockholm (`todayKey` prop from `useTodayKey`), never `new Date()` for today.
- Tokens only (`bg-ink`, `var(--cell-*)`), no `bg-white`/`#fff`/red; warnings via `--warn`. Both themes must work.
- Day cells 20 px, 3 px gap; month columns 22 px apart, rows 18 px apart; past cells opacity 0.7 in the planning grid only (the landing page keeps its 0.5).
- Columns: 2 below `sm`, 3 `sm`–`md`, 4 `md`–~1400 px, 6 from ~1400 px; rail beside the grid from `lg`, below it under `lg`.
- Client components must not import `db.ts`-touching modules (`day-calendar`, `holidays`, `pool-balance`, `year-view`).
- Lint stays clean; fix React-compiler-era rule hits rather than disabling them. Honour `prefers-reduced-motion`.
- Do not write to the live database. Verification gate for every task: `npx tsc --noEmit && npm test`; final: also `npm run lint && npm run build`.

## Review Focus

- A break that crosses the window edge (e.g. 28 Dec–3 Jan in Kalenderår 2026): segment clipped at the edge, name/dates intact (Task 1 test).
- No planned days at all: timeline shows only the empty axis, no `NaN` widths, no labels (Task 1 + Task 4 tests).
- Semesterår window starting mid-year (accrual month April): month order, tick positions and the "Idag" marker follow the window, not the calendar year (Task 1 test).
- Viewing a year that does not contain today: no "Idag" marker/dim, and the grid's tab stop falls back to the first plannable day (Tasks 1 and 3 tests).
- Two breaks close together (e.g. Sportlov then a single day a week later): one label is hidden, none overlap or run off the edge (Task 1 test).
- A planned weekend/non-working day stays a focusable, clickable button and is part of arrow navigation (Task 3 test).
- Year loading: skeleton cells at the same size, no interactive buttons, no layout shift (Task 3 test).

## File Structure

- Create `src/lib/year-grid.ts` (+ `year-grid.test.ts`): ribbon geometry, label placement, tab stop, arrow navigation. Pure, no React.
- Create `src/app/planning/_components/year-grid.tsx`: the 12 months, `DayButton`, tooltip, roving tabindex, editor popover anchor. Replaces `year-overview.tsx` and the day-button/popover parts of `month-focus.tsx`.
- Create `src/app/planning/_components/year-timeline.tsx`: the ribbon.
- Create `src/app/planning/_components/year-toolbar.tsx`: "Hela året" label + `ViewToggle` + `YearNav` (moved out of `year-overview.tsx`).
- Modify `summary-panel.tsx` (progress bar → timeline), `dashboard-client.tsx`, `use-year-window.ts`, `upcoming-list.tsx` (rail fit only), `day-labels.ts`, `globals.css`, `planning-view.ts`, `keyboard.ts`, `components.smoke.test.tsx`, plus the doc files in Task 6.
- Delete `year-overview.tsx`, `month-focus.tsx`, `mobile-month-nav.tsx`, `use-month-keys.ts`.

### Task 1: Pure year-grid logic

**Files:**
- Create: `src/lib/year-grid.ts`
- Test: `src/lib/year-grid.test.ts`

**Interfaces:**
- Consumes: `Period`, `windowBounds` from `@/lib/planning-view`; `MonthRange` from `@/lib/day-map`; `buildMonths` from `@/lib/planning-utils`.
- Produces (all exported from `@/lib/year-grid`):
  - `type RibbonSegment = { id: string; name: string; pool: PoolType; start: string; end: string; days: number; leftPct: number; widthPct: number }` — `start`/`end`/`days` are the period's full values (tooltip), `leftPct`/`widthPct` are clipped to the window.
  - `ribbonSegments(periods: Period[], months: MonthRange[]): RibbonSegment[]` — positions are proportional to calendar days between `windowBounds(months)` start and end inclusive; periods wholly outside the window are dropped.
  - `ribbonMonthMarks(months: MonthRange[]): Array<{ key: string; month: number; leftPct: number; centerPct: number }>`
  - `todayPct(months: MonthRange[], todayKey: string): number | null` — null when today is outside the window; otherwise the centre of today's day.
  - `type LabelPlacement = { id: string; anchor: "center" | "end" }`
  - `labelPlacements(segments: RibbonSegment[], widthPx: number, charPx = 6.5): LabelPlacement[]` — estimated label width is `name.length * charPx`; a label is omitted if it would overlap the previous kept label (with 8 px gap) or cross the left edge; a label that would cross the right edge gets `anchor: "end"` (right-aligned to the segment's end), otherwise `"center"`.
  - `type ArrowKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"`
  - `nextGridDate(plannable: string[], from: string, key: ArrowKey): string` — `plannable` is every interactive date key in the window, sorted ascending. Left/Right: previous/next plannable date (stays put at the ends). Up/Down: step ±7 calendar days repeatedly until a plannable date is found; stay put if none.
  - `initialTabStop(plannable: string[], todayKey: string): string | null` — `todayKey` if plannable, else the first plannable date at or after today in the window, else the first plannable date, else null.

- [ ] **Step 1: Write the failing tests** in `src/lib/year-grid.test.ts` with these cases (use the real `buildMonths(2026, "calendar", 1)` / `buildMonths(2026, "accrual", 4)` and hand-built `Period` objects):
  - `ribbonSegments` for a 2026 calendar window: a period 2026-07-06..2026-07-24 has `leftPct ≈ 100 * 186/365` and `widthPct ≈ 100 * 19/365` (toBeCloseTo); a period 2026-12-28..2027-01-03 is clipped (`leftPct + widthPct` ≈ 100) and keeps `end === "2027-01-03"`; a 2025-only period is dropped; `[]` periods → `[]`.
  - `ribbonMonthMarks` for the April-accrual window: first mark `month === 3`, last `month === 2`, all `leftPct` strictly increasing from 0, `centerPct` between neighbours' `leftPct`.
  - `todayPct`: `null` for `"2027-06-01"` in the 2026 calendar window; for `"2026-01-01"` equals `100 * 0.5/365` (toBeCloseTo); in the April window, `"2026-04-01"` is near 0 and `"2026-03-31"` is null.
  - `labelPlacements`: two periods 6 days apart named "Sportlov" and "Ledig" at width 1000 → only the first kept; a long name at `leftPct` 97 → `anchor: "end"`; a segment at `leftPct` 0 with a long name at width 300 is omitted when it would cross the left edge; empty input → `[]`.
  - `nextGridDate`: Right from the last plannable date returns itself; Down from 2026-07-06 (Mon) with 2026-07-13 plannable returns 2026-07-13; Down when +7 is not plannable but +14 is returns +14; Up with none returns `from`; Left/Right skip weekends because they are absent from `plannable`; a planned weekend date present in `plannable` is reachable.
  - `initialTabStop`: today plannable → today; today a weekend (absent) → next plannable after it; viewing a past year (`todayKey` after the window) → first plannable; `[]` → null.
- [ ] **Step 2: Run** `npx vitest run src/lib/year-grid.test.ts` — expect FAIL (module not found).
- [ ] **Step 3: Implement `src/lib/year-grid.ts`** to the signatures above. Use a day-index helper (UTC date arithmetic on `YYYY-MM-DD` keys, not local-time `Date` diffs, to stay DST-safe).
- [ ] **Step 4: Run** `npx vitest run src/lib/year-grid.test.ts` — expect PASS; then `npx tsc --noEmit`.

### Task 2: Day-cell styles for the year grid

**Files:**
- Modify: `src/app/globals.css` (day-cell section), `src/lib/day-labels.ts`, `src/lib/day-labels.test.ts`
- Modify (callers): `src/app/_components/landing/app-mockup.tsx` only if its `cellClassName` call needs the narrowed type.

**Interfaces:**
- Consumes: existing `cellClassName`, `cellStyle`, `cellVisual`, `dayTooltipLines` (unchanged behaviour).
- Produces: `cellClassName(base: "mini-cell", visual, flags)` — the `"mf-cell"` base is removed; CSS class `.year-grid` that makes `.mini-cell` fixed-size and interactive (see Step 2).

- [ ] **Step 1: Update `day-labels.test.ts`** so its `mf-cell` expectations use `mini-cell`; run `npx vitest run src/lib/day-labels.test.ts` and confirm it fails only where the type/base changed.
- [ ] **Step 2: In `globals.css`** add a `.year-grid` scope (a CSS variable `--cell-size: 20px`, `--cell-gap: 3px`) under which `.mini-cell` is `width/height: var(--cell-size)`, `aspect-ratio: auto`, radius `calc(var(--cell-size) * 0.17)`, holiday hatch at 3px, `.mini-cell--past { opacity: 0.7 }`, today ring 2px/3.5px as in the mockup, and for `button.mini-cell`: `cursor: pointer`, hover `transform: scale(1.18)` with a 1.5px ink outline, `:focus-visible` ring using `--ring` (3 px `--bg` gap), `.mini-cell--selected` accent ring. Weekend cells stay non-interactive (`pointer-events: none`) unless they are buttons. Keep the landing page's existing `.mini-cell` rules untouched outside `.year-grid`. Do not delete `.mf-cell*` yet (Task 5 does, after its last user is gone).
- [ ] **Step 3: Narrow `cellClassName`'s `base` type** and fix any callers; run `npx tsc --noEmit && npm test` — expect green (the month-focus code still passes `"mf-cell"` until Task 5, so keep the `"mf-cell"` member in the type until then and remove it in Task 5).

### Task 3: `YearGrid` component and toolbar

**Files:**
- Create: `src/app/planning/_components/year-grid.tsx`, `src/app/planning/_components/year-toolbar.tsx`
- Test: extend `src/app/planning/_components/components.smoke.test.tsx` (new cases; old `YearOverview`/`MonthFocus` cases stay until Task 5)

**Interfaces:**
- Consumes: `nextGridDate`, `initialTabStop` (Task 1); `cellClassName`/`cellStyle`/`cellVisual`/`dayTooltipLines` (existing); `Tooltip*` and `Popover*` from `@/components/ui`; `useLastDefined` from `../_hooks/use-last-defined`; `ViewToggle`, `YearNav` (existing).
- Produces:
  - `YearGrid(props: { months: MonthRange[]; dayMap: DayMap; plannedByMonth: Record<string, number>; todayKey: string; selectedDate: string | null; loading?: boolean; onSelectDate: (date: string) => void; onClose: () => void; editor?: ReactNode; year: number; slideDir: 1 | -1; onSlideComplete: () => void })` — root element carries the `year-grid` class.
  - `YearToolbar(props: { rangeLabel: string; onPrevYear: () => void; onNextYear: () => void; view: ViewMode; showViewToggle: boolean; onViewChange: (v: ViewMode) => void; loading?: boolean })` — renders the "Hela året" label, toggle (only when `showViewToggle`) and year arrows.

- [ ] **Step 1: Write failing smoke tests** (`renderToString` + `TooltipProvider`, existing `dayMap()` fixture, `months = buildMonths(2026, "calendar", 1)`): 12 month blocks with the Swedish month names; each plannable day is a `<button>` whose `aria-label` starts with the `dayTooltipLines` text (e.g. contains "tis 17 november" and "Höstlov"); exactly one button has `tabindex="0"` (today, `2026-11-18` in the fixture) and the rest `tabindex="-1"`; with `todayKey` in another year the first plannable button gets `tabindex="0"`; weekend cells without a plan are not buttons while a planned weekend day (add one to the fixture) is; `selectedDate` sets `aria-expanded="true"` on that button only; each month shows its `formatDays(...) d` count when > 0; `loading` renders no `<button>` inside the grid; `YearToolbar` hides the toggle when `showViewToggle` is false.
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/components.smoke.test.tsx` — expect the new cases FAIL.
- [ ] **Step 3: Implement `year-grid.tsx`.** Month block = serif month name + planned count, weekday initials row (`WEEKDAY_HEADINGS` first letters), 7-column grid of cells at `--cell-size`. Port from `month-focus.tsx`: the persistent-button `DayButton` (tooltip disabled while selected, `aria-haspopup="dialog"`, `aria-expanded`), the focus-return-on-close logic (`closeReason`/`previousSelected`), and the anchored `Popover` (`anchor` = the selected button, `side="bottom"`). Add roving tabindex (state = the date holding the tab stop, initialised/reset with `initialTabStop` when the window's dates change) and a single `onKeyDown` on the grid root that maps the four arrow keys through `nextGridDate`, focuses the target button, prevents default, and ignores events from inside the editor popover. Keep the year slide `AnimatePresence`/`motion.div` from `year-overview.tsx`; cells are real buttons so the grid's own `key={year}` swap behaves as before. Column classes: `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 min-[1400px]:grid-cols-6`, `gap-x-[22px] gap-y-[18px]`, `justify-start`. `YearToolbar` is the toolbar half of `year-overview.tsx` unchanged in behaviour.
- [ ] **Step 4: Run** the smoke tests — expect PASS; then `npx tsc --noEmit && npm run lint`.

### Task 4: Timeline in the summary band

**Files:**
- Create: `src/app/planning/_components/year-timeline.tsx`
- Modify: `src/app/planning/_components/summary-panel.tsx`
- Test: `components.smoke.test.tsx`

**Interfaces:**
- Consumes: `ribbonSegments`, `ribbonMonthMarks`, `todayPct`, `labelPlacements` (Task 1); `Tooltip*`; `MONTH_ABBR` from `@/lib/calendar-names`; `formatShortDate`, `formatDays`, `dayWord`.
- Produces:
  - `YearTimeline(props: { periods: Period[]; months: MonthRange[]; todayKey: string })` — decorative (`aria-hidden="true"`; the break list is the accessible equivalent). Axis in `--cell-empty`, segments in `var(--cell-<pool>)`, month ticks + abbreviations, "Idag" marker with the elapsed part of the axis dimmed only when `todayPct` is non-null. Label width for `labelPlacements` comes from a `ResizeObserver`-free approach: measure with a `ref` in an effect-free callback ref + `useSyncExternalStore`-style subscription, or fall back to rendering labels at CSS breakpoints (builder's choice; must hide all labels below `sm`). Hover on a segment shows a tooltip: line 1 `formatShortDate(start) – formatShortDate(end)` (single date when equal), line 2 `${formatDays(days)} ${dayWord(days)} · ${POOL_LABELS[pool]}`.
  - `SummaryPanel` props gain `periods: Period[]`, `months: MonthRange[]`, `todayKey: string`; the progress bar, its `aria-valuetext`, and the "x planerade / y kvar" caption are removed; the timeline is rendered in their place. Lede, pool chips, balance note, expiry and holiday warning unchanged.

- [ ] **Step 1: Update/write failing tests:** replace the two `SummaryPanel` assertions on `aria-valuetext` with assertions that the markup contains the timeline's "Idag" marker for `todayKey` in the window and the period name when a period is passed; add `YearTimeline` cases: no periods → no `NaN`, no segment elements, month abbreviations present; a window not containing `todayKey` → no "Idag"; a period spanning the window end renders one segment.
- [ ] **Step 2: Run** the smoke tests — expect FAIL.
- [ ] **Step 3: Implement** `year-timeline.tsx` and the `SummaryPanel` change per the interfaces above. Colours via tokens; the axis is 10 px high with 5 px radius, month abbreviations 10 px `text-ink-mute`.
- [ ] **Step 4: Run** `npx tsc --noEmit && npm test` — expect PASS.

### Task 5: Wire the page, remove the month section

**Files:**
- Modify: `src/app/planning/_components/dashboard-client.tsx`, `src/app/planning/_hooks/use-year-window.ts`, `src/app/planning/_components/upcoming-list.tsx`, `src/lib/planning-view.ts` (+ `planning-view.test.ts`), `src/lib/keyboard.ts` (+ `keyboard.test.ts`), `src/lib/day-labels.ts`, `src/app/globals.css`, `components.smoke.test.tsx`
- Delete: `year-overview.tsx`, `month-focus.tsx`, `mobile-month-nav.tsx`, `_hooks/use-month-keys.ts`

**Interfaces:**
- Consumes: `YearGrid`, `YearToolbar` (Task 3); `SummaryPanel` new props (Task 4).
- Produces: `useYearWindow` loses `focusIndex`, `monthDir`, `focusMonth`, `stepMonth` and the `isCompact` option (the year slide now runs at every width, so `animDone` starts `false`); everything else keeps its signature.

- [ ] **Step 1: Re-point the page.** In `dashboard-client.tsx`: summary band full width (`SummaryPanel` with `periods = windowPeriods`-or-all as before, `months = win.months`, `todayKey`); below it a two-column section on `lg+` (`grid-cols-[max-content_minmax(240px,1fr)] gap-8`): left = `YearToolbar` + `YearGrid` + `LegendBar`, right = `UpcomingList` with a `border-l border-hairline pl-6` rail (under `lg` the list simply follows the grid, no left border). Delete the `MonthFocus`, `MobileMonthNav`, `YearOverview` usages, `useMonthKeys`, `monthTotals` stays (feeds `plannedByMonth`), the `focused` variable, and the `!isCompact` mount guard. `isCompact` remains only to choose popover (`editor` prop to `YearGrid`) vs `Drawer`. Keep `onFocusChange: closeEditor` semantics (the editor closes when the window changes). Confirm Escape still closes the popover/drawer without the deleted hook; if the base-ui popover/drawer do not handle it, add `onKeyDown` Escape handling inside `YearGrid`.
- [ ] **Step 2: Delete the dead code** listed above, then remove `defaultFocusIndex`, `stepMonth`, `pillRange` from `planning-view.ts` and their tests, `monthStepFromKey`/`KeyEventLike` and `keyboard.test.ts` (delete the file if nothing else uses them), the `"mf-cell"` member of `cellClassName`'s base type, and the `.mf-cell*` rules (check `src` for dynamic uses of `mf-cell` and for `tokens.test.ts`/`contrast-usage.test.ts` expectations before removing tokens; remove no token that is still used). Remove the `YearOverview`/`MonthFocus`/`MobileMonthNav` cases from the smoke tests.
- [ ] **Step 3: Rail fit.** Adjust `UpcomingList` styling only as needed for a ~240–300 px rail (no logic change; the `compactLimit` "Visa alla" behaviour stays).
- [ ] **Step 4: Run** `npx tsc --noEmit && npm test && npm run lint && npm run build` — expect all green; also `rg "mf-cell|MonthFocus|MobileMonthNav|useMonthKeys|monthStepFromKey|defaultFocusIndex" src` returns nothing.

### Task 6: Browser verification and docs

**Files:**
- Modify: `DESIGN.md` (Overview, Layout, Components: year-only layout, 20 px cells, timeline, rail, no month focus/legend position), `PRODUCT.md` (Operating Context: main view description), `CLAUDE.md` (Code map: remove `month-focus`/`mobile-month-nav`/`use-month-keys`, add `year-grid`, `year-timeline`, `year-toolbar`, `src/lib/year-grid.ts`), `tasks/lessons.md` if the owner corrected anything during implementation.

- [ ] **Step 1: Update the three docs** to match the shipped behaviour (they must not describe a focused month or mobile month pills any more); keep the "CSS wins" statement in `DESIGN.md`.
- [ ] **Step 2: Visual check.** `/planning` needs a signed-in session, which the DevTools browser does not have, and Playwright is not installed: ask the owner to sign in in a DevTools-controlled page (or to check manually) rather than writing to the database. With a session, per project rules open a **new** page (`new_page`), never reuse existing tabs, and `close_page` when done. Check at 1536, 1280 and 390 px wide, light and dark: 6/4/2 columns as specified; no digits in cells; tooltip text on hover and keyboard focus; click opens the popover (desktop) or drawer (mobile) with the correct date title; arrow keys move focus and Tab leaves the grid in one stop; year arrows and Semesterår/Kalenderår toggle slide and reload without layout jump; timeline segments/labels/"Idag" correct; no horizontal page scroll. Report anything not verified.
- [ ] **Step 3: Final gate:** `npx tsc --noEmit && npm test && npm run lint && npm run build` — all pass; add a short Review section under this plan listing what was and was not verified in a browser.


---

## Plan and settings modals redesign (2026-11-18)

Spec `docs/superpowers/specs/2026-11-18-plan-and-settings-modals-design.md`, plan `docs/superpowers/plans/2026-11-18-plan-and-settings-modals.md`. Built after the day popover redesign (option A) on branch `modals-redesign`, uncommitted.

- [x] Shared: serif dialog title, `bare` dialog, `Alert`, `FormCard`
- [x] Pure helpers with tests: `plan-summary`, `settings-state`, `range-label`
- [x] Plan modal (result strip, alert, tiles, dynamic button); `DateRangePicker` field size, hint, planned-day dots
- [x] Settings modal: sidebar tabs, footer with dirty note, error dots, half-day rule cards, weekday chips, neutral pool forms
- [x] tsc, lint, vitest (265) and build green

Review: visuals are not verified in a browser (no signed-in session). To check by eye: plan modal and settings modal at 360px and desktop, dark theme (Alert, half-day example cells, FormCard), the date-range popover dots.

## Pool visuals (2026-11-18)

Spec: `docs/superpowers/specs/2026-11-18-pool-visuals-design.md`. Plan: `docs/superpowers/plans/2026-11-18-pool-visuals.md`.
- [x] Task 1 tint tokens + PoolSwatch
- [x] Task 2 upcomingExpiries
- [x] Task 3 datePct + flagPlacements
- [x] Task 4 clean summary panel + expiry flags
- [x] Task 5 tinted "Dra från" tiles
- [x] Task 6 swatch in popover + settings
- [x] Task 7 docs + verification

Review: see final message of the session; verified with `npx tsc --noEmit && npm test && npm run lint && npm run build`. Browser check pending the owner.

---

## Ledig redesign (2026-12-25)

Spec: `docs/superpowers/specs/2026-12-25-ledig-redesign-design.md`. Plan with all steps: `docs/superpowers/plans/2026-12-25-ledig-redesign.md`. Approved and built the same day.
- [x] Task 0 baseline
- [x] Part 1 rules and data (tasks 1–6)
- [x] Part 2 foundation (tasks 7–8)
- [x] Part 3 year screen (tasks 9–10)
- [x] Part 4 planning and editing (tasks 11–12)
- [x] Part 5 settings and setup (tasks 13–14)
- [x] Part 6 login, sign-up, landing, name and icon (task 15)
- [x] Part 7 clean-up and documents (task 16)
- [ ] Full check on a copy of the database (task 17), then release: the owner runs `db/migrations/2026-12-25-ledig.sql` just before the new version goes out
- [ ] Later: drop `planned_days.is_half_day`. Google-only login (done 2026-12-26, see below).

Review: every screen was checked in a browser against a local in-memory Postgres with made-up data. Not yet verified: Neon Auth, the Neon connection and the owner's real numbers.

# Subtle animations (2026-12-26)

Chosen from mockups: days one after another, toast rising, year and setup steps sliding, small controls, the landing page's year filling in, plus the palm swaying every 15 s. The rules are in `DESIGN.md` under Motion.

- [x] Year screen, toast, setup, controls, landing page
- [x] Checked in the browser with in-memory actions: plan, undo, year change, setup on a phone, reduced motion

---

# Public release (2026-12-26)

Same as Stark: Sentry, privacy policy and terms, nightly backup, account deletion, data export, problem reports. Plus Google-only login.

- [x] Google login instead of email and password
- [x] Export, sign out other devices, delete account, report a problem
- [x] Privacy policy, terms, error pages, link preview
- [x] Sentry, functions moved to Frankfurt, limit on batches
- [x] Backup, restore and account migration, tested on a copy of the database
- [x] The login runs in the app (Better Auth) instead of at Neon, so that Google shows the site's own address
- [ ] Owner: Google client, its id and secret on Vercel
- [x] `SENTRY_AUTH_TOKEN`, `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` on Vercel; install the GitHub app on this repo
- [ ] Just before the merge: `db/migrations/2026-12-26-login.sql` on production, and the owner's Google address in `better_auth."user"`
- [ ] After the first login: turn off Neon Auth and delete `neon_auth`, which still holds the old account. Remove `NEON_AUTH_*` from Vercel
- [x] Nightly backup: read-only `backup` login on production, `BACKUP_DATABASE_URL` and `BACKUP_ENABLED` set on GitHub. It starts when the workflow is on `main`
- [ ] After merge: run the backup once by hand on GitHub and restore it
- [ ] After merge: a new thread to explore suggesting vacations, the dates that give the most days off per vacation day

---

# Suggestions in "Planera semester" (2026-12-26)

**Spec:** `docs/superpowers/specs/2026-12-26-vacation-suggestions-design.md` (behaviour, wins) and the prototype beside it (looks). No database or server action changes.

- [x] 1. `src/lib/suggestions.ts` + test: `suggestVacations({ data, todayKey, startKey, endKey }): SuggestionGroup[]`, only lengths with suggestions, empty when holidays are missing. Tests first: the 2027 table, 2030 and 2035, ordinary weeks, planned/used up/past/marked days, eves not free, Monday–Thursday, New Year, a vacation year from April, same numbers as `previewPlan`.
- [x] 2. `suggestion-list.tsx` + test: length choice and cards with small calendars; the tile icon.
- [x] 3. `PlanDialog`: "Visa förslag", "Visa kalendern", "Andra förslag", name and kinds, focus. `DashboardClient` passes the first and last date on screen.
- [x] 4. `DESIGN.md`, `PRODUCT.md`, code map in `CLAUDE.md`.
- [x] 5. `tsc`, tests, lint, build, and a check in the browser: light/dark, desktop/phone, keyboard.

---

# Livelier setup (2026-12-26)

Chosen from mockups, in two rounds: days as tiles and half-day rules shown as weeks. A suggested first vacation after setup was built, and then dropped by the owner.

- [x] `DayTiles` in steps 1 and 3, as wide as the fields
- [x] Example weeks in `HalfDayFields`, below the text on a phone (also in settings)
- [x] The start of the vacation year below its text on a phone (also in settings)
- [x] Checked in the browser, desktop and phone

---

# Page load animations and error pages (2026-12-26)

Chosen from mockups: text rises first, then the colour arrives, on every page. Error pages: "Written in days".

- [x] Year, landing, login, goodbye, setup, empty setup, privacy and terms
- [x] Error pages with "404" and "OJ!" written in planned days
- [x] Checked in a browser: each day appears once and never again after a change, 390px, reduced motion, setup steps
- [x] tsc, tests, lint, build; DESIGN.md and CLAUDE.md

---

# Remove a day in the middle of a vacation (2026-12-26)

Chosen from three mockups: pressing a day in the edit dialog goes round ordinary, saved, extra and **removed**. The others were marking days and then choosing what happens (more presses to change kind), and a button for the day pressed in the year (one day at a time, not from the list). Moving a vacation is left out: it needs its own rules for red days, neighbours and expiring days, and deleting and planning again works.

- The server action already saves a gap, and undo gives the days their old batches back. No change there.
- A removed day stays in the dialog, crossed out, until saving. Pressing it again brings it back. The last day can only be removed with "Ta bort allt".
- A gap makes two vacations with the same name: said in the dialog before saving, two rows in the list, and "Sommar är delad i två." in the toast.

- [x] 1. Tests first: `cycleKind` with removal, `partsOf`, saving a gap and undoing it, the sentences
- [x] 2. `vacation-edit.ts`, `year-copy.ts`
- [x] 3. `EditDialog` and the toast
- [x] 4. `DESIGN.md`, `PRODUCT.md`, `CLAUDE.md`
- [x] 5. `tsc`, tests, lint, build, and a check in the browser with a local database: desktop, phone, keyboard, light/dark

---

# When the vacation year changes (2026-12-26)

**Goal:** Every vacation year has its own number of days, and leftover normal days are saved to the next year automatically.

**Spec:** `docs/superpowers/specs/2026-12-26-vacation-year-change-design.md` (behaviour, wins) and the mockups beside it (looks). Read both first.

**Architecture:** One ledger in `pool-rules.ts` answers "what is left in this batch on this date" for the preview, the suggestions and the server. The normal pool carries its days per year. An automatically saved batch is worked out when data is read and only gets a row when a day from it is planned.

**Two releases, two pull requests.** Release 1 (tasks 1–5) goes out before 31 December. Release 2 (tasks 6–11) follows on a new branch.

### Rules for every task

- Test first: write the test, see it fail, implement, see it pass. Then `npx tsc --noEmit && npm test && npm run lint`, and commit.
- Copy is Swedish and taken word for word from the spec. Tokens only, no raw colours.
- Never run a migration on Neon, never use the live database. The owner runs migrations just before each merge.
- Leave the edit dialog, the calendar grid's layout and `use-year.ts` alone.
- Client components only import types from server modules (list in `CLAUDE.md`).

### Look out for

Each has a test in the task named.

- The dialog is open over New Year: years are sent as numbers, never as "current" and "next" (task 4).
- The start of the vacation year is moved while the numbers per year are being edited: every number stays with its own year, also after saving and moving back (task 4). In setup they stay with this year and the next.
- A vacation over New Year uses both 2026 and what is saved from it: the same day is never paid with twice (task 7).
- A raise saved in January doesn't change what was saved from the year before (task 9).
- Two tabs plan the first saved day at the same time: one batch, not two (task 8).

---

## Release 1

### Task 1. Saved and extra days on earlier dates, and the order

**Files:** `src/lib/pool-rules.ts`, `example-plan.ts`, `plan-dialog.tsx`, their tests.

**Produces:** `PLAN_ORDER = ["normal", "stored", "extra"]`. `assignDays` keeps its signature: when a day allows both normal and stored, a stored batch with `expiryDate <= window.end` is tried before normal.

- [x] Branch brought up to date with `main`
- [x] Tests, `pool-rules.test.ts`:
  - a stored batch added 2026-12-26 pays for 2026-11-02, and `balanceOn` counts it there
  - `balanceFor` for 2026 and `balanceOn` on 2026-11-02 agree about it
  - with `PLAN_ORDER`: 25 normal and 5 stored without expiry → normal. Stored expiring 2026-12-31 → stored. Stored expiring 2027-01-31 → normal in December 2026, stored in January 2027
  - only `["stored"]` allowed → stored, as before
  - a vacation year from 1 April: stored expiring 2027-03-31 goes first on 2027-02-01
- [x] Update the old tests that expect "not yet accrued" for batches added by hand
- [x] `validOn` and `balanceFor` stop looking at `accrualDate`. Implement the order inside `assignDays`
- [x] `example-plan.test.ts`: normal, then stored, then extra
- [x] Planning dialog: "Vanliga dagar används först. Tryck på en typ för att hoppa över den.", or "Sparade dagar som går ut används först. Tryck på en typ för att hoppa över den." when a stored batch with days left expires in the vacation year of the first picked day (or of `start`)
- [x] Commit

### Task 2. Expiring batches after the year on screen

**Files:** `src/lib/year-window.ts`, `dashboard-client.tsx`, `year-window.test.ts`.

**Produces:** `expiryHorizon(endKey: string): string`, the last day of the third month after `endKey`.

- [x] Tests: `2026-12-31` → `2027-03-31`; `2027-03-31` → `2027-06-30`; `2026-11-30` → `2027-02-28`
- [x] The filter on `expiries` uses it instead of `endKey`
- [x] Commit

### Task 3. The banner at the end of a year and after it

**Files:** create `src/lib/year-end.ts` and its test. Modify `year-copy.ts`, `year-banner.tsx`, `calendar-bar.tsx`, `legend.tsx`, `dashboard-client.tsx`, `year-screen.test.tsx`.

**Produces:**

```ts
export type YearPhase = "open" | "ending" | "past"
/** "ending": today is one of the last 61 days of the vacation year. */
export function yearPhase(window: AccrualWindow, todayKey: string): YearPhase
// year-copy.ts
export function endingSentence(atRisk: number, left: number, endKey: string): string
export function pastSentence(left: number, year: string): string
```

`YearBanner` takes `title: string` and `detail: string | null` instead of `left` and `next`. `Legend` takes `counts: boolean`.

- [x] Tests, `yearPhase`, window 2026: 31 Oct → open, 1 Nov → ending, 31 Dec → ending, 1 Jan 2027 → past. A future year → open
- [x] Tests, copy:
  - `endingSentence(7, 12, "2026-12-31")` → "7 av dem gäller till 31 december."
  - `(7, 7, …)` → "De gäller till 31 december." and `(1, 1, …)` → "Den gäller till 31 december."
  - `pastSentence(2, "2026")` → "2 vanliga dagar blev över 2026.", `(1, …)` → "1 vanlig dag blev över 2026."
  - `(0, …)` → "Du använde alla dina vanliga dagar 2026.", `(-2, …)` → "Du planerade 2 dagar för mycket 2026."
- [x] Dashboard: "past" uses the normal balance only and `yearTitle` of the counted year. "ending" with normal days left replaces the next vacation. In this release all normal days left are at risk. The legend has no numbers in "past"
- [x] Test, rendered: the banner in all three phases, and a past calendar view with a vacation year from April
- [x] Commit

### Task 4. Days per year: rules and database

**Files:** create `src/lib/annual-days.ts` and its test, `db/migrations/2026-12-26-annual-days.sql`. Modify `pool-rules.ts`, `settings-check.ts`, `settings-draft.ts`, `validation.ts`, `vacation-state.ts`, `export-data.ts`, `actions/settings.ts`, `actions/onboarding.ts`, `db/schema.sql`, `db/reset_db.sql`, `README.md`, `migration.test.ts`.

**Produces:**

```ts
export type AnnualDays = { fromYear: number; days: number }
export const yearOf = (date: string, accrual: Accrual): number        // the year the vacation year starts in
export function daysInYear(base: number, rows: readonly AnnualDays[], year: number): number
/** The rows settings show: this year and the next, and the previous one when asked for. */
export function annualRows(base: number, rows: readonly AnnualDays[], year: number, previous: boolean): AnnualDays[]
/** Earlier rows are kept, later ones replaced, and rows that change nothing are dropped. */
export function mergeAnnual(base: number, saved: readonly AnnualDays[], edited: readonly AnnualDays[]): AnnualDays[]
```

- `PoolInfo` gets `annual?: AnnualDays[]`, set on the normal pool by `readPools`. Its `total` is the base, `user_settings.annual_days`. `assignDays`, `balanceFor` and `balanceOn` use `daysInYear` for it.
- `SettingsInput.annualDays` becomes `annual: AnnualDays[]`. `CurrentSettings` becomes `{ pools, planned }`.
- `changeStart(draft, change, todayKey, current)` keeps saved numbers with their own year. In setup it moves them by position.
- `lowestDays(row, isLast, start, current): number` replaces `lowestAllowedAnnualDays`.

- [x] Tests, `annual-days`:
  - base 25, `[{2027, 30}]`: 2025 → 25, 2026 → 25, 2027 → 30, 2040 → 30
  - a short first year: base 12, `[{2027, 25}]`
  - `mergeAnnual(25, [], [{2026,25},{2027,30}])` → `[{2027,30}]`
  - `mergeAnnual(25, [{2027,30}], [{2027,30},{2028,30}])` → `[{2027,30}]`
  - `mergeAnnual(25, [], [{2026,30},{2027,30}])` → `[{2026,30}]`, so 2025 keeps 25
- [x] Tests, `pool-rules`: 8 days used in 2026 and a raise to 30 from 2027 → 17 left in 2026, 30 in 2027. A vacation over New Year uses each year's own number
- [x] Tests, `settings-check`: the lowest number per row, the last row covers all later years, a number that is already too low may stay
- [x] Tests, `validation`: 2–3 rows in a row by year, the first between the current year − 2 and the current year + 1 so that a dialog open over New Year can be saved, otherwise "Ogiltiga inställningar."
- [x] Test, `changeStart`: on 2027-02-10, from 1 January to 1 April, `[2027: 25, 2028: 30]` becomes `[2026: 25, 2027: 30]` in setup
- [x] Migration 1 from the spec, in one transaction, and the same table in `schema.sql`. Test: identical, one transaction, drops nothing. Add it to `reset_db.sql` and the order in `README.md`
- [x] Settings: replace the user's rows with `mergeAnnual`, and leave `annual_days` and the normal pool's `day_count` alone. Setup: the base is the first number
- [x] Export: the rows are in the JSON file
- [x] Commit

### Task 5. Days per year in settings and setup, and release 1

**Files:** `year-fields.tsx`, `settings-dialog.tsx`, `wizard.tsx`, `setup-copy.ts` and its test, `DESIGN.md`, `PRODUCT.md`, `CLAUDE.md`.

- [x] Settings show "2026" and "2027 och framåt" as in the mockup, with "Du har redan planerat 18 av dem." at the limit. The previous year is there during the first three months, if it has planned normal days
- [x] Setup: one number that sets both rows, and the link "Annat antal i år" that shows them separately
- [x] Test, `yearSentence`: "Du får 25 dagar om året.", and "Du får 12 dagar i år och sedan 25 om året."
- [x] Docs: the order, days per year, batches on earlier dates, the banner's phases
- [x] `npm run build`
- [x] Browser check (below) and both runs of the migration on the local database
- [x] Pull request. **Owner:** run `2026-12-26-annual-days.sql` just before the merge

---

## Release 2

### Task 6. The ledger

**Files:** `src/lib/pool-rules.ts` and its test.

**Produces:**

```ts
// PoolInfo gets
savedFrom?: number | null   // the vacation year the days come from
followsYear?: boolean       // the number follows what is left in that year; `total` is then the highest it can be
// and
export type Ledger = { left(pool: PoolInfo, date: string): number; charge(poolId: string, date: string): void }
export function createLedger(pools: PoolInfo[], usage: readonly Usage[], accrual: Accrual): Ledger
```

For year Y: normal left = `daysInYear(Y)` − normal used in Y − for each batch saved from Y: days used (`followsYear`), otherwise its `total`. Left in a following batch = min(`total` − used, normal left in Y).

`assignDays`, `balanceFor`, `balanceOn`, `upcomingExpiries` and `kindsWithDaysLeft` go through it. The last two get `accrual` as their last parameter. Batches with `savedFrom` have a first day again (`accrualDate`), others don't.

- [x] Tests, 25 days, 18 used in 2026, a following batch with total 5:
  - left: 7 normal in 2026, 5 stored in 2027, 0 stored on a date in 2026
  - 3 planned from the batch in 2027 → 4 normal left in 2026, 2 in the batch
  - 6 more used in 2026 → 1 left in the batch
  - the same batch fixed at 5 → 2 normal left in 2026, whatever is planned
  - one `assignDays` call over New Year never uses more than 7 days in all
- [x] All existing tests still pass unchanged apart from the new parameter
- [x] Commit

### Task 7. How many days are saved

**Files:** create `src/lib/saved-days.ts` and its test. Modify `settings-row.ts`.

**Produces:**

```ts
export const AUTO_SAVE_SINCE = "2026-12-26" // set to the release date: years that ended before it are never saved from
export type SaveRules = { autoSave: boolean; autoSaveLimit: number | null } // also part of Settings
export type SavedYear = { year: number; days: number; blocked: null | "off" | "nothing-planned" | "saved-used" | "decided" | "too-old" | "ask" }
export const yearBatchId = (year: number) => `year:${year}`
export function savedYear(year: number, ctx: SaveContext): SavedYear
/** Following batches with their number worked out, and those without a row yet. */
export function withYearBatches(pools: PoolInfo[], ctx: Omit<SaveContext, "pools">): PoolInfo[]
export function lawLimit(daysPerYear: number): number // max(0, days - 20)
export type SaveContext = { pools: PoolInfo[]; planned: readonly PlannedEntry[]; settings: Settings; todayKey: string }
```

A blocked batch that already has planned days keeps exactly those as its `total`. The order of `blocked` is the order in the type.

- [x] Tests:
  - 25 days, 18 planned → 5. 23 planned → 2. 20 a year → 0. 30 a year, 18 planned → 10
  - own limit 7 → 7, limit 0 → 0
  - each reason in `blocked`. "ask": a stored batch added 2026-10-01 or 2027-03-31 blocks 2026, one added 2026-09-30 or 2027-04-01 doesn't
  - label "Från 2026", or "Från 2026/27" from April. Usable from the first day of the next vacation year. Expires 2031-12-31, or 2032-03-31
  - a start on 29 February
  - turned off with 3 days planned → 3
  - 2027 is never saved from before it has started
  - a vacation from 28 December to 8 January: no day is paid with twice
- [x] Commit

### Task 8. Database, reading and planning

**Files:** create `db/migrations/2026-12-26-saved-days.sql`. Modify `schema.sql`, `README.md`, `migration.test.ts`, `vacation-state.ts`, `year-data-loader.ts`, `actions/planned-days.ts`, `actions/account.ts`, `export-data.ts`.

**Produces:** `ensureYearBatches(tx, userId, pools, poolIds): Promise<Map<string, string>>` in `vacation-state.ts`: inserts a row for each `year:` id that is used and returns the real ids. The insert is `ON CONFLICT (user_id, saved_from) WHERE saved_from IS NOT NULL DO UPDATE SET saved_from = EXCLUDED.saved_from RETURNING id`.

- [x] Migration 2 from the spec, with the same tests as migration 1. `ADD COLUMN IF NOT EXISTS` with its `CHECK` must be safe to run twice
- [x] `readPools` reads the new columns. `lockVacationState` and `loadYearData` return `withYearBatches`
- [x] `planRangeAction` and `saveVacationAction` swap `year:` ids for real ones before `writeDays`
- [x] Export: the new fields, and batches without a row
- [x] Local database: plan the first saved day in two sessions at once → one batch. Plan and undo → the numbers are back
- [x] Commit

### Task 9. Settings and `saveLeftoverAction`

**Files:** create `src/actions/saved-days.ts`. Modify `saved-days.ts`, `settings-check.ts`, `settings-draft.ts`, `validation.ts`, `actions/settings.ts`, their tests.

**Produces:**

```ts
// lib/saved-days.ts
/** Batches of ended years that still follow, with the number they are to be fixed at. */
export function toSettle(ctx: SaveContext): Array<{ poolId: string; year: number; days: number }>
export type Leftover = { days: number; expiryDate: string | null; follows: boolean }
export function checkLeftover(year: number, wanted: Leftover | null, ctx: SaveContext): string | null
// actions/saved-days.ts
export async function saveLeftoverAction(input: { year: number; days: number; expiryDate: string | null } | { year: number; restore: Leftover | null }):
  Promise<{ ok: true; previous: Leftover | null } | { error: string }>
```

`BatchDraft` gets `savedFrom: number | null`. `SettingsInput` gets `autoSave` and `autoSaveLimit`. Batch ids may be a UUID or `year:NNNN`.

- [x] Tests, `toSettle`: on 2027-01-10, 2026 is settled at 5. On 2026-12-26 nothing is. A year blocked by "ask" isn't settled, so the question stays
- [x] Tests, settling before each of these leaves 2026 at 5: a raise from 25 to 30, another limit, turning it off, a new start date
- [x] Tests, `checkLeftover`: 0 and 7 of 7 are fine. 8 → "Du har bara 7 dagar kvar 2026." 2 when 3 are planned → "Du har redan planerat 3 av dem." Undo to nothing when days are planned gives the same error
- [x] Tests, settings: an untouched automatic batch still follows. A changed number or date fixes it. Removing it saves 0. Raising it can't take more than is left in its year. The lowest days per year includes fixed saved days
- [x] `saveSettingsAction`: settle with the old settings first, map `year:` ids to the new rows, then check and save, all in one transaction. The limit is stored as null when it equals `lawLimit` for the current year
- [x] Batches with 0 days that come from a year are left out of the settings list and the legend
- [x] Commit

### Task 10. What the user sees

**Files:** create `src/app/planning/_components/save-dialog.tsx` and `saved-line.tsx`. Modify `dashboard-client.tsx`, `year-banner.tsx`, `plan-dialog.tsx`, `batch-fields.tsx`, `year-copy.ts`, `pool-rules.ts`, their tests.

**Produces:** `SaveDialog({ open, year, data, todayKey, onClose, onSave, finalFocus })`, `SavedLine({ saved, phase, onChange, onAnswer })`, `usableFrom(pools, usage, date, kind, accrual): string | null` in `pool-rules.ts`.

- [x] Banner: at risk = normal days left minus what is saved automatically. When that is 0 the banner looks as usual. "Spara dagar" stands before "Planera semester", and below it on a phone. A past year with days left over has it too
- [x] The line under "Din ledighet" in both years, and the question with "Ja" and "Nej, spara 5", as in the spec
- [x] The dialog as in the mockup, with "Ångra" in the toast through `saveLeftoverAction`
- [x] Settings: the switch, "Högst per år" (hidden when off) and "sparas automatiskt" in the list
- [x] Planning dialog: the tile says "från 1 jan" when the days can only be used later
- [x] Tests: every sentence with 1 and several days, the banner with 7 left and 5 saved, the switch on and off, `usableFrom`
- [x] Commit

### Task 11. Release 2

- [x] Privacy page: "Dina inställningar" mentions whether days are saved automatically. New date
- [x] `DESIGN.md`, `PRODUCT.md`, `CLAUDE.md` (domain rules, code map, limits)
- [x] Set `AUTO_SAVE_SINCE` to the release date
- [x] `npx tsc --noEmit && npm test && npm run lint && npm run build`
- [x] Browser check, and both runs of the migration on the local database
- [x] Pull request. **Owner:** run `2026-12-26-saved-days.sql` just before the merge

---

### Browser check (both releases)

The Neon driver can't talk to an ordinary Postgres. In a throwaway copy of the repo in the scratchpad, `db.ts` and `db-tx.ts` use `pg` against a local Postgres made from `schema.sql`, with a made-up user and a signed session cookie. Nothing of this is committed.

- [x] Dates: 26 December 2026, 5 January 2027, a past year, a vacation year from 1 April
- [x] Desktop and 390 px, light and dark, keyboard only, no sideways scrolling
- [x] Look at the space, not only at whether it fits (`tasks/lessons.md`)

---

# The year on a phone (2026-12-26)

Chosen from mockups: A, one big month per row, starting with this month. Tablet and desktop stay as they are.

- [x] One month per row under 640px, with days of about 47×39px (`MONTHS_GRID`, `.months .day`)
- [x] Passed months behind "Visa januari–november", only when today is in the year. Hidden with CSS, so nothing flashes or scrolls when the page opens
- [x] Keyboard: arrow left from the first day shown opens the passed months, and the tab stop is never on a hidden day
- [x] The passed months stay open when another year is shown and with Back
- [x] "Din ledighet" beside the year goes to the list and moves focus there
- [x] The skeleton has the same shape
- [x] `DESIGN.md`, `PRODUCT.md`, `CLAUDE.md`
- [x] tsc, tests, lint, build, and a browser check at 360, 390 and desktop, light and dark, against a local database
---

# Ledig in English (2026-12-27)

Plan: `docs/superpowers/plans/2026-12-27-english-version.md`. The owner picked 1A with country flags, 2A, 3B and 4A, and one release.

- [x] All Swedish texts gathered in `src/lib/copy/sv.ts`, with lint and a test that find texts outside it
- [x] English texts, holidays and both legal pages
- [x] Language from cookie and browser, the choice in the account menu
- [x] After feedback: a flag dropdown in the footer and on the login pages instead of a link in the top bar, login on a phone without the card, and a landing banner that is as tall in both languages
- [x] Privacy page: the cookie section and date, in both languages
- [x] `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `README.md`
- [x] tsc, tests, lint, build, and a browser check at 320, 360, 390 and desktop against a local database
- [ ] Owner reads the English texts, above all the two legal pages
