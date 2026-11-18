# Plan vacation modal and settings modal redesign

Date: 2026-11-18. Follows the day popover redesign (already built: `day-editor.tsx`, `pool-picker.tsx`, popover caret). Approved mockups are in `.superpowers/brainstorm/49311-1795034310/content/` (`modals-directions.html`, `modals-round2.html`, `modals-round3.html`; round 3 supersedes where they differ). `.superpowers/` is git-ignored; the decisions below are the durable record.

## Intent

The two modals still look like the pre-redesign app: a sans 26px title, boxes nested inside boxes, a tinted panel inside a tinted panel, pool choices as stacked checkbox rows, a cost summary hidden in small grey text. The day popover now sets the visual language (serif title, pool colors on dots, tiles instead of boxed rows, one accent on the one primary action). Bring both modals to it, and make the plan modal show what a range costs before the user commits.

## Goals

- Plan modal: show the consequence of the chosen dates (days charged, days left after) as the most prominent thing under the date field; make "not enough days" impossible to overlook.
- Settings modal: one fixed-height modal with three sections (tabs) instead of one long scroll, wide enough that the sidebar and content both breathe.
- Half-day rule choice becomes understandable at a glance, with a worked example.
- Consistent look with the day popover: pool tiles with grid colors, serif titles, neutral forms, accent only for the primary action and selection.

## Non-goals

- No change to what is saved or how: server actions (`planRangeAction`, `saveSettingsAction`), validation, pool allocation order (stored, normal, extra), cost model, draft logic (`pool-draft.ts`), blocked-pool handling. Only presentation, layout and the client-side wiring described below.
- The date-range input stays a popover calendar (`DateRangePicker`); it is restyled, not replaced.
- No new settings, no new fields, no i18n.

## Anti-goals

- No red anywhere; every warning and error uses `--warn`.
- No tinted fill inside a tinted surface. Forms inside modals are plain `--surface` cards.
- Do not make unrelated users of `Dialog`, `Stepper`, `DatePicker`, `Switch`, `RadioCards` look or behave differently unless the change is the shared restyle named below.

## Constraints

- Tokens only (both themes), tabular numerals, Swedish copy, accessible names on every switch / radio group / stepper / date picker / tab.
- `rounded-{xs,sm,md,lg,xl}` are 6/8/12/16/22px in this theme (see `tasks/lessons.md`); choose classes from the px value in the mockup.
- Client components must not import db-touching modules.
- `npx tsc --noEmit && npm test` and `npm run build` must pass; lint stays clean.

## Approaches considered

| | Plan modal | Settings modal |
|---|---|---|
| A | **P1: result strip under the dates, tiles, dynamic button. Chosen.** | S1: one scroll with label/control rows and sticky footer. Rejected: still long, errors scroll out of view. |
| B | P2: inline calendar + side summary, ~760px. Rejected: much bigger build (replaces the picker), not needed to reach the goal. | **S2: sidebar sections in a fixed-height modal. Chosen.** Cost: you cannot see everything at once; mitigated by an error dot on the nav item. Draft state already lives in one component (`SettingsForm`), so tabs do not change the logic. |

## Design

### Shared

- `DialogContent` title becomes serif (Fraunces, 30px, light weight, `tracking-[-0.025em]`), eyebrow unchanged. This restyles every dialog that uses it; confirm there are no others than these two (`grep DialogContent`).
- Neutral form card (used for add/edit extra days): `--surface`, 1px `--hairline-strong`, `rounded-[14px]`, 16px padding, `shadow-sh-1`, small semibold heading, the accent only on the primary button.
- Pool tiles: reuse the visual from `pool-picker.tsx` (color dot, name, large tabular number). The plan modal's tiles are multi-select with a checkbox in the corner and keep the existing `role="checkbox"` semantics, "last selected pool cannot be deselected" rule and hints ("Finns inte", "Inga dagar kvar").

### Plan vacation modal (`plan-vacation-modal.tsx`, width 520)

Order top to bottom:
1. Eyebrow "Planera semester", serif title "Lägg till ett datumintervall", description "Helger och röda dagar räknas inte. Högst 366 dagar." (use `MAX_RANGE_DAYS`).
2. **Datum**: the range field (44px high, calendar icon, shows range and total calendar days, "Välj datum" when empty). The popover calendar already has the accent range styling (`calendar.tsx`); the new part is a small dot on already-planned days (optional `markedDates` prop).
3. **Result strip** (neutral sunk background, two stats): "N dagar dras" (+ "M redan planerade" when > 0) and "K kvar efter" ("i valda pooler"). Placeholders (–) while no range. When the range is outside the balance window the second stat is "–" with the text "Saldot gäller {start} – {slut}. Kontrolleras när du sparar." Overdraw: the second stat is negative and ochre and the strip gets an ochre outline.
4. **Overdraw / too-long alert**, directly under the strip: bordered `--warn` alert with icon, bold headline "Inte tillräckligt med dagar", sentence "Du behöver X men det finns bara Y kvar i {valda pooler}." plus " Välj kortare period eller lägg till Extra." only when an extra pool exists, is not already selected and has days left (tightened after review so the hint is never a dead end). Too-long range uses the same alert component with its existing text. The save button is disabled in both.
5. **Dra från**: tiles (stored, normal, extra order as today) and the note "Dras i ordning: Sparade, sedan Normal." generated from the selected pools in `PRIORITY_ORDER`.
6. **Etikett (valfritt)** input (max 60).
7. Server/network error text (existing `SAVE_FAILED` and server messages) directly above the footer, `--warn`, `role="alert"`.
8. Footer: ghost "Avbryt", primary pill "Planera {N} dagar" (N = `formatDays(newCost)`; "Planera" with no count when there is no valid range). While saving: "Sparar…" and the form is disabled.

Behavior, validation, `onSaved` contract, state reset on close are unchanged. Mobile (360px): stays a centered dialog with the existing 1rem margins; the description line is hidden below 400px.

### Settings modal (`settings-modal.tsx`, `settings/*`)

Layout: fixed height (about 640px, capped by `100dvh - 2rem`), width 800px, `max-w` as the dialog already has. Left sidebar 230px (sunk background, eyebrow "Inställningar", serif title "Inställningar" (the only heading; also the accessible name), three nav items), right content with 32/36px padding, scrolling inside if a tab is taller than the viewport, footer pinned at the bottom of the content column.

Sections (nav items): **Semesterår**, **Regler**, **Sparade & extra** (with a count badge of stored+extra pools). Implement as a vertical tablist (`role="tablist"`, `aria-orientation="vertical"`, arrow-key navigation, `role="tabpanel"` with `aria-labelledby`). All three panels share the existing `SettingsForm` state, so switching tabs never loses edits; unselected panels can unmount since state is in the parent.

- **Semesterår**: serif section heading + one-line description; row "Semesterdagar per år" (stepper) with the existing "Att minska detta kan påverka redan planerade dagar" warning under it in ochre; row "Startdatum" (date picker, no year) with "När nya dagar tillkommer".
- **Regler**:
  - "Halvdagar" switch row ("Räkna vissa dagar som 0,5 semesterdag").
  - When on, three option cards (radio group, same arrow-key behavior as `RadioCards`; build a new `HalfDayRuleCards` in `settings/` and leave `RadioCards` alone, the onboarding wizard (`step-half-day.tsx`) also uses it). Selected card: 1.5px accent border, filled radio, no fill; it expands to show the full explanation (existing `HALF_DAY_RULE_OPTIONS[].description`) and a worked example strip built from grid cells (half-day split, red-day hatch). Unselected cards show a one-line summary: before_all "Dagen före varje röd dag."; before_select "Julafton, nyårsafton och midsommarafton m.fl."; manual "Du markerar halvdagar själv." Examples: before_all, Tue 12 / Wed 13 half / Thu 14 hatch, "Onsdag blir halvdag (0,5) eftersom torsdag är Kristi himmelsfärdsdag."; before_select, Thu 18 / Fri 19 half / Sat 20 hatch, "Midsommarafton är en halvdag. Samma sak gäller julafton och nyårsafton."; manual, no strip, text "Öppna en dag i planeringen och slå på Halvdag när du vill dra 0,5 dag."
  - "Aftnar är hela lediga dagar" switch row (only when half-days are on, as today).
  - "Arbetsdagar": seven round weekday chips (`aria-pressed`), replacing the checkbox-in-pill buttons.
- **Sparade & extra**: heading and description; "Sparade" list, "Extra" list, each pool a row (pool-colored dot, name/days, expiry line, ochre when `expiresSoon`, edit and delete icon buttons). Editing expands the row into the neutral form card; "Klart" keeps the change in the draft as today. "Lägg till extra dagar" is a dashed outlined button that opens the neutral form card ("Nya extra dagar", etikett, dagar stepper, utgår optional, "Avbryt", "Lägg till"). New unsaved batches keep the "ny" badge.
- **Blocked delete notice** (`BlockedPoolsNotice`) shows at the top of the "Sparade & extra" panel and switches to that tab when it appears; text unchanged.
- **Error markers**: an ochre dot on a nav item when its tab owns an error: startdatum missing (and annual days) → Semesterår; no working day → Regler; pool field problems and blocked pools → Sparade & extra. Only errors the client detects itself get a tab: the checks already in `handleSave` (startdatum, working days, `validatePoolsDraft`) and `blockedPools`. On such an error the modal switches to the first tab that has one and shows the message at the top of that panel. The server returns only a plain `{ error: string }` (no field key), and the server contract is not changing, so any server error without `blockedPools` (including "kan inte minskas till…" and `SAVE_FAILED`) is shown in the footer next to the buttons, with no tab switch and no dot.
- **Footer**: "Avbryt", primary "Spara ändringar" ("Sparar…" while pending). Left of the buttons a quiet "Du har osparade ändringar" when the form differs from `snapshot`/`pools` (needs a small pure `isDirty` helper with tests); "Ingenting sparades" after a blocked save.
- **Mobile (< 640px)**: the sidebar becomes a segmented control under the title (same look as the year toggle), error dot on its segment; content scrolls, footer pinned, full-width primary button.

## Settled after the builder check

- **"K kvar efter" and the overdraw check keep today's logic** (`plan-vacation-modal.tsx`): remaining = sum of the selected pools' totals minus `newCost`, checked in the browser only when the whole range is inside `balanceWindow`; otherwise the server decides. No per-date pool eligibility on the client.
- **Outside the balance window the save button stays enabled** (as today, `canConfirm` does not look at the window). Label stays "Planera {N} dagar"; the second stat shows the "Kontrolleras när du sparar" text.
- **Settings modal always opens on Semesterår** and starts from the props each time (the form body only exists while open). A failed save keeps the draft and the current tab, except for the tab switch above. It has only one entry point (the header), so no deep links.
- **Settings modal on mobile** keeps the centered dialog with 1rem margins, height capped at `100dvh - 2rem`; only the sidebar changes to the segmented control.
- **Number formatting**: use `formatDays` (decimal comma) and `dayWord` for every count: "Planera 1 dag", "Planera 0,5 dagar", "1 dag dras", "13 dagar dras".
- **`isDirty`** is a deep compare of the draft against `snapshot` and `pools`; an edit reverted by hand counts as clean, and a failed save leaves it dirty.

## Decided by me (not from you, please check)

Copy lines for unselected half-day cards, the alert's "Välj kortare period eller lägg till Extra" (only when an extra pool exists), the button text "Planera {N} dagar", hiding the plan modal description under 400px, the "Du har osparade ändringar" indicator, the error-dot-to-tab mapping, switching to the first error tab on a failed save.

## Left to the builder

Icons, exact spacing, animation (keep it subtle; tab content cross-fade at most; honor `prefers-reduced-motion`), component file split, how the alert component is shared, whether the dialog gets a new layout prop or the settings modal composes `DialogPopup` directly, and test structure beyond: pure-function tests for `isDirty`, error-to-tab mapping, the "dras i ordning" note and the button label; keep existing tests green.

## Verification

Types, lint, tests, build. Visual check in the browser needs a signed-in session, so the user verifies the visuals; the builder compares computed radii/colors against the mockups where possible and lists anything not verified.


## Amendment (2026-11-18, after seeing it built)

- The sidebar title "Din semesterprofil" and its eyebrow are gone; "Inställningar" is the single heading and the dialog's accessible name.
- Rows had too much space between label and control because the cards forced a ~600px column. The modal is now 800px (content column ~490px, controls stay aligned at the modal's right edge), and the half-day example sentence sits under the example cells instead of beside them so the card fits that column.
- Tightened further to 760px (sidebar 220px, 32px side padding, content column about 465px).
- Fixed height removed: the modal now grows with the active tab (capped at `100dvh - 2rem`, where the panel scrolls). Trade-off: the modal's height changes a little between tabs. This supersedes the "fixed height" wording above.
- Minimum height `min(560px, 100dvh - 2rem)` so the short tabs do not make the modal jump. The `min()` keeps it from exceeding the viewport on small screens.
- Superseded the minimum height: the three panels are stacked in one grid cell (inactive ones `invisible`, which keeps their height and removes them from focus and the accessibility tree), so the modal is exactly as tall as its tallest tab at any moment, including a long pools list. On a screen too short for that, the panel area scrolls, and a short tab then has blank scroll space below it.
