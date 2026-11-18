# Planning page: year-only overview

Date: 2026-11-18. Status: draft for owner approval.

## Intent

The `/planning` page gives the focused month too much weight. The owner's real use is a yearly overview of planned vacations. So: remove the month section and make the year itself the calendar. Keep the top summary ("Du har x lediga dagar kvar"), which the owner likes.

Success: one glance at `/planning` shows what is planned across the year, where the breaks are and how long they are, and any day can still be planned or edited in one click, with no month navigation.

## Goals

- The 12 months are the only calendar on the page. No focused month, no month stepping.
- A year timeline ("ribbon") in the summary band shows breaks as labelled segments across the year, with an "Idag" marker.
- Day cells are small (20 px) and carry no digits. The date and state appear in a tooltip (hover/focus) and in the day editor's title.
- Months are packed tightly. Six months per row on wide screens.
- Everything that works today keeps working: single-day planning, range planning, pool choice, half-days, holidays, settings, Semesterår/Kalenderår view, year navigation, balance refresh after mutations, optimistic updates with per-date rollback.

## Non-goals

- No change to planning rules, pool logic, server actions, db schema or validation.
- No new views (no list/table view, no export).
- No click behaviour on the timeline (nothing to jump to).
- No tablet-specific third layout beyond the responsive column rule below.

## Anti-goals

- Becoming harder to use: day planning must not need more clicks than today, and keyboard and screen-reader users must still reach every plannable day.
- Card chrome, new colours or new shadow tiers (see `DESIGN.md`: no cards, one accent, warn only for errors, tokens only).
- Layout shift when data loads or the editor opens.

## Constraints

- Follow `CLAUDE.md` and `DESIGN.md`: Swedish copy, Europe/Stockholm "today", tokens not raw colours, tabular numerals, no red, `prefers-reduced-motion` respected, lint clean (no disabling React-compiler-era rules), client components must not import db-touching modules.
- The planner's data flow stays as is: `usePlanner` (dayMap, balance, mutation queue) and `useYearWindow` (year/view/URL/loading). Year changes still fetch via `fetchYearDataAction` and swap in after the slide animation.
- Done means: `npx tsc --noEmit && npm test && npm run lint && npm run build` pass, and the page is checked visually in a browser (desktop 1536, laptop 1280, phone 390) in both themes.

## Approaches considered

1. **Large year grid (4×3, with digits) + break list.** Familiar and easy to click, but big cells waste space for a year overview.
2. **One row per month (days 1–31 across).** Best at showing break lengths as unbroken stripes, but small cells, no weekday alignment, and a different mental model from the landing page.
3. **Compact 6×2 (as on the landing page) + timeline.** Quickest glance, least detail.
4. **Chosen: A+C hybrid.** A year timeline in the summary band, then a dense month grid (20 px cells, no digits, date in tooltip) with the break list in a right-hand column. It keeps the landing page's look and the 3 rows of detail only where the screen allows. The owner picked this after comparing mockups of cell sizes (18/20/24 px) and density. They chose 20 px knowing it is below the 24 px WCAG 2.2 target size (see Risks).

Mockups: `.superpowers/brainstorm/*/content/planning-dense.html` (option B, 1536 px).

## Design

### Page structure (top to bottom)

1. `Header` (unchanged).
2. **Summary band**, full width, no right column:
   - Headline "Du har *x lediga* dagar kvar" and the existing lede sentence (`SummaryPanel`).
   - **Timeline ribbon** replaces the progress bar. The planned/remaining counts stay in the lede and the pool chips (owner-visible numbers must not disappear with the bar). *(My call: dropped the "x planerade / y kvar" caption under the bar along with the bar; the lede says the same.)*
   - Pool chips (Normal / Sparade / Extra), accrual-year note, expiry notice, holiday warning (unchanged).
3. **Year section**, two columns on `lg+`:
   - Left: toolbar ("Hela året" label, Semesterår/Kalenderår toggle when accrual start ≠ 1 Jan, year arrows), the 12-month grid, then `LegendBar`.
   - Right (rail): the break list (`UpcomingList`, restyled only as needed to fit the narrower rail), separated from the grid by a hairline.

### Month grid

- Each month: serif month name, planned-days count (`x d`, existing `formatDays`), a row of weekday initials (M T O T F L S), then the days in 7 columns. Cells 20 px, 3 px gap, radius about 17 % of the cell. Month columns 22 px apart, rows 18 px apart. The grid is only as wide as it needs to be; the rail takes the remaining width.
- Column count by viewport: **2** below `sm`, **3** `sm`–`md`, **4** `md`–about 1400 px, **6** from about 1400 px (where 6 months plus a rail of at least 240 px fit; exact breakpoint is the builder's call, must follow the "6×158 px + 5×22 px + gap + rail" arithmetic). Below `lg` the rail moves under the grid.
- Cell visuals reuse the existing day-state classes and tokens: empty, normal/stored/extra pool fill, holiday hatch, half-day split, weekend dot, today ring, past dimmed. *(My call: past opacity 0.7, not today's 0.5, because small cells look washed out at 0.5.)*
- The cell size is a single CSS variable so it can be tuned in one place. `mini-cell` becomes the one day-cell class; `mf-cell` goes away.
- Loading (year change): skeleton cells at the same size; the year slide animation stays.

### Interaction

- Each plannable day is a real `<button>` (plain weekends without a plan are non-interactive; holidays stay buttons, as before, and their editor says the day cannot be planned). The accessible name is the existing `dayTooltipLines` text, plus "idag" when it is today.
- Hover/focus shows a tooltip: first line the date (weekday, day, month), second line the state (e.g. "Långfredagen · Helgdag", "Normal", "Ledig arbetsdag"). Reuse the existing tooltip component and `dayTooltipLines`. Touch has no hover; tapping opens the editor.
- Clicking a day opens the existing `DayEditor`: popover anchored to the cell on desktop, bottom drawer below `lg` (as today). The editor's date title is the authoritative date. The popover/focus-return logic from `month-focus.tsx` (persistent button per day, focus back on close unless an outside click) moves with the buttons.
- **Keyboard:** one tab stop for the whole grid (roving tabindex). Arrow keys move between plannable days (left/right by day, up/down by week, crossing month boundaries in reading order is not required; moving within a month is enough, builder decides cross-month behaviour). Enter/Space opens the editor, Escape closes it. Replaces the old ←/→ month stepping (`useMonthKeys`, `monthStepFromKey`).
- Timeline: display only. Hover on a segment shows its dates and day count/pool split in the same tooltip style. Not focusable.

### Timeline ribbon

- A horizontal axis across the full width of the summary band, one segment per **period** (existing `derivePeriods`: consecutive planned days; pool colour of the period; name from the period). Month ticks and abbreviations below, "Idag" marker with the past dimmed, shown only when today is inside the viewed window.
- In Semesterår view the axis starts at the accrual month, like the grid. Positions are proportional to calendar days in the window.
- Labels: period name above the segment. Hide a label when it would collide with a neighbour or run off the edge (right-align at the far end). Below `sm` drop the labels and keep the coloured segments and ticks.
- Colours: tokens only (`--cell-normal/stored/extra`, `--cell-empty` axis). Names must not be red-ish or invented per period.

### Break list

`UpcomingList` stays (current window: upcoming; other years: all), restyled to the rail width. Content and logic unchanged.

### Mobile (below `lg`, 390 px reference)

2 months per row, 6 rows, no month pills, no year sheet. Year arrows and the view toggle sit in the year toolbar. Timeline without labels. Break list under the grid. Day tap opens the drawer.

### Empty/edge states

- Nothing planned: the existing "Inget planerat än" lede, an empty axis, "Inget planerat framöver" in the list.
- A year with a holiday-load warning keeps the warning in the summary.
- Planned days on non-working weekdays stay visible and clickable (existing rule).

## Removed / simplified

Delete `month-focus.tsx`, `mobile-month-nav.tsx`, `use-month-keys.ts`, the `mf-cell*` CSS, and the month-focus code in `useYearWindow` (`focusIndex`, `monthDir`, `focusMonth`, `stepMonth`, `defaultFocusIndex` and `stepMonth`/`pillRange` helpers in `planning-view` and their tests, `monthStepFromKey` in `keyboard`) once nothing uses them. `year-overview.tsx` is reworked into the new grid, not deleted. Check dynamic class names and tokens before removing CSS (see `CLAUDE.md`). Update `components.smoke.test.tsx` and add tests for any new pure logic (ribbon geometry, label collision, column rule if extracted).

## Risks / accepted trade-offs

- **Target size.** 20 px cells (about 21 px on a 390 px phone) are below the 24 px WCAG 2.2 AA minimum. The owner chose this knowingly over 24 px. Mitigations: the editor title shows the exact date after a tap, so a mis-tap is visible and fixable; keyboard navigation is complete. Cell size is a single variable if this needs revisiting.
- **No digits.** Finding "the 17th" relies on the weekday header, the weekend dots and the tooltip. Accepted.

## Further calls (from the builder check)

- *(My call)* A period that crosses the window edge (e.g. a break over New Year in Kalenderår view) is clipped at the window boundary on the timeline; its tooltip and the break list keep the full name and dates.
- *(My call)* The grid's single tab stop lands on today if it is in the viewed window, otherwise on the first plannable day.

## Left to the builder

Exact breakpoint for 6 vs 4 columns; arrow-key behaviour across month boundaries; label collision rule details; tooltip delay and placement; skeleton styling; how the rail is restyled; file splitting of the new grid components; whether the ribbon is SVG or CSS.
