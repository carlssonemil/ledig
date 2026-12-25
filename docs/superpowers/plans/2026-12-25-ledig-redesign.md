# Ledig Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Semester into Ledig: new look on every screen, simpler planning and editing, vacation days that always cost a full day, and calendar marks for half-days and workdays.

**Architecture:** The server loads the user's pools, all planned days and a classified day map. Everything else (balances, previews, limits, edit checks) is computed by pure client-safe functions that the server actions also use, so the browser and server can't disagree. After every change the client reloads the year from the server; there are no optimistic updates, because all changes happen in dialogs that wait for the save.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `@base-ui/react`, Neon Postgres (raw SQL), Neon Auth, vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-ledig-redesign-design.md` (behaviour, wins) and `2026-12-25-ledig-prototype.html` beside it (looks: sizes, spacing and copy not repeated here come from its `<style>` and render functions).

## Global Constraints

- Visible name "Ledig" and Swedish copy everywhere. Repo, database, hosting, domain and the `semester-theme` storage key keep their names.
- Every charged day costs exactly 1. Free days cost 0. No code path produces 0.5.
- The server picks the pool and never trusts a cost from the browser. "Today" comes from `todayStockholm()` / `useTodayKey`.
- Pool order when planning: saved, normal, extra; earliest expiry first within a kind.
- Names are at most 60 characters. An unnamed vacation is shown as "Ledigt".
- Colours only through tokens in `src/app/globals.css`. No red, no `text-white`, no `bg-white`. Text contrast at least 4.5:1.
- Corners: cells 18%, buttons and inputs 12px (`rounded-md`), menu 20px, dialogs 26px, banner 20px.
- Focus ring only via `focus-visible`. Every control has a Swedish accessible name. Reduced motion is respected.
- Client components never import `@/lib/db`, `@/lib/db-tx`, `@/lib/holidays` (values) or `@/lib/year-data-loader` (values). Type-only imports are fine.
- Never re-export types from a `"use server"` file. Keep the `next-action` matcher in `src/proxy.ts` untouched.
- Vertically scrolling panels get `overflow-x-hidden` and at least 12px right padding.
- Edit files with Edit/Write. Never run anything against the live database. Migrations are applied by the owner.
- **Gate** (ends every task): `npx tsc --noEmit && npm test && npm run lint && npm run build`, all clean.
- **Commit** (after every gate): one commit on `design/explore-app-redesign-directions` with the trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`. No push, no PR until asked.

## Refinements to the spec

Found while reading the code. The spec has been updated to match.

1. **Eves are free for everyone today.** The holiday service lists Midsommarafton, Julafton and Nyårsafton as public holidays, so today's setting makes no difference. The migration therefore turns "eves are free" **on for all existing users**, and the new switch is the first one that really works. (The draft said to turn it off for some users, which would have made them pay for Christmas Eve.)
2. **Planning never touches days that are already planned.** Today, planning over them silently moves them to another kind of day. They now keep their kind and name.
3. **No "Vi kontrollerar dina dagar när du sparar".** The browser gets enough data to check any vacation year exactly, so the message is never needed. The dialog can reach one month before and three months after the year on screen.
4. **Limits only stop you from going lower.** After half-days are recounted, someone may already be over. They must still be able to save other settings.

## Review Focus

1. A saved batch already overdrawn by the half-day recount: other settings still save (Task 6).
2. A planning range across two vacation years: each year's own allowance is used (Task 1, Task 11).
3. The same vacation changed in another tab while the dialog is open: nothing is overwritten, the user is told (Task 5).
4. Undoing a delete when the batch has since been used up: refused with a message, nothing half-restored (Task 5).
5. A batch with 4,5 days: shows "4,5", pays for four days, steps to 4 or 5 (Task 1, Task 8).

## File Structure

| File | Responsibility |
|---|---|
| `src/lib/pool-rules.ts` (new) | Pool types, `pickPool`, `assignDays`, balances, lowest yearly days. Pure, client-safe |
| `src/lib/vacation-edit.ts` (new) | `resolveVacationEdit` (shared by server and dialog) and draft operations |
| `src/lib/plan-preview.ts` (new) | What a picked range costs and gives |
| `src/lib/day-marks.ts` (new) | Which mark button a day gets |
| `src/lib/settings-row.ts` (new) | One mapping from the `user_settings` row, today duplicated in three places |
| `src/lib/year-copy.ts` (new) | Banner sentences, year title, expiry lines, vacation rows |
| `src/lib/day-calendar.ts`, `holidays.ts`, `day-map.ts`, `day-labels.ts` | Classifier, marks, cell looks and labels |
| `src/lib/year-data-loader.ts` | The only read path for the year |
| `src/actions/planned-days.ts`, `day-marks.ts` (new), `settings.ts`, `onboarding.ts`, `year-data.ts` | Server actions |
| `src/components/brand.tsx` (new) | Palm and wordmark |
| `src/components/ui/{dialog,kind-tile,number-field,segmented,select,swatch,input,button,switch}.tsx` | Shared controls |
| `src/components/settings-fields/{year,batches,workdays,half-days}-fields.tsx` (new) | Used by settings and setup |
| `src/components/{months,vacation-list,legend}.tsx` (new) | Used by the year screen and the landing page |
| `src/app/planning/_components/` | `dashboard-client`, `year-banner`, `account-menu`, `calendar-bar`, `year-grid`, `plan-dialog`, `edit-dialog`, `settings-dialog`, `toast` |

Deleted along the way: `allocation.ts`, `pool-balance.ts`, `year-view.ts`, `planner-state.ts`, `range-label.ts`, `use-element-width.ts`, the old planning dialogs, timeline, day editor and settings tabs, `date-picker`, `calendar`, `drawer`, `radio-cards`, `stepper`, `form-card`.

---

### Task 0: Baseline

- [ ] **Step 1:** Run `npm ci` in the worktree (it has no `node_modules`). Do not copy `.env.local`: it points at the live database.
- [ ] **Step 2:** Run the gate. Record the test count and any failure that exists before the work. If the build needs environment variables, pass dummy values on the command line.
- [ ] **Step 3:** Commit the spec, prototype and this plan.

## Part 1: Rules and data

### Task 1: Pool rules that work in the browser and on the server

**Files:** Create `src/lib/pool-rules.ts`, `src/lib/pool-rules.test.ts`. Modify `src/lib/pool-expiry.ts`, `src/lib/year-window.ts` (takes over `balanceWindowFor`), every importer. Delete `src/lib/allocation.ts`, `pool-balance.ts`, `year-view.ts` (move their still-valid tests).

**Produces:**
```ts
type PoolInfo = { id: string; poolType: PoolType; label: string | null; total: number; accrualDate: string; expiryDate: string | null }
type Usage = { poolId: string; date: string }
type Accrual = { month: number; day: number }
type AccrualWindow = { start: string; end: string }
type Balance = Record<PoolType, number>
const PLAN_ORDER: PoolType[] // ["stored", "normal", "extra"]
const MAX_RANGE_DAYS = 366
assignDays(days: { date: string; poolTypes: PoolType[] }[], pools: PoolInfo[], usage: Usage[], accrual: Accrual):
  { assignments: { date: string; poolId: string; poolType: PoolType }[]; missing: string[] }
balanceFor(pools: PoolInfo[], usage: Usage[], window: AccrualWindow, todayKey: string): Balance
balanceOn(pools: PoolInfo[], usage: Usage[], date: string, accrual: Accrual): Balance // what could pay on that date
lowestAnnualDays(normalDates: string[], accrual: Accrual, todayKey: string): number
upcomingExpiries(pools: PoolInfo[], usage: Usage[], todayKey: string): { poolId: string; pool: "stored" | "extra"; date: string; left: number }[]
```

- [ ] **Step 1: Write failing tests.** Port the pool-choice, clamping and balance tests from `allocation.test.ts`, `pool-balance.test.ts` and `pool-expiry.test.ts` with every cost as 1, and add:
  - `assignDays`: saved before normal before extra; the batch expiring first is emptied first; a batch isn't used after its expiry date or before its accrual date; days it can't pay for are in `missing` while later payable days are still assigned.
  - Range 2027-03-30 to 2027-04-02 with accrual 1 April, 25 normal days and 24 used in the 2026/27 year: 30 March is assigned, 31 March is missing, 1 and 2 April are assigned.
  - A batch with `total: 4.5` pays for four days; `balanceFor` then gives 0.5.
  - `lowestAnnualDays`: the highest count over the current and later vacation years, ignores earlier years, 0 for no dates, correct for a 29 February start.
  - `upcomingExpiries`: one entry per batch with its own `left`, two batches with the same date both listed, empty and already expired batches left out.
- [ ] **Step 2:** Run `npx vitest run src/lib/pool-rules.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement. `assignDays` walks the days in date order and counts normal usage per `accrualWindowForDate(date, month, day).start`, saved and extra over all time. `balanceFor` keeps the rules of today's `summarizeBalance`.
- [ ] **Step 4:** Tests pass. Gate. Commit.

### Task 2: Classifier with marks and a working eves setting

**Files:** Modify `src/lib/holidays.ts`, `day-calendar.ts`, `day-map.ts`, `day-labels.ts`, `planning-view.ts`, `validation.ts`, `planner-constants.ts` and their tests. Create `src/lib/settings-row.ts`, `src/lib/day-marks.ts` with tests.

**Produces:**
```ts
type HalfDayRule = "none" | "before_all" | "before_select"
type DayMark = "half" | "work"
type DaySettings = { workingDays: number[]; halfDayRule: HalfDayRule; evesAreFullDaysOff: boolean }
type PlannedEntry = { id: string; date: string; label: string | null; poolId: string; poolType: PoolType }
type BaseState = "default" | "half" | "holiday" | "weekend"
type DayInfo = { state: BaseState | PoolType; baseState: BaseState; ruleState: BaseState; mark?: DayMark;
  holidayName?: string; halfDayHolidayName?: string;
  plannedId?: string; plannedLabel?: string | null; plannedPoolId?: string; plannedPoolType?: PoolType }
createDayClassifier(settings: DaySettings, holidays: NationalHoliday[], marks: ReadonlyMap<string, DayMark>):
  (date: string) => { baseState: BaseState; ruleState: BaseState; mark?: DayMark; holidayName?: string; halfDayHolidayName?: string; cost: 0 | 1 }
isFree(info: Pick<DayInfo, "baseState">): boolean // holiday or weekend; lives in day-map.ts
markAction(info: DayInfo): { label: string; kind: DayMark | null } // day-marks.ts
settingsFromRow(row: Record<string, unknown>): DaySettings & { accrualMonth: number; accrualDay: number; annualDays: number }
```

- [ ] **Step 1: Write failing tests.**
  - Eves come from the setting, not the holiday data. With `Julafton` in `holidays`: setting on gives `holiday`, setting off gives `default` with rule `none` and `half` with `before_all` or `before_select`.
  - A half-day moves to the day before an eve only when the setting is on (replaces the test "shifts past Julafton/Nyårsafton when the data lists them").
  - A half-day costs 1. Red day, free eve and weekend cost 0.
  - Marks beat rules: `work` on Christmas Eve, on a red day and on a Saturday costs 1 and gives `default`; `half` on an ordinary Tuesday gives `half`; `work` on a rule half-day gives `default`. The red day keeps its `holidayName`. A mark changes no other date.
  - `settingsFromRow`: `half_days_enabled = false` gives `none`; the old value `manual` gives `none`.
  - `markAction`:

    | baseState | ruleState | label | kind |
    |---|---|---|---|
    | holiday or weekend | any | Gör till arbetsdag | `work` |
    | default, marked work | holiday or weekend | Gör till ledig dag | `null` |
    | default | half | Gör till halvdag | `null` |
    | default | default | Gör till halvdag | `half` |
    | half | default | Inte halvdag | `null` |
    | half | anything else | Inte halvdag | `work` |
  - `derivePeriods`: a marked workday between two vacations keeps them apart; the fallback name is "Ledigt"; each period has `days` as a whole number and `kinds: { pool: PoolType; days: number }[]` in the order they occur.
  - `dayTooltipLines("2027-06-24", extra day)` gives `["torsdag 24 juni", "extra semesterdag"]`; a marked eve gives name and "arbetsdag"; a half-day gives "halvdag".
- [ ] **Step 2:** Run the five test files. Expected: FAIL.
- [ ] **Step 3:** Implement. In `holidays.ts` split the list with the existing `isRedDay` (names ending in "afton" are not red days) and name eves with `fullDayOffEveName`. Remove `halfTopColor`, `halfBottomColor`, `plannedIsHalfDay`, `canBeHalfDay`, `halfDaysEnabled` and `HALF_DAY_RULE_OPTIONS`' "manual" entry. `parseSettingsFields` takes `halfDayRule` with "none" allowed and no `halfDaysEnabled`.
- [ ] **Step 4:** Adapt the old screens just enough to work: remove the half-day choice from `day-editor`, map the old settings and setup switch to `none` or a rule. They are replaced later, so no polish.
- [ ] **Step 5:** Tests pass. Gate. Commit.

### Task 3: Database schema and migration

**Files:** Create `db/migrations/2026-12-25-ledig.sql`. Modify `db/schema.sql`, `db/reset_db.sql`. Test: `src/lib/migration.test.ts`.

- [ ] **Step 1: Write a failing test** that reads both SQL files and checks that `schema.sql` and the migration define the same `day_marks` table, that the migration is wrapped in `BEGIN`/`COMMIT`, and that it contains no `DROP COLUMN`.
- [ ] **Step 2:** Write the migration. It works with the old app still running and can be run twice:
```sql
BEGIN;

CREATE TABLE IF NOT EXISTS day_marks (
  user_id UUID NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  date    DATE NOT NULL,
  kind    TEXT NOT NULL CONSTRAINT day_marks_kind_check CHECK (kind IN ('half', 'work')),
  PRIMARY KEY (user_id, date)
);

-- Planned half-days stay visible as half-days in the calendar. They cost a full day from now on.
INSERT INTO day_marks (user_id, date, kind)
SELECT user_id, date, 'half' FROM planned_days WHERE is_half_day
ON CONFLICT (user_id, date) DO NOTHING;

-- The holiday data already makes eves free for everyone, so everyone keeps them free.
-- Guarded so that a second run does not undo choices made in the new version.
DO $$ BEGIN
  IF (SELECT column_default FROM information_schema.columns
      WHERE table_name = 'user_settings' AND column_name = 'eves_are_full_days_off' AND table_schema = current_schema()) = 'false' THEN
    UPDATE user_settings SET eves_are_full_days_off = TRUE;
    ALTER TABLE user_settings ALTER COLUMN eves_are_full_days_off SET DEFAULT TRUE;
  END IF;
END $$;

-- "manual" meant: no automatic half-days.
UPDATE user_settings SET half_days_enabled = FALSE, half_day_rule_description = NULL
WHERE half_day_rule_description = 'manual';

COMMIT;
```
- [ ] **Step 3:** Add the same table to `schema.sql` (with the eves default `TRUE`) and `DROP TABLE IF EXISTS day_marks` to `reset_db.sql`.
- [ ] **Step 4:** Test passes. Gate. Commit. The SQL itself is run in Task 17, on a copy.

### Task 4: One way to load the year

**Files:** Modify `src/lib/year-data-loader.ts`, `src/actions/year-data.ts`, `src/app/planning/page.tsx`, `_hooks/use-planner.ts`, `_hooks/use-year-window.ts`, `src/lib/year-window.ts`. Delete `src/lib/planner-state.ts` and test. Test: `year-window.test.ts`.

**Produces:**
```ts
type YearData = { dayMap: DayMap; pools: PoolInfo[]; planned: PlannedEntry[]; holidayWarning?: string }
fetchYearDataAction(year: number, view: ViewMode): Promise<YearData | { error: string }>
hasOwnVacationYear(accrual: Accrual): boolean // true unless it starts on 1 January
parseView(value: unknown, accrual: Accrual): ViewMode
loadedMonths(year: number, accrual: Accrual): MonthRange[] // both views, plus 1 month before and 3 after
// use-planner
type Toast = { id: number; text: string; undo?: () => Promise<{ error?: string }> }
usePlanner(seed: YearData, windowRef): { data: YearData; busy: boolean; toast: Toast | null;
  run(job: () => Promise<{ error: string } | object>, done?: { text: string; undo?: Toast["undo"] }): Promise<{ error?: string }>;
  notify(text: string): void; dismissToast(): void; applyYearData(d: YearData): void; whenIdle(): Promise<void>; getVersion(): number }
```

- [ ] **Step 1: Write failing tests:** `hasOwnVacationYear` is true for 15 January and false for 1 January; `parseView` gives "accrual" for 15 January by default; `loadedMonths(2027, 1 April)` runs from December 2026 to June 2028 without gaps or duplicates.
- [ ] **Step 2:** Implement the loader: `pools`, **all** the user's `planned_days` (without `is_half_day`) and the `day_marks` within the loaded months. Drop `fetchBalanceAction`; the client computes balances with `balanceFor`.
- [ ] **Step 3:** Rewrite `use-planner`: `run` queues jobs one at a time, and on success re-reads the year with `fetchYearDataAction` before it resolves, then shows the toast. If the re-read fails, the save still counts: resolve without error and `notify("Sparat, men året kunde inte uppdateras. Ladda om sidan.")`. A thrown job gives "Något gick fel. Kontrollera anslutningen och försök igen." If an undo fails, show its message and re-read the year.
- [ ] **Step 4:** Connect the old dashboard to the new hook. Change its `key` to `${accrualMonth}-${accrualDay}`. Tests pass. Gate. Commit.

### Task 5: Actions for planning, editing and marking

**Files:** Modify `src/actions/planned-days.ts`. Create `src/actions/day-marks.ts`, `src/lib/vacation-edit.ts`, `src/lib/vacation-edit.test.ts`.

**Produces:**
```ts
type VacationDay = { date: string; poolType: PoolType; label: string | null }
resolveVacationEdit(input: { planned: PlannedEntry[]; expected: VacationDay[]; next: VacationDay[]; pools: PoolInfo[]; accrual: Accrual }):
  | { ok: true; remove: string[]; write: { date: string; poolId: string; label: string | null }[] }
  | { ok: false; reason: "changed" | "short"; error: string }
planRangeAction(input: { from: string; to: string; poolTypes: PoolType[]; label: string | null }): Promise<{ ok: true; days: VacationDay[] } | { error: string }>
saveVacationAction(input: { expected: VacationDay[]; next: VacationDay[] }): Promise<{ ok: true } | { error: string }>
setDayMarkAction(input: { date: string; kind: DayMark | null }): Promise<{ ok: true; previous: DayMark | null } | { error: string }>
```
`expected` is the vacation as it looked when the dialog opened, `next` is the wanted result. Delete: `next: []`. Undo of a delete: `expected: []`. Undo of an edit: swap the two. Undo of a new plan: `expected: days, next: []`.

- [ ] **Step 1: Write failing tests for `resolveVacationEdit`.**
  - A day whose kind is unchanged keeps its `poolId`, even if that batch is overdrawn or expired.
  - A changed or added day goes to the batch expiring first. Removed and changed days free their place before the check.
  - An expected day that is missing, has another kind or another name gives `changed`. So does an added day that is already planned elsewhere. Text: "Ledigheten har ändrats sedan du öppnade den. Stäng och öppna den igen."
  - Undoing a delete when the batch is used up gives `short`. Text: "Dagarna räcker inte."
  - Per-day names are restored exactly by an undo.
- [ ] **Step 2:** Implement the function, then `saveVacationAction` around it: validate (at most 366 days per list, valid dates, kinds and names, no duplicate dates), lock the settings row, read pools and planned days, resolve, delete and upsert in the same transaction. It needs no holiday data, since every day costs 1.
- [ ] **Step 3:** Change `planRangeAction` to use `assignDays`. Already planned days are left alone. Only already planned days: "De här dagarna är redan planerade." No workdays: "Du är redan ledig då." It reads `day_marks` for the range inside the transaction.
- [ ] **Step 4:** Write `setDayMarkAction`: lock the settings row, refuse a planned date with "Du har semester den dagen. Ändra semestern i stället.", then upsert or delete.
- [ ] **Step 5:** Point the old day editor at `saveVacationAction` and delete `planDayAction` and `removePlannedDayAction`. Tests pass. Gate. Commit.

### Task 6: Settings and setup actions

**Files:** Modify `src/actions/settings.ts`, `onboarding.ts`, `src/lib/validation.ts`, `blocked-pools.ts`. Create `src/lib/settings-check.ts` with test.

**Produces:**
```ts
type BatchDraft = { id: string | null; poolType: "stored" | "extra"; label: string | null; dayCount: number; expiryDate: string | null }
type SettingsInput = { annualDays: number; accrualDay: number; accrualMonth: number; workingDays: number[]; halfDayRule: HalfDayRule; evesAreFullDaysOff: boolean; batches: BatchDraft[] }
checkSettings(input: SettingsInput, current: { annualDays: number; pools: PoolInfo[]; planned: PlannedEntry[] }, todayKey: string): { batchId?: string; error: string } | null
saveSettingsAction(input: SettingsInput): Promise<{ ok: true } | { error: string; batchId?: string }>
```
`batches` is the full wanted list: `id: null` is new, and a saved batch missing from the list is removed.

- [ ] **Step 1: Write failing tests for `checkSettings`.**
  - Removing a batch with planned days: "Från 2025 kan inte tas bort. 5 dagar är planerade i Sommar och Höstlov." (names without duplicates, unnamed as "Ledigt").
  - Lowering a batch below its used days: "Du har redan planerat 5 dagar från den här." A batch already overdrawn passes if its number is unchanged or raised.
  - Lowering yearly days below `lowestAnnualDays`: "Du har redan planerat 12 av dem." An unchanged number passes even when it is too low, also when the start date changes.
  - An id that isn't the user's gives an error.
- [ ] **Step 2:** Implement and call it inside the transaction, after the lock. New batches must be whole days, 1 to 366; an existing 4,5 may be kept. Names are optional for both kinds. Update the parsers' messages from "etikett" and "pool" to "namn" and "dagar".
- [ ] **Step 3:** `saveOnboardingAction` takes the same `SettingsInput`. Keep its one-time claim and redirect.
- [ ] **Step 4:** Keep the old settings screen working with a small adapter. Tests pass. Gate. Commit.

## Part 2: Foundation

### Task 7: Tokens, Inter and day cells

**Files:** Modify `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/day-labels.ts`, `src/lib/tokens.test.ts`, `contrast-usage.test.ts`. Delete `src/app/fonts/`.

- [ ] **Step 1:** Update `tokens.test.ts` to assert these exact values and the pairs below in both themes at 4.5:1.

  | Token | Light | Dark |
  |---|---|---|
  | `--bg` | `#FFFFFF` | `#131312` |
  | `--surface` | `#FFFFFF` | `#232321` |
  | `--cell-empty` | `#F8F8F6` | `#1E1E1C` |
  | `--field` | `#F0F0EE` | `#32322F` |
  | `--ink` / `--ink-mute` | `#262622` / `#66665F` | `#EDEDE8` / `#A3A39B` |
  | `--hairline` | `#E4E4E0` | `#33332F` |
  | `--cell-off` | `#C6C6C1` | `#55554F` |
  | `--cell-normal` / `--on-normal` | `#FFCE2B` / `#2E2600` | `#F0C63C` / `#241D00` |
  | `--cell-stored` / `--on-stored` | `#5F92E8` / `#07152F` | `#6A99E6` / `#07152F` |
  | `--cell-extra` / `--on-extra` | `#FF8F78` / `#3B0E03` | `#EF8A74` / `#330C02` |
  | `--banner` / `--on-banner` | `#FFE07A` / `#3B3000` | `#2A2611` / `#FFFFFF` |
  | `--banner-btn` / `--on-banner-btn` | `#3B3000` / `#FFE9A3` | `#F0C63C` / `#241D00` |

  Pairs: ink on bg, surface, cell-empty, field and cell-off; ink-mute on bg, surface and field; each `on-*` on its colour. Expected: FAIL.
- [ ] **Step 2:** Replace the tokens. `--primary` is `--cell-normal`. Keep `--accent`, `--warn`, `--on` and the soft and holiday tokens as aliases of new values until Task 16, so old screens still render. Run the test: PASS. If a computed pair misses 4.5:1, stop and report it rather than changing an approved colour.
- [ ] **Step 3:** Load `Inter` in `layout.tsx` as `--font-sans`, remove Fraunces and Inter Tight, body weight 400, `tabular-nums` globally, title "Ledig". `--font-serif` points to Inter until Task 16.
- [ ] **Step 4:** Rewrite the day-cell classes to the prototype's `.d` rules: date visible, 18% corners, kinds `empty`, `off`, `half` (diagonal corner in `--cell-off`), `normal`, `stored`, `extra`, `weekend`; modifiers today (2px outline), past (ordinary days lose their box), dimmed. Update `cellVisual` and `cellClassName` with tests. The `split` look is removed.
- [ ] **Step 5:** Gate. Commit.

### Task 8: Shared controls

**Files:** Create `src/components/brand.tsx`, `ui/kind-tile.tsx`, `ui/number-field.tsx`, `ui/segmented.tsx`, `ui/select.tsx`, `ui/swatch.tsx`. Modify `ui/dialog.tsx`, `button.tsx`, `input.tsx`, `field.tsx`, `switch.tsx`. Test: `ui/primitives.test.tsx`, `src/lib/whole-step.test.ts`.

**Produces:**
```ts
Dialog, DialogContent({ title, hideTitle?, size: "sm" | "md" | "lg", children, footer? }) // 400, 560, 640px; bottom sheet below 640px
KindTile({ pool, label, detail, checked, disabled?, onClick }) // aria-pressed, checkbox, tint
NumberField({ value, min, max, onChange, label }) // "−", value, "+"
stepWhole(value: number, by: 1 | -1, min: number, max: number): number // src/lib/whole-step.ts
Segmented<T>({ value, options: { value: T; label: string; icon?: LucideIcon }[], onChange, label })
Select({ value, options, onChange, label }) // native select
Swatch({ kind: PoolType | "off" | "half" })
Wordmark({ href? })
```

- [ ] **Step 1: Write failing tests.** `stepWhole(4.5, 1)` is 5, `stepWhole(4.5, -1)` is 4, and it never passes min or max. Rendered markup: a checked `KindTile` has `aria-pressed="true"` and a ticked box, an unchecked one has neither; `NumberField` buttons are named "{label}, färre" and "{label}, fler" and are disabled at the limits; 4.5 is shown as "4,5"; every `Segmented` option shows its text.
- [ ] **Step 2:** Build the components with the prototype's sizes. The bottom sheet is the same Base UI dialog placed at the bottom with CSS, so focus and Escape work the same everywhere. Long content scrolls inside while the footer stays visible.
- [ ] **Step 3:** Create a temporary, uncommitted page `src/app/dev-preview/page.tsx` that shows the controls and later the screens with made-up data and no login or database. Look at it at 1280px and 390px in both themes, in a browser tab opened with `new_page`.
- [ ] **Step 4:** Tests pass. Gate (without the preview page). Commit.

## Part 3: Year screen

### Task 9: The words on the year screen

**Files:** Create `src/lib/year-copy.ts`, `year-copy.test.ts`. Delete `greeting` and `balanceWindowLabel` from `planning-view.ts`.

**Produces:** `daysLeftSentence(left: number)`, `nextSentence(next: NextBreak)`, `yearTitle(window: AccrualWindow, view: ViewMode, year: number)`, `normalDaysNote(window: AccrualWindow)`, `expiryLine(e)`, `kindCount(pool, n)`, `legendLabel(pool, left)`, `dateSpan(start, end)`.

- [ ] **Step 1: Write failing tests with these exact strings.**
  - 4, 1, 0, −1, 4.5: "Du har 4 dagar kvar.", "Du har 1 dag kvar.", "Du har inga dagar kvar.", "Du har planerat 1 dag för mycket.", "Du har 4,5 dagar kvar."
  - "Sommar börjar om 27 dagar.", "Sommar börjar om 1 dag.", "Sommar pågår till 6 augusti.", "Ingen ledighet är planerad."
  - Titles "2027" and "2027/28".
  - "Vanliga dagar gäller semesteråret 1 april 2027 till 31 mars 2028."
  - "1 extra dag går ut 31 dec 2027.", "2 sparade dagar går ut 31 dec 2030."
  - Legend: "1 vanlig kvar", "2 sparade kvar", "1 extra kvar". List: "2 vanliga", "1 sparad".
- [ ] **Step 2:** Implement. Tests pass. Gate. Commit.

### Task 10: Year screen and account menu

**Files:** Create `_components/{year-banner,calendar-bar,account-menu,toast}.tsx`, `src/components/{months,vacation-list,legend}.tsx`. Rewrite `dashboard-client.tsx`, `year-grid.tsx`, `loading.tsx`, `empty-setup.tsx`. Delete `header`, `summary-panel`, `year-timeline`, `year-toolbar`, `year-nav`, `view-toggle`, `upcoming-list`, `user-menu`, `planner-notice`, `legend-bar`, `heatmap-context`, `lib/use-element-width`. Test: `components.smoke.test.tsx`.

**Consumes:** `YearData`, `usePlanner`, `balanceFor`, `upcomingExpiries`, Task 8 controls, Task 9 copy.
**Produces:** `YearGrid({ months, dayMap, todayKey, highlight: string[] | null, dimmed: boolean, onPickDate(date) })`; `VacationList({ periods, highlightId, onHighlight?, onOpen? })`, static when `onOpen` is missing.

- [ ] **Step 1: Write failing render tests:** the Semesterår/Kalenderår control shows for 15 January and not for 1 January; the note on normal days shows only in calendar view with an own vacation year; months in the second year carry their year; the next-vacation sentence is missing for another year; "Halvdag" is in the legend only when the year has one; the list shows the hint "Tryck på en dag i kalendern för att planera din första ledighet." when empty; expiry lines only cover the viewed year; weekend cells are buttons.
- [ ] **Step 2:** Build the screen: banner, calendar bar, 4 × 3 months (2 columns on phone), list at the side (below the months on phone), expiry lines. Pressing a planned day opens the edit dialog, any other day the planning dialog. Hover or focus on a list row or a planned day highlights the vacation's days.
- [ ] **Step 3:** Keep the arrow-key navigation and single tab stop from the current grid, now including weekends. While another year loads, the old year stays, dimmed, with `aria-busy`. Remove the slide animation and `onSlideComplete`.
- [ ] **Step 4:** Account menu: name, email, "Utseende" with Ljust, Mörkt and Auto (icons and text), "Inställningar", "Logga ut".
- [ ] **Step 5:** Toast: `role="status"`, "Ångra" button when there is an undo, gone after 6 seconds unless hovered or focused. Errors use `role="alert"` with an icon.
- [ ] **Step 6:** The old planning, day and settings dialogs open from the new screen until they are replaced. Look at the preview page at both sizes and themes, compare with the prototype, check for sideways scrolling. Gate. Commit.

## Part 4: Planning and editing

### Task 11: Planning dialog

**Files:** Create `src/lib/plan-preview.ts` with test, `_components/plan-dialog.tsx` with test. Delete `plan-vacation-modal`, `plan-preview`, `plan-summary`, `plan-pool-tiles`, `range-result`, `pool-picker` and their tests from `_components`.

**Produces:**
```ts
previewPlan(input: { from: string; to: string | null; use: PoolType[]; dayMap: DayMap; pools: PoolInfo[]; planned: PlannedEntry[]; accrual: Accrual }):
  { picks: Record<string, PoolType>; missing: string[]; needed: number; alreadyPlanned: number; daysOff: number; took: Balance; available: Balance }
planHeadline(p, input): { title: string; detail: string }
```
`daysOff` is the unbroken stretch: the range grown in both directions over free and already planned days.

- [ ] **Step 1: Write failing tests.**
  - 21–24 June 2027 (Monday to Thursday) with Midsummer Eve free: 4 needed, 9 days off (19–27 June). With 25 June marked as a workday: 4 needed, 6 days off (19–24 June).
  - A range over 1 April with an April vacation year uses both years' normal days.
  - Headlines: "När vill du vara ledig?" / "Tryck på första och sista dagen."; "4 semesterdagar ger 9 dagar ledigt."; "9 semesterdagar behövs, men du har 4." / "Välj en kortare period eller ta med extra dagar."; the same with "men du har inga kvar."; "Kostar ingen semester." with "De här dagarna är redan planerade." or "Midsommarafton, 25 juni. Du är redan ledig då."
  - Render states: nothing picked (button disabled), enough ("Planera 4 dagar"), too few (disabled), one free day (disabled, "Gör till arbetsdag" shown), a planned day in the pick (no mark button).
- [ ] **Step 2:** Implement the logic. "Du har N" is the number of days that can be paid, not a sum over years.
- [ ] **Step 3:** Build the dialog: two months (one on phone) limited to the loaded months; first press start, second press end, third starts over, pressing the same day again clears it. Tiles always leave at least one kind on. Name field "Namn (valfritt)" with placeholder "Till exempel Midsommar".
- [ ] **Step 4:** Saving calls `run(planRangeAction)` with toast "Midsommar är planerad." and undo. An error keeps the dialog and all input and shows above the buttons.
- [ ] **Step 5:** The mark button uses `markAction` and `setDayMarkAction`, closes the dialog and offers undo with the returned `previous`. Toasts: "24 juni är en halvdag.", "… är inte längre en halvdag.", "… är en arbetsdag.", "… är en ledig dag."
- [ ] **Step 6:** Browser check on the preview page, including keyboard only. Gate. Commit.

### Task 12: Edit dialog

**Files:** Extend `src/lib/vacation-edit.ts` and test. Create `_components/edit-dialog.tsx` with test. Delete `day-editor.tsx`, `ui/drawer.tsx`, and `vaul` from `package.json`.

**Produces:**
```ts
type EditContext = { original: VacationDay[]; dayMap: DayMap; pools: PoolInfo[]; planned: PlannedEntry[]; accrual: Accrual }
moveEdge(draft: VacationDay[], edge: "start" | "end", by: 1 | -1, ctx: EditContext): VacationDay[] | null // null: not possible
cycleKind(draft: VacationDay[], date: string, ctx: EditContext): VacationDay[]
setAllKinds(draft: VacationDay[], pool: PoolType, ctx: EditContext): VacationDay[] | null
```

- [ ] **Step 1: Write failing tests.**
  - Moving an edge out skips free days and takes the edge day's kind, or the first kind that can pay. Moving in removes one workday; the last day can't be removed.
  - It stops one workday before the neighbouring vacation, so the two don't merge.
  - It stops at the edge of the loaded months.
  - `cycleKind` goes normal, saved, extra and skips kinds that can't pay. It returns the draft unchanged when only one kind works.
  - `setAllKinds` is null when that kind can't pay for every day. Days already of that kind cost nothing extra.
- [ ] **Step 2:** Implement on top of `resolveVacationEdit`, so a step is allowed exactly when the server would accept it.
- [ ] **Step 3:** Build the dialog from the prototype's `edit()`: name (labelled), "Från" and "Till" with −/+, the days, kind tiles, "Ta bort", "Avbryt", "Spara". "Spara" with no changes just closes. All days get the name in the field; empty means unnamed.
- [ ] **Step 4:** Save and delete through `run(saveVacationAction)`, with undo that swaps `expected` and `next`. Toasts: "Ändringarna är sparade.", "Sommar är borttagen."
- [ ] **Step 5:** Render tests, browser check, gate, commit.

## Part 5: Settings and setup

### Task 13: Settings dialog

**Files:** Create `src/components/settings-fields/{year,batches,workdays,half-days}-fields.tsx`, `src/lib/settings-draft.ts` with test, `_components/settings-dialog.tsx` with test. Delete `settings-modal.tsx`, `_components/settings/`, `ui/{date-picker,calendar,stepper,form-card}.tsx`, `lib/range-label.ts`, and `react-day-picker` and `date-fns` from `package.json` if nothing else uses them.

**Produces:** four field components, each `({ draft: SettingsInput, onChange(next: SettingsInput), lowest?, errors? })`; `draftFrom(settings, pools): SettingsInput`; `changeStart(draft, { day?, month? })`, which clamps the day to the month (29 allowed in February).

- [ ] **Step 1: Write failing tests:** `changeStart` from 31 January to April gives 30 April; the minus button on yearly days stops at `min(saved value, lowestAnnualDays)` and shows "Du har redan planerat 12 av dem."; the last workday can't be removed without "Välj minst en dag." and a disabled save; removing a batch with planned days shows the `checkSettings` text at that batch and keeps it; saved and extra can both be added; two unsaved new batches are kept apart.
- [ ] **Step 2:** Build the sections "Varje år", "Sparade och extra dagar", "Arbetsdagar", "Halvdagar" and "Aftnar" from the prototype's `sec*` functions, with their help texts. Exception for "Bara vissa dagar", which must match the rule: "Skärtorsdagen, valborg när den är en fredag, och före jul, nyår och midsommar." Batch expiry uses a native date input.
- [ ] **Step 3:** Saving calls `saveSettingsAction`, then `router.refresh()`, closes and shows "Inställningarna är sparade." An error with `batchId` shows at that batch, others above the buttons. Closing with unsaved changes asks "Vill du slänga ändringarna?" as today.
- [ ] **Step 4:** Browser check, gate, commit.

### Task 14: Setup

**Files:** Rewrite `src/app/onboarding/_components/wizard.tsx` and test. Create `src/lib/setup-copy.ts` with test. Delete all `step-*.tsx` and `ui/radio-cards.tsx`.

- [ ] **Step 1: Write failing tests:** "Du får 25 dagar om året."; "Du jobbar måndag till fredag.", "Du jobbar måndag, onsdag och fredag.", "Du jobbar måndag och tisdag."; "Du har 39 dagar att ta ut." Start values: 25 days, 1 January, Monday to Friday, no half-days, eves free.
- [ ] **Step 2:** Build three steps with the Task 13 fields. The heading is announced (`aria-live="polite"`) and gets focus on a new step. "Steg 1 av 3", "Tillbaka", "Fortsätt", last button "Visa mitt år". No banner.
- [ ] **Step 3:** A failed save keeps all answers and shows the message above the buttons. Browser check, gate, commit.

## Part 6: Public pages, name and icon

### Task 15: Login, sign-up, landing page, name and icon

**Files:** Modify `src/app/(auth)/**`, `src/app/_components/landing/**`, `src/app/page.tsx`, `src/app/icon.svg`, `src/app/layout.tsx`. Create `src/lib/example-year.ts` with test. Delete `src/components/auth/{auth-backdrop,auth-logo,auth-input}.tsx`, `landing/app-mockup.tsx`, `src/app/favicon.ico` (empty file).

- [ ] **Step 1: Write failing tests:** the example year contains all three kinds, a red day and a half-day, and its classification comes from `createDayClassifier`; no `.tsx` file under `src` shows the name "Semester" on its own (allowed: "Planera semester", "Semesterår" and other compounds).
- [ ] **Step 2:** Landing: banner with "Se hela årets ledighet på en gång." and "Kom igång", then `Months`, `Legend` and a static `VacationList` under "Ett exempel". Example days aren't focusable; the section has a text description for screen readers. Footer as today.
- [ ] **Step 3:** Login and sign-up: banner half with "Hur många dagar har du kvar?" and "När är du ledig nästa gång?", the same fields, actions and error texts as today.
- [ ] **Step 4:** Icon: palm in `#3B3000` on `#FFCE2B`. Description: "Se hela årets ledighet på en gång."
- [ ] **Step 5:** Browser check of all three pages, logged out. Gate. Commit.

## Part 7: Clean-up and release

### Task 16: Clean-up and documents

- [ ] **Step 1:** Remove the alias tokens from Task 7 and everything unused: `npx knip --no-progress` as a guide, confirmed with `grep` (class names are also built in `day-labels.ts`). Remove unused packages with `npm uninstall`.
- [ ] **Step 2:** Confirm there are no hits in `src` for `is_half_day`, `0.5` as a cost, `font-serif`, `Fraunces`, `bg-sunk`, `accent-ink`, `manual`.
- [ ] **Step 3:** Rewrite `DESIGN.md` from the finished CSS. Update `PRODUCT.md`, `README.md` and `CLAUDE.md`: name, cost model, marks, eves, code map, components, actions.
- [ ] **Step 4:** Delete `src/app/dev-preview`. Gate. Commit.

### Task 17: Full check and release

Needs a database that isn't the live one. The owner either creates a Neon branch and gives its address in a local `.env.local`, or says yes to having the branch created.

- [ ] **Step 1:** On the branch: note the balances of the existing account, run the migration twice, and check that the second run changes nothing, that planned half-days have marks, and that the eves are free.
- [ ] **Step 2:** Walk through with a new test account: sign-up, setup, first vacation, undo, edit in two tabs (the second is refused), delete and undo, half-day and workday marks, batches, yearly limit, start on 15 January and 1 April, other years, both themes, 1280px and 390px, keyboard only.
- [ ] **Step 3:** Compare the existing account's numbers before and after. Every difference must be explained by half-days now costing 1. Give the owner the list.
- [ ] **Step 4:** Review the whole branch against the spec, fix what's found, run the gate.
- [ ] **Step 5:** Hand over for release. Order: the owner runs the migration on the live database, then the new version goes out. Going back is safe: the old version still works on the migrated database.
- [ ] **Later, separate:** drop `planned_days.is_half_day` when the new version has run without problems. Google-only login.
