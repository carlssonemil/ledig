---
name: Semester
description: A calm, warm vacation-day planner built around one dense year grid and a year timeline.
colors:
  light-bg: "#F4EFE6"
  light-bg-sunk: "#EDE7DA"
  light-surface: "#FBF8F2"
  light-hairline: "#E4DCCB"
  light-hairline-strong: "#D3C9B3"
  light-ink: "#2A2520"
  light-ink-mute: "#6B6356"
  light-accent: "#CC785C"
  light-accent-soft: "#F2DDD3"
  light-accent-ink: "#A8573C"
  light-warn: "#8A5A00"
  light-on: "#1F1B17"
  cell-empty: "#E9E1D0"
  cell-normal: "#CC785C"
  cell-stored: "#6A9BCC"
  cell-extra: "#788C5D"
  cell-holiday-a: "#E3D4B3"
  cell-holiday-b: "#EDE2C8"
  dark-bg: "#1F1B17"
  dark-surface: "#2A2520"
  dark-ink: "#F1EADB"
  dark-accent: "#E58C68"
  dark-warn: "#E0A94A"
typography:
  sans:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontWeight: 500
  serif:
    fontFamily: "Fraunces, Georgia, serif"
    fontWeight: 300-400
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
  pill: "999px"
---

# Design System: Semester

The source of truth for values is `src/app/globals.css` (tokens and the `.mf-cell` / `.mini-cell` classes) and `src/app/layout.tsx` (fonts). This file explains the intent. If they disagree, the CSS wins; fix this file.

## Overview

**Creative North Star: "Lera & papper"** (clay and paper). Semester is a warm, unhurried instrument for one number that matters: days left. The page is paper, the day cells are clay. Structure comes from whitespace and type, not from card chrome: no cards around the summary, month grid or legend. Borders and shadows exist only for floating surfaces (dialogs, popovers, menus, the notice toast).

Two themes ship, switched by a `.dark` class on `<html>` and stored under `semester-theme` (system / light / dark, set before first paint by `themeInitScript` so there is no flash):
- **Lera & papper** (light): sand paper background, terracotta accent.
- **Sommarkväll** (dark): warm near-black, lighter coral accent.

Both are warm. There is no pure white, no pure black and no cold gray.

**Key characteristics**
- Warm sand neutrals as the base; one terracotta accent spent sparingly (primary action, focus ring, the "Normal" pool color, selection).
- Inter Tight for UI text, Fraunces (serif) for display numerals and names: the month names, the day-editor date, the summary headline, upcoming-break names and counts.
- Fully rounded geometry; pills for buttons and segmented controls.
- No red anywhere. Errors, overdraw and expiry use the ochre `--warn`.
- Desktop first (planning container up to 1536px); mobile is a deliberate adaptation, not an afterthought.

## Colors

### Neutrals (light / dark)
- **bg** `#F4EFE6` / `#1F1B17`: page. **bg-sunk** `#EDE7DA` / `#181511`: recesses, hover on flat rows, skeletons.
- **surface** `#FBF8F2` / `#2A2520`: popovers, dialogs, drawers: content that sits above the page.
- **hairline** `#E4DCCB` / `#3A332B`: default border and resting toggle track. **hairline-strong** `#D3C9B3` / `#4B4137`.
- **ink** `#2A2520` / `#F1EADB`: text. **ink-mute** `#6B6356` / `#A89D8B`: all small muted text (kept at ≥ 4.5:1 contrast; there is a test, `tokens.test.ts`, that enforces it). **ink-faint**: weekend dots and disabled marks.
- **on** `#1F1B17`: text on filled day cells (both themes).

### Accent
- **accent** `#CC785C` / `#E58C68`, **accent-soft** `#F2DDD3` / `#3D2A22` (selected backgrounds, accent chips), **accent-ink** `#A8573C` / `#E58C68` (text on soft accent).

### Feedback
- **warn** `#8A5A00` / `#E0A94A`: the only warning/error color. Shadcn's `--destructive` is aliased to it. Never introduce red.

### Day-cell states
| State | Token | Notes |
|---|---|---|
| Empty working day | `--cell-empty` | `#E9E1D0` / `#2E2822` |
| Normal pool | `--cell-normal` | terracotta |
| Stored (sparade) | `--cell-stored` | blue `#6A9BCC` / `#7FA9D6` |
| Extra | `--cell-extra` | olive green `#788C5D` / `#9DB47B` |
| Holiday / full-day-off eve | `--cell-holiday-a/b` + `--cell-holiday-border` | diagonal hatch, with `--cell-holiday-ink` text |
| Half day | `--cell-empty` / pool color | 135° two-tone split (CSS gradient) |
| Weekend / non-working | none | no fill; faint dot in the mini grid; non-interactive unless a plan exists |
| Today | `--ink` ring | 2px gap in `--bg` then an ink ring |
| Past | 50% opacity | |

Day cells carry their state through classes built in `src/lib/day-labels.ts` (`cellClassName`, `cellStyle`); check dynamic names before deleting a CSS class.

### Named rules
**One Accent Rule.** If a new element wants to signal importance it uses the accent or warn, never a new hue.
**No-Red Rule.** Errors, overdraw, expiry and failed saves all route through warn.
**Contrast Rule.** Muted text must stay ≥ 4.5:1 on its background in both themes; changes to tokens must keep `tokens.test.ts` green.

## Typography

- **Sans: Inter Tight** (`--font-sans`), body weight **500** (the app's body default), tabular figures for counts, dates and stats.
- **Serif: Fraunces** (`--font-serif`, optical-size axis, normal and italic), light to regular weights. Used for display moments only: the summary headline (`~34px`, light), the month names in the year grid (`15px`), the day-editor date (`~28px`) and the upcoming-break list.
- **Labels** are small, semibold and wide-tracked; the smallest step is `--text-micro` (10.5px), used only where the container cannot fit 12px.
- Landing hero headline, auth and onboarding titles, the empty-setup title and the wordmark are Fraunces too (headline light, with an italic accent); the headline uses `text-balance`.

**Tabular-Numerals Rule.** Any digit the user reads as a quantity or date (days left, planned, year, pool remaining, expiry) uses tabular figures. Decimal days are written with a Swedish comma (`2,5`) via `formatDays`.

## Layout

- **Planning page** (`/planning`): container `max-w-[1536px]`, `px-6`. A full-width summary band sits on top: headline and days left, the lede, the **year timeline** (the viewed year as one bar with each break as a named, pool-coloured segment, month marks, an "Idag" marker with the elapsed part faded; display only, hover shows dates; a tick and a short line such as "Sparade dagar utgår 12 dec" mark when stored or extra days that still have days left expire, only inside the viewed window) and the holiday warning. There are no pool chips: the per-pool balance lives in the plan modal and the day popover. Below it, the **year grid**: a toolbar ("Hela året", Semesterår/Kalenderår toggle only when the accrual start is not 1 January, year arrows), the 12 months as dense blocks of 20px digit-less day cells (3px gap, months 22px apart, rows 18px apart) with weekday initials and a planned-days count per month, and a one-line legend. The date and state of a day appear in a tooltip (hover and keyboard focus) and as the day editor's title. The break list sits in a rail beside the grid from `lg`, below it otherwise. There is no focused-month section.
- **Columns**: 2 months per row below `sm`, 3 from `sm`, 4 from `md`, 6 from the `wide` breakpoint (1400px, defined in `globals.css`).
- **Day editor** is a popover anchored to the selected cell on desktop (so it never pushes the layout) and a bottom drawer on mobile. Each day cell is one persistent button, so keyboard focus survives opening and closing.
- **Keyboard**: the grid is one tab stop (today, else the next plannable day); arrow keys move between plannable days (left/right by day, up/down by week), Enter/Space opens the editor, Escape closes it and returns focus to the day. Plain weekends are not focusable; a planned weekday that is no longer a working day is.
- **Target size**: day cells are 20px, below the 24px WCAG 2.2 minimum. This is an owner decision; the size is the single `--cell-size` variable on `.year-grid`.
- **Navigation motion**: year changes slide, with controls (arrows, toggle) staying static; the data swap waits for the slide to finish (with a fallback timer). `prefers-reduced-motion` disables animation globally.
- **Landing**: single screen, container `max-w-[1100px]`, headline, one button, a demo heatmap built from the same `mini-cell` classes. Footer: © current year Emil Carlsson, linking to emilcarlsson.se.
- **Auth pages** (`src/app/(auth)/layout.tsx`): the form is one floating paper card (`rounded-xl`, hairline, `sh-pop`) over `AuthBackdrop`, a faded, deterministic field of oversized day cells that dissolves toward the centre. Decorative, `aria-hidden`.
- **Feedback toast**: failed mutations show a small `PlannerNotice` at the bottom; it is a floating paper surface like the popovers.

## Elevation

Mostly flat. Only two shadow tokens exist:
- **sh-1**: the sliding indicator in segmented controls and the pressed state of segment buttons.
- **sh-pop**: anything in a portal (dialogs, popovers, tooltips, menus, the notice toast).

Inline content never uses `sh-pop`. There is no card shadow tier.

## Shapes

Radius tokens: `xs 6`, `sm 8`, `md 12`, `lg 16`, `xl 22`, `pill 999`. Day cells use a radius of 17% of their size, buttons `rounded-lg` or pill, inputs `10px`. Borders are 1px hairline on inputs and dividers only; filled surfaces (pool cells, primary button) carry no border. The half-day cell is a two-tone 135° split.

## Components

- **Button** (`src/components/ui/button.tsx`): variants are `default` (accent fill, `--on` text), `outline`, `ghost`, `link`, `toggle` (pill pickers such as working days) and `segment` (segmented controls, active state `bg-surface` with `sh-1`). Sizes `xs/sm/default/icon`; `rounded="pill"` for CTAs and segments. Unused variants were removed; do not reintroduce them without a caller.
- **Segmented toggle** (`ViewToggle`): two equal segments, CSS-only indicator, so it is correct on first paint and when its container was hidden.
- **Radio cards** (`radiogroup` with roving tabindex and arrow/Home/End), **Switch**, **Stepper**, **Date pickers**: all need an accessible name (`aria-label`/`label` prop).
- **Dialog / Drawer / Popover / Tooltip**: base-ui primitives, `sh-pop`. Dialogs accept a `description` for `aria-describedby`; the dialog title is serif (30px). `DialogContent bare` drops the header and padding for dialogs that lay out themselves (settings). Popovers take `arrow` for a caret toward their anchor (day editor).
- **Alert** (`ui/alert.tsx`): bordered `--warn` block with icon, bold title and an explanation; the loud version of an error (plan modal "Inte tillräckligt med dagar"). **FormCard** (`ui/form-card.tsx`): plain `--surface` card with a hairline border and `sh-1` for forms inside a modal; never tinted, the accent is left to the primary button.
- **Plan modal**: date field, then a result strip (days charged, days left after; placeholders while empty, ochre when short), the alert, pool tiles (multi-select, grid colors) with a "Dras i ordning" note, optional label, and a button that names what it charges ("Planera 13 dagar").
- **Settings modal**: 760px, all panels share one grid cell, so the height is that of the tallest tab and does not jump between tabs (it scrolls only when the screen is too short), sidebar tabs (Semesterår, Regler, Sparade & extra; segmented control under the title below 640px). Errors the form finds itself put an ochre dot on the owning tab. Half-day rules are radio cards: the chosen one expands with its explanation and a worked example drawn with the grid's cell looks. Working days are round weekday chips.
- **Fields**: 1px hairline border, accent focus ring (3px, accent at 50%).
- **Pool tiles** in the plan modal are `role="checkbox"`; the last selected pool shows a hint rather than looking unavailable. A pool is marked by the shared `PoolSwatch` (12px rounded square in the day-cell colour, `src/components/pool-swatch.tsx`); a selected tile takes that pool's soft tint (`--cell-<pool>-soft`) with its solid colour as border and filled check box. The Normal tile names the accrual year, stored and extra tiles show when they expire, and the drawing order is shown as tinted tags. The day popover's pool picker and the settings rows use the same swatch (in settings it sits level with the title line).
- **Drawer** pads for the iOS safe area (`pb-[env(safe-area-inset-bottom)]`).
- **Notice toast** (`PlannerNotice`): paper surface, hairline, `sh-pop`, warn triangle icon; no longer the one dark fill.
- **Notice, blocked-pool message, errors**: `role="alert"`, warn color, plain Swedish sentences that say what happened and what is affected.

## Do's and Don'ts

**Do**
- Use tokens (`bg-surface`, `text-ink`, `bg-on`) everywhere; both themes must work.
- Keep numbers tabular, and Swedish copy concrete and calm.
- Route every warning or error through `--warn`.
- Give interactive elements accessible names and visible focus rings; keep `aria-current="date"` on today.
- Keep hover and save feedback subtle (small lift, ring, brief pulse).

**Don't**
- Don't use `bg-white`, `text-white`, `#fff`, `#000` or any red.
- Don't add card chrome around the summary, grid or legend.
- Don't use `sh-pop` for inline content.
- Don't rely on color alone for day state: hatch (holiday), split (half day) and the today ring carry meaning too.
- Don't import db-touching modules into client components.
