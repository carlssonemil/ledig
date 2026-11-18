# Pool Visuals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the pool pills from the overview, add an expiry flag to the year timeline, and give plan modal, day popover and settings one shared pool swatch with per-pool tints.

**Architecture:** A new `PoolSwatch` component and per-pool soft tint tokens are the shared visual language. A pure `upcomingExpiries` function feeds both the timeline flag and the expiry line in the plan tiles. Flag positioning is two pure helpers in `year-grid.ts`, so the layout is unit-tested.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4 (arbitrary `var(--…)` values, full static class strings), vitest (`renderToString` smoke tests, pure-logic tests).

**Spec:** `docs/superpowers/specs/2026-11-18-pool-visuals-design.md`

## Global Constraints

- All UI copy is Swedish. "Today" is Europe/Stockholm (`todayKey` is passed in; never `new Date()` or `toISOString()`).
- Use tokens only; never `bg-white`/`text-white`; no red. New colour tokens must exist in both `:root` (light) and `.dark` blocks of `src/app/globals.css` (`tokens.test.ts` enforces dark completeness).
- Client components must not import `db.ts`-pulling modules (`day-calendar`, `holidays`, `pool-balance`, `year-view`). Type-only imports are fine.
- Tailwind needs complete static class strings: use lookup objects keyed by pool type, never interpolated class names.
- Keep `npm run lint` clean; no new `eslint-disable`.
- Verify each task with `npx tsc --noEmit && npm test`; the last task also runs `npm run build`.
- Calendar-cell swatch: 12 px square, `rounded-[4px]`, colour `var(--cell-<pool>)`.
- Soft tints (light/dark): normal `#F2DDD3`/`#3D2A22`, stored `#DCE7F2`/`#222E3B`, extra `#E3E8D8`/`#2B3123`. Text on tints is `--ink` / `--ink-mute`.

## Review Focus

1. A stored/extra pool with 0 days left but a future expiry: no flag, no tile expiry line.
2. Expiry date outside the viewed window (viewing another year/view): no flag, no crash.
3. Two expiries close together or on the same date: flags never overlap (the later one is dropped), same type and date are merged.
4. Expiry exactly today shows a flag; expiry yesterday does not.
5. Flag near the left or right edge of the timeline stays inside the bar; the timeline is `aria-hidden`, so the same info must exist as screen-reader text.
6. Dark theme: tints and text keep AA contrast.

## File Structure

- Create `src/components/pool-swatch.tsx`: `PoolSwatch` plus `POOL_SELECTED` and `POOL_PRESSED` class maps (tint + border per pool).
- Create `src/lib/pool-expiry.ts` (+ `.test.ts`): `upcomingExpiries`.
- Modify `src/lib/year-grid.ts` (+ test): `datePct`, `flagPlacements`.
- Modify `src/lib/year-data-loader.ts`: remove `expiringWithin30Days`.
- Modify `src/app/planning/page.tsx`, `dashboard-client.tsx`: pass `expiries` instead of `expiringWithin30Days`; pass `balanceLabel` and `expiries` to the plan modal.
- Modify `summary-panel.tsx`, `year-timeline.tsx`: remove pills, balance line and warn pill; draw flags.
- Modify `plan-pool-tiles.tsx`, `plan-vacation-modal.tsx`, `plan-summary.ts`: tinted tiles, expiry line, order tags.
- Modify `pool-picker.tsx`, `settings/pool-edit-row.tsx`: swatch (and tint in the picker).
- Modify `DESIGN.md`, `src/app/globals.css`, `src/lib/tokens.test.ts`.

---

### Task 1: Tint tokens and `PoolSwatch`

**Files:**
- Modify: `src/app/globals.css` (light block after `--cell-extra`, dark block after its `--cell-extra`)
- Modify: `src/lib/tokens.test.ts`
- Create: `src/components/pool-swatch.tsx`
- Test: `src/components/pool-swatch.test.tsx`

**Interfaces:**
- Produces: `PoolType` re-used from `@/app/planning/_components/heatmap-context`; `PoolSwatch({ pool, className }: { pool: PoolType; className?: string })` renders `<span aria-hidden data-pool-swatch={pool} className="size-3 shrink-0 rounded-[4px] bg-[var(--cell-<pool>)] …">`; `POOL_SELECTED: Record<PoolType, string>` (classes `bg-[var(--cell-<pool>-soft)] border-[var(--cell-<pool>)]`); `POOL_PRESSED: Record<PoolType, string>` (same two classes prefixed `data-[pressed]:`); `POOL_CHECK: Record<PoolType, string>` (`border-[var(--cell-<pool>)] bg-[var(--cell-<pool>)]`).

- [ ] **Step 1: Failing tests.** In `tokens.test.ts` add `["ink","cell-normal-soft"]`, `["ink","cell-stored-soft"]`, `["ink","cell-extra-soft"]` and the same three with `ink-mute` to `AA_TEXT`. In `pool-swatch.test.tsx` assert `renderToString(<PoolSwatch pool="stored" />)` contains `data-pool-swatch="stored"`, `aria-hidden="true"` and `var(--cell-stored)`, and that every key of `POOL_SELECTED`, `POOL_PRESSED` and `POOL_CHECK` contains its own pool's token (no cross-pool leakage).
- [ ] **Step 2:** Run `npx vitest run src/lib/tokens.test.ts src/components/pool-swatch.test.tsx`. Expected: FAIL (tokens missing, module missing).
- [ ] **Step 3:** Add the six `--cell-<pool>-soft` tokens (values in Global Constraints). Create `pool-swatch.tsx`. If `ink-mute` on a tint falls below 4.5, darken only the tint, never the text token.
- [ ] **Step 4:** Rerun the two test files. Expected: PASS.
- [ ] **Step 5:** `git add src/app/globals.css src/lib/tokens.test.ts src/components/pool-swatch.tsx src/components/pool-swatch.test.tsx && git commit -m "Add pool tint tokens and shared PoolSwatch"`

### Task 2: `upcomingExpiries`

**Files:**
- Create: `src/lib/pool-expiry.ts`
- Test: `src/lib/pool-expiry.test.ts`
- Modify: `src/lib/year-data-loader.ts` (delete `expiringWithin30Days` and its test, if any)

**Interfaces:**
- Consumes: `PoolRow` (type-only import from `@/lib/pool-balance`).
- Produces: `type PoolExpiry = { pool: "stored" | "extra"; date: string }` and `upcomingExpiries(rows: PoolRow[], todayKey: string): PoolExpiry[]`, sorted by date then pool, one entry per (pool, date).

- [ ] **Step 1: Failing tests** (`pool-expiry.test.ts`): rows with `total - used <= 0` are excluded; normal pools and `expiryDate === null` excluded; `expiryDate < todayKey` excluded; `expiryDate === todayKey` included; two stored pools with the same date collapse to one entry; output sorted `[{stored,"2026-12-01"},{extra,"2026-12-01"},{stored,"2027-03-31"}]` for a mixed input.
- [ ] **Step 2:** Run `npx vitest run src/lib/pool-expiry.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `upcomingExpiries` in `pool-expiry.ts` (pure, no imports besides the type). Remove `expiringWithin30Days` from `year-data-loader.ts` (and the `addDays` import if it becomes unused). Do not touch callers yet; `tsc` is expected to fail until Task 4, so run only vitest here.
- [ ] **Step 4:** Run `npx vitest run src/lib/pool-expiry.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit `Add upcomingExpiries and drop expiringWithin30Days` (include the loader change).

### Task 3: Flag geometry in `year-grid.ts`

**Files:**
- Modify: `src/lib/year-grid.ts`
- Test: `src/lib/year-grid.test.ts`

**Interfaces:**
- Produces: `datePct(months: MonthRange[], dateKey: string): number | null` (same maths as `todayPct`; make `todayPct` delegate to it); `type FlagInput = { id: string; pct: number; text: string }`; `type FlagPlacement = { id: string; anchor: "start" | "center" | "end" }`; `flagPlacements(flags: FlagInput[], widthPx: number): FlagPlacement[]`.

- [ ] **Step 1: Failing tests:** `datePct` returns null before/after the window and equals `todayPct` for the same key; `flagPlacements`, with the width of a label estimated as `text.length * 6 + 16` px: a flag at 1 % of 1000 px anchors `start`, at 99 % anchors `end`, at 50 % anchors `center`; two flags 20 px apart on a 1000 px bar keep only the first; two flags 300 px apart are both kept; input order is respected (earliest first).
- [ ] **Step 2:** Run `npx vitest run src/lib/year-grid.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Overlap test uses the placed left/right pixel extents plus an 8 px gap (reuse the existing `LABEL_GAP_PX`).
- [ ] **Step 4:** Rerun. Expected: PASS, existing `todayPct` tests still green.
- [ ] **Step 5:** Commit `Add datePct and flagPlacements`.

### Task 4: Clean summary panel and expiry flags

**Files:**
- Modify: `src/app/planning/_components/summary-panel.tsx`, `year-timeline.tsx`
- Modify: `src/app/planning/page.tsx`, `dashboard-client.tsx`
- Modify: `src/app/planning/_components/components.smoke.test.tsx`

**Interfaces:**
- Consumes: `upcomingExpiries`, `PoolExpiry`, `datePct`, `flagPlacements`, `PoolSwatch`.
- Produces: `SummaryPanelProps` loses `expiringWithin30Days` and `balanceLabel`, gains `expiries: PoolExpiry[]`; keeps `poolBreakdown` (now only to hide flags for pools the client knows are used up). `YearTimelineProps` gains `expiries: PoolExpiry[]`. `DashboardClient` prop `expiringWithin30Days: string | null` becomes `expiries: PoolExpiry[]`.

- [ ] **Step 1: Failing tests** in `components.smoke.test.tsx` (update the four existing `SummaryPanel` renders to the new props, then add): output contains no `aria-label="Dagar kvar per pool"` and no `Saldot gäller`; with `expiries=[{pool:"stored",date:"2026-12-12"}]`, `poolBreakdown.stored=2` and a window containing that date, output contains `Sparade dagar utgår 12 dec` (flag text) and a `sr-only` copy of it; with `poolBreakdown.stored=0` it contains neither; with a date outside the window it contains neither.
- [ ] **Step 2:** Run `npx vitest run src/app/planning/_components/components.smoke.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** In `summary-panel.tsx` delete the pill list, the balance line and the amber expiry pill; build the visible flag list as `expiries.filter(poolBreakdown[e.pool] > 0)` and pass it to `YearTimeline`; render the same list as a `sr-only` `<ul>` ("Sparade dagar utgår 12 dec"). In `year-timeline.tsx` add a third row: increase the wrapper height from `h-16` to `h-[84px]`; for each flag draw a 2 px × 14 px tick across the bar in `var(--cell-<pool>)` at `datePct`, and below the month labels (top 60 px) the text `<PoolSwatch/> {Sparade|Extra} dagar utgår {formatShortDate(date)}` in `text-[11px] text-ink-mute`, anchored with `flagPlacements(…, width)` (`start` = left edge at tick minus 0, `end` = right edge at tick, `center` = translate -50%); hide flags `flagPlacements` drops. No count in the text, so it cannot go stale after planning. In `page.tsx` replace `expiringWithin30Days(...)` with `upcomingExpiries(data.poolRows, todayKey)`; thread the prop through `dashboard-client.tsx`.
- [ ] **Step 4:** Run `npx tsc --noEmit && npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `Remove pool pills from the overview and add expiry flags to the timeline`.

### Task 5: Tinted "Dra från" tiles

**Files:**
- Modify: `plan-pool-tiles.tsx`, `plan-vacation-modal.tsx`, `plan-summary.ts`, `dashboard-client.tsx`
- Test: `plan-modal-parts.test.tsx`, `plan-summary.test.ts`

**Interfaces:**
- Consumes: `PoolSwatch`, `POOL_SELECTED`, `POOL_CHECK`, `PoolExpiry`.
- Produces: `PlanPoolTiles` gains `expiries: PoolExpiry[]` and `normalNote?: string`; `PlanVacationModal` gains `expiries?: PoolExpiry[]` and `balanceLabel?: string` and forwards them; `deductionNote(selected)` returns `{ lead: string; order: PoolType[] }`-free text unchanged (keep the string API and its tests); the order line renders the pools as tinted tags in the component, not in the helper.

- [ ] **Step 1: Failing tests** in `plan-modal-parts.test.tsx`: selected tile has class containing `bg-[var(--cell-stored-soft)]` and `border-[var(--cell-stored)]`; unselected tile has neither; the swatch (`data-pool-swatch`) replaces the old `rounded-full` dot; the stored tile shows `utgår 31 mar` from `expiries` only when `breakdown.stored > 0`; the normal tile shows `normalNote` (e.g. `Semesterår 2026/27`) and falls back to `dagar kvar`; the existing checkbox/disabled/last-selected assertions still pass.
- [ ] **Step 2:** Run `npx vitest run src/app/planning/_components/plan-modal-parts.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Rework the tile: remove the `POOL_DOT` map and the `border-accent bg-accent-soft` classes; selected uses `POOL_SELECTED[pool]`, checkbox fill uses `POOL_CHECK[pool]`; swatch via `PoolSwatch`; sub-line is the existing `hint`, else expiry (`utgår {formatDateList([date])}`, same formatter as `ExpiryLine`), else for normal the `normalNote`. Render the "Dras i ordning" note with a small tinted tag per pool, keeping the plain string for `aria-label`/sr text. In `dashboard-client.tsx` pass `expiries` and `balanceLabel={balanceWindowLabel(balanceWindow)}` to the modal.
- [ ] **Step 4:** Run `npx tsc --noEmit && npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `Tint the plan modal pool tiles and show expiry`.

### Task 6: Swatch in the day popover and settings rows

**Files:**
- Modify: `pool-picker.tsx`, `settings/pool-edit-row.tsx`
- Test: `settings/pools-parts.test.tsx`, `components.smoke.test.tsx` (picker render, if one exists; otherwise add a `renderToString` check in `pools-parts.test.tsx`)

**Interfaces:**
- Consumes: `PoolSwatch`, `POOL_PRESSED`.

- [ ] **Step 1: Failing tests:** `PoolEditRow` (stored and extra) and `NewBatchRow` render `data-pool-swatch`, no `rounded-full` dot; the row container uses `items-start` and the swatch has `mt-1` so it sits on the first text line (title line height 20 px, swatch 12 px); the edit/delete container carries `self-center`. `PoolPicker` renders swatches and its toggles carry the `data-[pressed]:bg-[var(--cell-<pool>-soft)]` class for their own pool.
- [ ] **Step 2:** Run `npx vitest run src/app/planning/_components/settings/pools-parts.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Replace the dots in both files with `PoolSwatch`; remove the two local `POOL_DOT` maps. Row layout: `flex items-start gap-3`, swatch `mt-1`, actions `self-center`. Picker: swap `data-[pressed]:border-accent data-[pressed]:bg-accent-soft` for `POOL_PRESSED[pool]` and keep the pressed text colour on `ink`.
- [ ] **Step 4:** Run `npx tsc --noEmit && npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `Use the shared pool swatch in the popover and settings`.

### Task 7: Docs and final verification

**Files:**
- Modify: `DESIGN.md` (line about the summary band: drop "pool chips, expiry notice", describe the expiry flag; line about plan modal chips: describe tinted tiles and swatch), `tasks/todo.md` (append a short "Pool visuals" section linking this plan and the spec, with the review result).

- [ ] **Step 1:** Update `DESIGN.md` and `tasks/todo.md`.
- [ ] **Step 2:** Run `npx tsc --noEmit && npm test && npm run lint && npm run build`. Expected: all clean.
- [ ] **Step 3:** Ask the owner to check in the browser (Playwright is not installed): overview with and without an expiring pool, plan modal tiles light and dark, settings rows, popover. Do not write to the live database.
- [ ] **Step 4:** Commit `Document pool visuals`.

---

## Self-review notes

- Spec coverage: top bar cleanup and flag (Task 4), tiles incl. expiry line and order tags (Task 5), settings swatch aligned with the title (Task 6), popover swatch (Task 6), tokens and contrast (Task 1), docs (Task 7).
- Calls made beyond the spec (owner can reverse): the accrual-year label moves from the top bar to the Normal tile's sub-line, so `CLAUDE.md`'s "UI says which accrual year" rule still holds; the old amber "Dagar går ut …" pill is removed because the flag replaces it; flag text has no day count so it cannot go stale after planning, and flags hide when the live client balance for that pool is 0; the popover gets the per-pool tint too so it matches the modal; swatch is one 12 px size everywhere.
