# Pool visuals: calmer top bar, clearer pool colours

Date: 2026-11-18. Size: small change (UI only, no data or action changes).

## Intent

Normal, Sparade and Extra were shown as 8 px dots inside bordered pills in the overview. The pills look like filter buttons but do nothing, the dot is too small to carry the colour, and nothing says when saved or extra days expire. The owner wants a cleaner top bar and pool colours that read like the calendar's day cells.

## Decisions (owner's)

- **Overview top bar:** remove the pool pills and the "Saldot gäller semesterår …" line from `summary-panel.tsx`. The bar keeps the headline, the planned-days line, and the year timeline, which stays as it is.
- **Expiry flag on the timeline:** a small flag with a short line, e.g. "2 sparade dagar utgår 31 jul", shown only when a stored or extra pool with days left expires inside the visible timeline window. Blue for stored, green for extra, text in Swedish, no legend needed.
- **Plan modal "Dra från" tiles (option 2):** tinted fill when selected, 11 px rounded-square swatch (calendar-cell shape, radius 4) replacing the 8 px dot, coloured check box, expiry line under the number, order line "Dras i ordning: Sparade → Normal" using tinted tags.
- **Settings, Sparade & extra (option 1):** swatch replaces the dot in each row. The swatch is vertically aligned with the title line (not centred on the whole two-line row).
- The same swatch (same shape and tokens) is used in the day popover pool tiles (`pool-picker.tsx`) for consistency.

## Goals / non-goals

- Goal: one swatch language across plan modal, popover and settings, matching `--cell-*` tokens.
- Goal: expiry becomes visible on the timeline.
- Non-goal: changing the balance logic, pool choice, or timeline geometry.
- Non-goal: adding a per-pool balance anywhere else in the overview.
- Anti-goal: red or new colours; only existing tokens (plus soft tints derived for light and dark).

## Approaches considered

The owner rejected a balance bar, a ledger, and an inline sentence in the top bar, and picked "no pool info in the top bar at all, plus an expiry flag". Tile styles considered: coloured top edge, tinted fill (picked), tinted fill with per-day cells. Settings styles considered: swatch (picked), tinted row, tinted day-count square.

## Left to the builder

- Soft tint tokens for stored/extra (light and dark) alongside the existing `--cell-*` tokens in `globals.css`; check contrast of text on tints (`src/**/*.test.ts` already has contrast tests).
- Where the expiry flag sits to avoid colliding with the event labels above the timeline; hide it rather than overlap.
- Exact data source for the flag: `expiringWithin30Days` already reaches `SummaryPanel`; extend or replace with per-pool expiry dates within the timeline window.
- Update `DESIGN.md` and `CLAUDE.md` mentions of the legend pills if any exist.
