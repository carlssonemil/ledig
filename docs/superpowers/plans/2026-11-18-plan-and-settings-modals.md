# Plan and Settings Modals Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the plan-vacation and settings modals to match the new day popover, show a range's cost up front, and turn settings into a three-section sidebar modal.

**Architecture:** Presentation-only change. New small pure modules (copy/label helpers, settings validation/dirty/tab helpers) carry the logic and the tests; shared primitives (`Alert`, `FormCard`, serif/bare `DialogContent`) carry the look; the two modals are rebuilt from them. Server actions, cost model, allocation order and draft logic stay untouched.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 (project radius tokens), `@base-ui/react`, react-day-picker, date-fns (sv), vitest (`renderToString` smoke tests; no testing-library, no DOM).

**Spec:** `docs/superpowers/specs/2026-11-18-plan-and-settings-modals-design.md` (read it first; mockups in `.superpowers/brainstorm/49311-1795034310/content/modals-round3.html` win over earlier rounds). Existing code to read before each task is named in the task.

## Global Constraints

- Tokens only (`bg-surface`, `text-ink`, `text-warn`, `bg-accent-soft`, …); both themes; no `bg-white`/`text-white`/hex, **no red** (errors use `--warn`).
- `rounded-{xs,sm,md,lg,xl}` = 6/8/12/16/22px here. Pick by px value: 12px = `rounded-md`, 14px = `rounded-[14px]`, 22px = `rounded-xl` (see `tasks/lessons.md`).
- All counts via `formatDays` (decimal comma) and `dayWord` from `@/lib/planning-view`; tabular numerals.
- All copy Swedish; exact strings below are from the spec.
- Every switch, radio group, stepper, date picker, tab and chip needs an accessible name.
- Client components must not import `db.ts`-touching modules (`day-calendar`, `holidays`, `pool-balance`, `year-view`).
- Do not change `src/actions/*`, `src/lib/allocation`, `pool-draft.ts` behavior, or `RadioCards` (onboarding uses it).
- Verification command after every task: `npx tsc --noEmit && npm run lint && npm test`.
- **Do not `git commit` or push** until the user asks (repo rule). Leave work in the tree.
- Playwright is not installed; the UI cannot be viewed signed-out. Do not log in with the user's account. Visual verification is the user's.

## Review Focus

1. Only `from` picked, or `to < from`: strip shows placeholders (–), label is "Planera", no `NaN`. (Task 5)
2. Every chargeable day already planned (`newCost` 0): strip reads "0 dagar dras" with "N redan planerade", button label is "Planera", save stays allowed as today. (Tasks 2, 5)
3. Fractional costs: `0,5` → "Planera 0,5 dagar", `1` → "Planera 1 dag", `13,5` → "Planera 13,5 dagar". (Task 2)
4. Settings dirty check: an edit reverted by hand is clean; a blank label equals `null`; removing then restoring nothing else is clean. (Task 3)
5. Errors on several tabs: the first in nav order (Semesterår, Regler, Sparade & extra) wins; the draft is kept after a failed save. (Tasks 3, 6)

---

### Task 1: Shared primitives (serif dialog title, bare dialog, Alert, FormCard)

**Files:**
- Modify: `src/components/ui/dialog.tsx`
- Create: `src/components/ui/alert.tsx`, `src/components/ui/form-card.tsx`
- Test: `src/components/ui/primitives.test.tsx`

**Interfaces:**
- Produces: `Alert({ title, children, className }: { title: string; children?: ReactNode; className?: string })`: renders `<div role="alert" data-slot="alert">` with a warning icon, bold `title`, then `children` in `text-ink`. Bordered `border-warn/45`, background `color-mix(in srgb, var(--warn) 11%, var(--surface))` (use an arbitrary-value class), `rounded-md`, `text-warn` for icon and title.
- Produces: `FormCard({ title?, children, className })`: `<div data-slot="form-card">`, `bg-surface border border-hairline-strong rounded-[14px] p-4 shadow-sh-1`, optional `<h4 className="mb-3 text-[13px] font-semibold text-ink">`.
- Produces: `DialogContent` gains `bare?: boolean`. When `bare`, it renders Portal + Backdrop + Popup (class `p-0`) + `DialogClose` + children only (no header block); the consumer renders `DialogTitle`/`DialogDescription` itself. Export `DialogTitle` and `DialogDescription` (currently module-private). Default (non-bare) title becomes `font-serif text-[30px] font-normal leading-[1.1] tracking-[-0.025em]`; `title` stays required for non-bare.

- [ ] **Step 1: Write failing tests** in `primitives.test.tsx` (`renderToString`): `Alert` output contains `role="alert"`, the title and the children text and no `red`; `FormCard` output contains `data-slot="form-card"`, the optional title, and does not contain `accent-soft`.
- [ ] **Step 2: Run** `npx vitest run src/components/ui/primitives.test.tsx` → FAIL (modules missing).
- [ ] **Step 3: Implement** the two components and the dialog changes as specified. Use `lucide-react` `TriangleAlert` for the Alert icon (`aria-hidden`).
- [ ] **Step 4: Run** the new test (PASS), then the full verification command.

### Task 2: Plan-modal copy helpers (pure)

**Files:**
- Create: `src/app/planning/_components/plan-summary.ts`
- Test: `src/app/planning/_components/plan-summary.test.ts`

**Interfaces:**
- Consumes: `formatDays`, `dayWord` (`@/lib/planning-view`), `POOL_LABELS` (`@/lib/planning-utils`), `PoolType` (`./heatmap-context`).
- Produces (all exported from `plan-summary.ts`):
  - `countLabel(n: number): string` → `` `${formatDays(n)} ${dayWord(n)}` ``.
  - `planButtonLabel(newCost: number, hasValidRange: boolean): string` → `"Planera"` when no valid range or `newCost <= 0`, else `` `Planera ${countLabel(newCost)}` ``.
  - `deductionNote(selected: PoolType[]): string`. Orders by `stored, normal, extra` regardless of input order. One pool: `"Dras från Sparade."`. Two: `"Dras i ordning: Sparade, sedan Normal."`. Three: `"Dras i ordning: Sparade, sedan Normal, sedan Extra."`.
  - `overdrawText(needed: number, available: number, selected: PoolType[], extraHint: boolean): string` → `` `Du behöver ${formatDays(needed)} men det finns bara ${formatDays(available)} kvar i ${names}.` `` where `names` joins pool labels in order with ", " and a final " och " (`"Sparade och Normal"`, `"Sparade, Normal och Extra"`, `"Normal"`); when `extraHint` append `" Välj kortare period eller lägg till Extra."`.

- [ ] **Step 1: Write failing tests** with these exact assertions: `planButtonLabel(13,true)==="Planera 13 dagar"`, `(1,true)==="Planera 1 dag"`, `(0.5,true)==="Planera 0,5 dagar"`, `(13.5,true)==="Planera 13,5 dagar"`, `(0,true)==="Planera"`, `(5,false)==="Planera"`; `deductionNote(["normal","stored"])==="Dras i ordning: Sparade, sedan Normal."`, `deductionNote(["normal"])==="Dras från Normal."`; `overdrawText(41,30,["normal","stored"],true)` equals `"Du behöver 41 men det finns bara 30 kvar i Sparade och Normal. Välj kortare period eller lägg till Extra."` and with `false` has no second sentence.
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/plan-summary.test.ts` → FAIL.
- [ ] **Step 3: Implement** the four functions.
- [ ] **Step 4: Run** the test (PASS) and the full verification command.

### Task 3: Settings pure helpers (tabs, validation, dirty check)

**Files:**
- Create: `src/app/planning/_components/settings/settings-types.ts` (move `SettingsSnapshot` here), `src/app/planning/_components/settings/settings-state.ts`
- Modify: `src/app/planning/_components/settings-modal.tsx` (import the type and `export type { SettingsSnapshot } from "./settings/settings-types"` so `dashboard-client.tsx` keeps working)
- Test: `src/app/planning/_components/settings/settings-state.test.ts`

**Interfaces:**
- Consumes: `PoolsDraft`, `validatePoolsDraft` (`./pool-draft`), `PoolEntry` (`@/actions/settings`), `accrualToIso` (`@/lib/planner-constants`), `HalfDayRule`.
- Produces from `settings-state.ts`:
  - `type SettingsTab = "year" | "rules" | "pools"`; `const SETTINGS_TABS: ReadonlyArray<{ id: SettingsTab; label: string }>` = `year "Semesterår"`, `rules "Regler"`, `pools "Sparade & extra"` (this order).
  - `type SettingsProblem = { tab: SettingsTab; message: string }`.
  - `validateSettingsDraft(v: { accrualDate: string | null; workingDays: number[]; draft: PoolsDraft }): SettingsProblem | null`. Check order = tab order: no `accrualDate` → `{tab:"year", message:"Välj ett startdatum för semesteråret."}`; empty `workingDays` → `{tab:"rules", message:"Välj minst en arbetsdag."}`; `validatePoolsDraft(draft)` message → `{tab:"pools", …}`.
  - `type SettingsValues = { annualDays: number; accrualDate: string | null; workingDays: number[]; halfDaysEnabled: boolean; halfDayRule: HalfDayRule; evesAreFullDaysOff: boolean; draft: PoolsDraft }`.
  - `isDirty(current: SettingsValues, snapshot: SettingsSnapshot, pools: PoolEntry[]): boolean`. Deep compare: working days as sets; `accrualDate` vs `accrualToIso(snapshot.accrualDay, snapshot.accrualMonth)`; draft is dirty if `deletedIds` or `newBatches` non-empty or any draft pool differs from the original with the same id in `dayCount`, `expiryDate` or label (`label?.trim() || null`).
  - `nextTab(current: SettingsTab, key: string): SettingsTab` for `ArrowDown/ArrowRight` (next, wraps), `ArrowUp/ArrowLeft` (previous, wraps), `Home`, `End`; any other key returns `current`.

- [ ] **Step 1: Write failing tests.** `validateSettingsDraft`: null accrual + empty working days → tab `"year"`; valid accrual + empty working days → `"rules"` with message `"Välj minst en arbetsdag."`; valid both + a pool draft with an extra pool with blank label → tab `"pools"` and message starting with the pool's display name; all valid → `null`. `isDirty`: unchanged values → false; `annualDays` +1 → true; working days same set in different order → false; pool `dayCount` changed then set back → false; label `"  "` vs original `null` → false; a `newBatches` entry → true; `deletedIds` entry → true. `nextTab("pools","ArrowDown")==="year"`, `nextTab("year","ArrowUp")==="pools"`, `nextTab("rules","Home")==="year"`, `nextTab("rules","End")==="pools"`, `nextTab("rules","x")==="rules"`. Build fixtures from `initialPoolsDraft` and a literal `SettingsSnapshot`.
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/settings/settings-state.test.ts` → FAIL.
- [ ] **Step 3: Implement** types and functions; move the type; keep `settings-modal.tsx` compiling.
- [ ] **Step 4: Run** test (PASS) and the full verification command.

### Task 4: Range field (label, hint, planned-day dots)

**Files:**
- Create: `src/lib/range-label.ts`, `src/lib/range-label.test.ts`
- Modify: `src/components/ui/date-picker.tsx`, `src/components/ui/calendar.tsx` only if the dot needs a class there

**Interfaces:**
- Produces: `formatRangeLabel(from: string, to: string | null): string` (date-fns, `sv` locale): same year → `"6 juli – 24 juli 2026"`; different years → `"28 december 2026 – 4 januari 2027"`; `to` null → `"6 juli – …"`.
- `DateRangePicker` gains `markedDates?: readonly string[]` (ISO dates, rendered as a 4px accent-ink dot under the day number via a react-day-picker `modifiers`/`modifiersClassNames` entry named `marked`), `hint?: string` (right-aligned muted 12px text inside the trigger, e.g. "19 dagar"), and `size?: "default" | "field"` (`"field"` = trigger `h-11 text-[15px]`). Trigger text uses `formatRangeLabel`; the `aria-label` composition (`"{label}: {text}"`) is unchanged. `DatePicker` and the single-date flows are untouched.

- [ ] **Step 1: Write failing tests** for `formatRangeLabel` with the three cases above.
- [ ] **Step 2: Run** `npx vitest run src/lib/range-label.test.ts` → FAIL.
- [ ] **Step 3: Implement** `formatRangeLabel`, then the `DateRangePicker` props.
- [ ] **Step 4: Run** test (PASS) and the full verification command.

### Task 5: Plan vacation modal

**Files:**
- Create: `src/app/planning/_components/range-result.tsx`, `src/app/planning/_components/plan-pool-tiles.tsx`
- Modify: `src/app/planning/_components/plan-vacation-modal.tsx`
- Test: `src/app/planning/_components/plan-modal-parts.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`Alert`), Task 2 (`countLabel`, `planButtonLabel`, `deductionNote`, `overdrawText`), Task 4 (`DateRangePicker` props), existing `previewRange`, `PoolBreakdown`, `PoolType`, `POOL_LABELS`.
- Produces: `RangeResult(props: { status: "empty" | "ok" | "outside" | "overdraw"; newCost: number; alreadyPlanned: number; remainingAfter: number | null; windowText?: string })`. Two stats in a neutral sunk strip (`bg-bg-sunk rounded-[14px]`, divider between): left big number `formatDays(newCost)` with small text `"{dag|dagar} dras"` (use `dayWord`) plus `"(N redan planerade)"` when `alreadyPlanned > 0`; right big `formatDays(remainingAfter)` with `"kvar efter"` / `"i valda pooler"`. `empty`: both numbers `–`, muted, texts "Välj ett intervall" / "för att se vad det kostar". `outside`: right number `–`, text `windowText` (`"Saldot gäller {start} – {slut}. Kontrolleras när du sparar."`, built by the modal with `formatDateList`). `overdraw`: right number is `text-warn` and the strip gets a `ring-1 ring-warn/45`.
- Produces: `PlanPoolTiles(props: { selected: PoolType[]; usable: PoolType[]; available: PoolType[]; breakdown: PoolBreakdown; onToggle: (p: PoolType) => void })`: three-column tiles, multi-select, `role="checkbox"` + `aria-checked`, same visual as `pool-picker.tsx` (color dot via `var(--cell-*)`, name, big number) plus a corner check box when selected; keeps today's rules: unusable pool disabled with hint ("Finns inte" / "Inga dagar kvar") as `title` and `aria-label`, the last selected pool cannot be deselected (`aria-disabled`).
- Modal layout and copy exactly as the spec's "Plan vacation modal" section: eyebrow/title/description (`MAX_RANGE_DAYS` in the description), `DateRangePicker size="field"` with `hint` = `countLabel`-free calendar days text (`"{n} dagar"`, only when valid) and `markedDates={plannedDates}`, `RangeResult`, the `Alert` (title "Inte tillräckligt med dagar" with `overdrawText(...)`, or the existing too-long text with title "Intervallet är för långt") placed directly under the strip, tiles + `deductionNote`, "Etikett (valfritt)" input (`maxLength={60}`), server error `<p role="alert">` above the footer, footer ghost "Avbryt" + primary pill `planButtonLabel(preview.newCost, preview.chargeableDays > 0)`; "Sparar…" while pending. Status mapping: no valid range → `empty`; `outsideWindow` → `outside`; `isOverdraw` → `overdraw`; else `ok`. `extraHint` = `poolTypesAvailable.includes("extra") && !selectedPools.includes("extra") && poolBreakdown.extra > 0`. Description hidden below 400px (`max-[400px]:hidden`). All state/handlers/props of `PlanVacationModal` stay as they are.

- [ ] **Step 1: Write failing tests** (`renderToString`, strip `<!-- -->`): `RangeResult` `empty` → contains "Välj ett intervall" and no `NaN`; `ok` with `newCost` 13, `alreadyPlanned` 2, `remainingAfter` 17 → contains "13", "dagar dras", "2 redan planerade", "17", "kvar efter"; `newCost` 1 → "dag dras"; `newCost` 0 with `alreadyPlanned` 3 → "0" and "3 redan planerade"; `overdraw` → contains `text-warn`; `outside` → contains the passed `windowText`. `PlanPoolTiles` with `usable=["stored","normal"]`, `available` all three, `selected=["stored","normal"]` → two `aria-checked="true"`, the Extra tile `disabled` and containing "Inga dagar kvar"; with `selected=["normal"]` the Normal tile has `aria-disabled="true"` (last one) while there are 2 usable.
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/plan-modal-parts.test.tsx` → FAIL.
- [ ] **Step 3: Implement** `RangeResult`, `PlanPoolTiles`, then rewrite the body of `PlanVacationModal` using them.
- [ ] **Step 4: Run** the test (PASS), then the full verification command.

### Task 6: Settings shell (sidebar tabs, footer, error wiring)

**Files:**
- Create: `src/app/planning/_components/settings/settings-nav.tsx`
- Modify: `src/app/planning/_components/settings-modal.tsx`
- Test: `src/app/planning/_components/settings/settings-nav.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`DialogContent bare`, `DialogTitle`, `DialogDescription`), Task 3 (`SETTINGS_TABS`, `nextTab`, `validateSettingsDraft`, `isDirty`, `SettingsTab`).
- Produces: `SettingsNav(props: { tab: SettingsTab; onTabChange: (t: SettingsTab) => void; errorTabs: ReadonlySet<SettingsTab>; poolCount: number })`. One `role="tablist"` element (`aria-orientation="vertical"` at `sm:`), each item `role="tab"` with `id="settings-tab-{id}"`, `aria-selected`, `aria-controls="settings-panel-{id}"`, roving `tabIndex`, arrow/Home/End via `nextTab` (focuses the new tab). Responsive: below 640px a segmented control (pill track `bg-hairline`, active `bg-surface shadow-sh-1`); from `sm` a vertical sidebar list. Ochre dot (`aria-label="Fel"`) on tabs in `errorTabs`; count badge `poolCount` on the pools tab.
- `SettingsModal`: `DialogContent bare` with `className="h-[640px] max-h-[calc(100dvh-2rem)] w-[900px] max-w-[calc(100vw-2rem)] overflow-hidden"`; left `SettingsNav` column (230px, `bg-bg-sunk`, `rounded-l-xl`, eyebrow "Inställningar", `DialogTitle` "Din semesterprofil" in serif 24px; on mobile it is a header above the segmented control), right column with the active panel (`role="tabpanel"`, `id="settings-panel-{tab}"`, `aria-labelledby`, `overflow-y-auto`) and a pinned footer. `SettingsForm` keeps all state, now plus `tab` (initial `"year"`) and `errorTabs`. Panels initially render the existing section components unchanged (Tasks 7 and 8 restyle them): `year` → `AllocationSection`, `rules` → `RulesSection`, `pools` → `PoolsSection`.
- `handleSave`: replace the three inline checks with `validateSettingsDraft`; on a problem set `error`, `errorTabs = {problem.tab}`, switch to `problem.tab`; on `blockedPools` set `errorTabs = {"pools"}` and switch to `"pools"`; any other server error or catch → footer message only, no dot, no switch (server returns no field key). Clearing: `errorTabs` resets on the next `handleSave`. Panel-level message: render `error` at the top of the panel that owns the error; footer message when no tab owns it. `BlockedPoolsNotice` moves to the top of the pools panel. Footer: left `"Du har osparade ändringar"` while `isDirty(...)` (muted 12px) or `"Ingenting sparades"` while `blocked.length > 0`; right ghost "Avbryt" + pill "Spara ändringar" ("Sparar…" pending).

- [ ] **Step 1: Write failing tests** for `SettingsNav` (`renderToString`): renders three `role="tab"` with the three labels; the selected has `aria-selected="true"` and `tabindex="0"`, others `tabindex="-1"`; with `errorTabs={new Set(["rules"])}` exactly one element has `aria-label="Fel"`; `poolCount={3}` shows "3".
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/settings/settings-nav.test.tsx` → FAIL.
- [ ] **Step 3: Implement** `SettingsNav`, then restructure `SettingsModal`/`SettingsForm` as specified. Existing section components are rendered as they are.
- [ ] **Step 4: Run** the test (PASS), then the full verification command. Confirm `dashboard-client.tsx` still compiles (`SettingsSnapshot` import).

### Task 7: Semesterår and Regler panels

**Files:**
- Create: `src/app/planning/_components/settings/half-day-rule-cards.tsx`, `src/app/planning/_components/settings/weekday-chips.tsx`
- Modify: `src/app/planning/_components/settings/allocation-section.tsx`, `src/app/planning/_components/settings/rules-section.tsx`
- Test: `src/app/planning/_components/settings/rules-parts.test.tsx`

**Interfaces:**
- Consumes: `HALF_DAY_RULE_OPTIONS`, `WEEKDAYS` (`@/lib/planner-constants`), `HalfDayRule`, `Switch`.
- Produces: `HalfDayRuleCards(props: { value: HalfDayRule; onChange: (v: HalfDayRule) => void; "aria-labelledby"?: string; "aria-label"?: string })`: `role="radiogroup"`; one `role="radio"` card per option with the same keyboard model as `radio-cards.tsx` (arrow/Home/End, roving tabindex). Card visuals per spec: unselected = border `border-hairline`, title + one-line summary; selected = `border-[1.5px] border-accent`, filled radio, **no fill**, title + full `HALF_DAY_RULE_OPTIONS[].description` + example. Summaries (module constant): `before_all` "Dagen före varje röd dag."; `before_select` "Julafton, nyårsafton och midsommarafton m.fl."; `manual` "Du markerar halvdagar själv.". Examples (module constant): `before_all`: cells Tis 12 (plain), Ons 13 (half-day split), Tor 14 (holiday hatch), text "Onsdag blir halvdag (0,5) eftersom torsdag är Kristi himmelsfärdsdag."; `before_select`: Tor 18 (plain), Fre 19 (half), Lör 20 (hatch), text "Midsommarafton är en halvdag. Samma sak gäller julafton och nyårsafton."; `manual`: no cells, text "Öppna en dag i planeringen och slå på Halvdag när du vill dra 0,5 dag.". Example cells are 28px, `rounded-[5px]`, using `bg-[var(--cell-empty)]`, the split `linear-gradient(135deg, var(--cell-empty) 50%, var(--cell-normal) 50%)`, and the same hatch as `.mini-cell--holiday` in `globals.css` (reuse the CSS variables, do not copy hexes); weekday/date caption under each cell, 11px `text-ink-mute`.
- Produces: `WeekdayChips(props: { value: number[]; onToggle: (weekday: number) => void; "aria-labelledby"?: string })`: seven 38px round buttons in `WEEKDAYS` order showing one letter (M T O T F L S), `aria-pressed`, `aria-label` = full weekday name (Måndag, Tisdag, Onsdag, Torsdag, Fredag, Lördag, Söndag); active = `bg-ink text-bg`.
- `AllocationSection`: serif heading (`font-serif text-2xl`) + description, rows "Semesterdagar per år" (Stepper, with the existing ochre `annualDays < savedAnnualDays` warning under the label) and "Startdatum" ("När nya dagar tillkommer"; `DatePicker hideYear`), label left / control right, a hairline between rows.
- `RulesSection`: serif heading "Regler" + "Vad som räknas som halvdag och arbetsdag."; switch row "Halvdagar" ("Räkna vissa dagar som 0,5 semesterdag"); when on: `HalfDayRuleCards`, then switch row "Aftnar är hela lediga dagar" ("Julafton, nyårsafton och midsommarafton"); then "Arbetsdagar" with `WeekdayChips`. Props of both sections stay as they are. No nested tinted boxes.

- [ ] **Step 1: Write failing tests** (`renderToString`): `HalfDayRuleCards value="before_all"` → contains the full `before_all` description and "Onsdag blir halvdag", does not contain the full `before_select` description but contains its summary "Julafton, nyårsafton och midsommarafton m.fl."; exactly one `aria-checked="true"`; `value="manual"` → contains "Öppna en dag i planeringen". `WeekdayChips value=[1,2,3,4,5]` → seven `aria-pressed`, five `true`, contains `aria-label="Måndag"`. `RulesSection` with `halfDaysEnabled=false` → no `radiogroup`; with `true` → contains `radiogroup` and "Aftnar är hela lediga dagar".
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/settings/rules-parts.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the two components and restyle the two sections.
- [ ] **Step 4: Run** the test (PASS), then the full verification command.

### Task 8: Sparade & extra panel

**Files:**
- Modify: `src/app/planning/_components/settings/pools-section.tsx`, `src/app/planning/_components/settings/pool-edit-row.tsx`
- Test: `src/app/planning/_components/settings/pools-parts.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`FormCard`), existing `PoolEntry`, `PoolsDraft`, `poolDisplayName`, `expiresSoon`, `validatePoolFields`.
- Contract (props of `PoolsSection`, `PoolEditRow`, `NewBatchRow` stay as they are; behavior and callbacks unchanged):
  - `PoolsSection`: serif heading "Sparade och extra dagar" + "Dagar från tidigare år och extra dagar från din arbetsgivare."; label "Sparade" with its rows, label "Extra" with its rows then new batches; empty stored list shows "Inga sparade dagar".
  - Each pool is a bordered row (`rounded-md border border-hairline`): pool-color dot (`bg-[var(--cell-stored)]` / `bg-[var(--cell-extra)]`, `aria-hidden`), name/days, expiry line (existing `ExpiryLine`, ochre when `expiresSoon`), edit + delete icon buttons (existing accessible names). Editing swaps the row for a `FormCard` containing the existing fields (extra: etikett; both: dagar `Stepper`, utgår `DatePicker`) with "Avbryt" and "Klart" (primary, disabled while `problem`) at the bottom; the old tinted `bg-bg`/`bg-bg-sunk` panels and the check/X icon buttons in editing mode are gone.
  - "Lägg till extra dagar": dashed outlined button (`border border-dashed border-hairline-strong text-accent-ink`, plus icon); when open it becomes a `FormCard title="Nya extra dagar"` with the existing etikett / dagar / utgår (valfritt) fields and "Avbryt" + primary "Lägg till" (disabled while `addProblem`). New unsaved batches keep the "ny" badge.

- [ ] **Step 1: Write failing tests** (`renderToString`): `PoolEditRow` with `editing` true → contains `data-slot="form-card"` and does not contain `bg-bg-sunk`; with `editing` false → no `form-card`, contains `aria-label="Redigera …"` and `aria-label="Ta bort …"`; a pool with `expiryDate` within 30 days of today contains `text-warn`. `PoolsSection` → contains "Sparade", "Extra", the dashed add button text "Lägg till extra dagar" and, for a stored pool, `var(--cell-stored)`; for no stored pools, "Inga sparade dagar".
- [ ] **Step 2: Run** `npx vitest run src/app/planning/_components/settings/pools-parts.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the restyle in both files.
- [ ] **Step 4: Run** the test (PASS), then the full verification command.

### Task 9: Docs and final verification

**Files:**
- Modify: `DESIGN.md` (Components section: Dialog serif title and `bare`, Alert, FormCard, settings sidebar modal, plan modal result strip), `CLAUDE.md` (code map: `plan-summary`, `settings-state`; note `RadioCards` is onboarding-only now), `tasks/todo.md` (review section), `tasks/lessons.md` only if a correction happened.

- [ ] **Step 1:** `grep -rn "RadioCards\|DialogContent" src` and confirm no other consumer was affected (onboarding still compiles and its tests pass).
- [ ] **Step 2:** Run `npx tsc --noEmit && npm run lint && npm test && npm run build`; all must pass.
- [ ] **Step 3:** Update the docs listed above (facts only: what changed, where).
- [ ] **Step 4:** Report to the user what was **not** verified (no browser session): list the three things to look at: plan modal at 360px (no horizontal scroll), settings modal at 360px and 900px, dark theme of `Alert`, half-day example cells and `FormCard`. Do not commit.

---

## Self-review

- **Spec coverage:** shared primitives (T1); plan modal order, strip, alert, tiles, note, label, footer, statuses, mobile description (T2, T4, T5); settings layout, tabs a11y, sections, half-day cards, weekday chips, pools forms, blocked notice, error dots and tab switching, dirty line, mobile segmented control, footer text (T3, T6, T7, T8); settled-after-review items (window logic untouched in T5, first-tab default and reset in T6, formatting in T2, `isDirty` deep compare in T3). Verification and docs (T9).
- **Type consistency:** `SettingsTab`, `SETTINGS_TABS`, `SettingsValues` defined in T3 and used in T6; `PoolBreakdown`/`PoolType` from `heatmap-context`; `plan-summary` names identical in T2 and T5; `FormCard`/`Alert` defined in T1 and used in T5/T8.
- **Review Focus:** items 1–3 tested in T2/T5, 4–5 in T3 (and T6 wiring).
- **Proportion:** interface-level steps only; bodies are left to the implementer.
