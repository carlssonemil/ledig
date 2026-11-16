---
name: Semester
description: A calm, breathable vacation-day planner built around a year-view heatmap.
colors:
  bg: "oklch(0.985 0.006 80)"
  bg-sunk: "oklch(0.97 0.008 80)"
  surface: "oklch(1 0.002 80)"
  hairline: "oklch(0.92 0.008 80)"
  hairline-strong: "oklch(0.86 0.010 80)"
  ink: "oklch(0.26 0.012 80)"
  ink-mute: "oklch(0.50 0.012 80)"
  ink-soft: "oklch(0.66 0.010 80)"
  quiet-teal: "oklch(0.62 0.07 195)"
  quiet-teal-soft: "oklch(0.92 0.035 195)"
  quiet-teal-ink: "oklch(0.36 0.06 195)"
  warn-amber: "oklch(0.72 0.10 45)"
  warn-amber-soft: "oklch(0.93 0.04 50)"
  pool-normal: "oklch(0.66 0.075 195)"
  pool-stored: "oklch(0.70 0.065 235)"
  pool-extra: "oklch(0.70 0.075 160)"
  pool-holiday: "oklch(0.78 0.085 60)"
  pool-holiday-soft: "oklch(0.93 0.035 60)"
  pool-holiday-ink: "oklch(0.45 0.09 55)"
  pool-weekend: "oklch(0.89 0.006 80)"
typography:
  display:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "normal"
  body:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.08em"
  numeral:
    fontFamily: "Inter Tight, sans-serif"
    fontSize: "inherit"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "normal"
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
  pill: "999px"
spacing:
  cell-gap: "4px"
  card-padding: "16px"
  section-padding-x: "56px"
  section-padding-y: "80px"
components:
  button-primary:
    backgroundColor: "{colors.quiet-teal}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-primary-hover:
    backgroundColor: "{colors.quiet-teal}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-mute}"
    rounded: "{rounded.md}"
  button-ghost-hover:
    backgroundColor: "{colors.hairline}"
    textColor: "{colors.ink}"
  badge-accent:
    backgroundColor: "{colors.quiet-teal-soft}"
    textColor: "{colors.quiet-teal-ink}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: Semester

## Overview

> Redesign (2026-11): no card chrome around the summary, heatmap or legend; structure comes from whitespace and type. Cards, shadows and borders remain only for floating surfaces (modals, popovers, menus). Heatmap cells are ~5px-radius squares with no date numbers (dates and pool names appear in the hover tooltip), the legend is a single line (Normal, Sparade, Extra, Helgdag, Halvdag), and the error/invalid color is a dark amber, never red.

**Creative North Star: "The Breathable Grid"**

Semester is a warm, unhurried instrument for a single number that matters to its user: days left. Every surface serves the grid — the year heatmap is the product, and everything around it (summary bar, popovers, modals, onboarding) exists to feed or read that grid without competing with it. The palette is a warm sand neutral (oklch hue ≈80, near-zero chroma) that never goes stark white or cold gray, paired with one restrained accent — a low-chroma teal — spent sparingly enough that its rare appearances (the primary CTA, focus rings, one of eight cell states) still register as intentional rather than habitual.

Precision lives in the details rather than the palette: tabular figures render every count, date, and stat so numbers hold still while surrounding prose stays in Inter Tight. Shadows are soft and low-opacity, used to lift cards and popovers gently off the sand background rather than to dramatize them. Corners are consistently rounded (from a tight 6px on day cells up to full pills on buttons and toggles) with no sharp edges anywhere in the system — the grid's only right angles are the cells themselves.

The system explicitly rejects urgency-driven UI: no saturated reds, no bouncing badges, no dense dashboards-of-alerts. Even the overdraw and expiry warnings use a soft amber, never destructive red, because the product's job is to remove anxiety about vacation planning, not add to it.

**Key Characteristics:**
- Warm sand neutrals (oklch hue ≈80) as the entire base palette — no pure white, no cold gray.
- One accent color (Quiet Teal) spent on ≤10% of any screen: primary CTA, one pool color, focus rings.
- Inter Tight everywhere, with tabular figures for counts, dates and stats. No monospace font.
- Fully rounded geometry: 6px minimum radius, pill shapes for every button and segmented control.
- Soft, low-opacity ambient shadows for elevation — never hard-edged or high-contrast.
- No destructive red anywhere; warnings use a soft amber instead.

## Colors

The palette is a single warm-neutral family carrying nearly all surface and text color, with one accent spent deliberately and a small, purpose-built set of "pool" colors reserved only for the heatmap's data-encoding role.

### Primary
- **Quiet Teal** (`oklch(0.62 0.07 195)`): the one accent color in the system. Used for the primary CTA button, focus rings, active/selected states (segmented control indicator, radio selection), and as the "Normal" vacation-pool color in the heatmap. Its chroma is deliberately low — it should read as a considered color choice, not a bright brand blue.
- **Quiet Teal Soft** (`oklch(0.92 0.035 195)`): the tint used behind selected states (radio-card selection background, accent badges) and for the accent glow behind the eyebrow dot on the landing hero.
- **Quiet Teal Ink** (`oklch(0.36 0.06 195)`): the darker teal used for text-on-tint contexts — eyebrow labels, icons inside accent-soft chips.

### Neutral
- **Bg** (`oklch(0.985 0.006 80)`): the page background. Warm off-white, never pure white.
- **Bg Sunk** (`oklch(0.97 0.008 80)`): a slightly deeper recess tone for hover states on flat rows (e.g. radio-card hover) and skeleton loading blocks.
- **Surface** (`oklch(1 0.002 80)`): card, popover, and dialog backgrounds — the one near-white in the system, reserved for content that sits visibly "above" the page.
- **Hairline** (`oklch(0.92 0.008 80)`): the default border/divider color, and the resting-state track for pill toggles.
- **Hairline Strong** (`oklch(0.86 0.010 80)`): a firmer divider for contexts needing more separation than the default hairline.
- **Ink** (`oklch(0.26 0.012 80)`): primary text color. Warm near-black, not pure black.
- **Ink Mute** (`oklch(0.50 0.012 80)`): secondary text — labels, captions, metadata, body copy on marketing surfaces.
- **Ink Soft** (`oklch(0.66 0.010 80)`): tertiary text — day-of-week headers, the most muted label tier.

### Pool & State Colors (heatmap-specific)
The heatmap encodes up to eight simultaneous day states. These colors exist only to serve that encoding — they are not used elsewhere in the UI.
- **Pool Normal** (`oklch(0.66 0.075 195)`): normal-allocation vacation days. Same hue family as Quiet Teal but tuned separately for cell-scale legibility.
- **Pool Stored** (`oklch(0.70 0.065 235)`): sparade (carried-over) days — a cool blue, deliberately distinct in hue from Normal so the three pools never get confused at a glance.
- **Pool Extra** (`oklch(0.70 0.075 160)`): ad-hoc extra-batch days — a green, completing a teal/blue/green trio that reads as "three related but distinct budgets."
- **Pool Holiday** (`oklch(0.78 0.085 60)`) / **Pool Holiday Soft** (`oklch(0.93 0.035 60)`) / **Pool Holiday Ink** (`oklch(0.45 0.09 55)`): national holidays — a warm gold, the only warm hue among the pool colors, marking days the user didn't choose.
- **Pool Weekend** (`oklch(0.89 0.006 80)`): muted, non-interactive weekend cells — stays within the neutral family rather than introducing a ninth hue.

### Feedback
- **Warn Amber** (`oklch(0.72 0.10 45)`) / **Warn Amber Soft** (`oklch(0.93 0.04 50)`): the only warning color in the system, used for expiry badges and overdraw blocks. There is no destructive-red equivalent in product-facing UI; amber carries all "pay attention" states.

### Named Rules
**The One Accent Rule.** Quiet Teal is the only saturated color spent outside the heatmap's pool encoding. If a new UI element wants a color to signal importance, it reaches for Quiet Teal or Warn Amber — never a new hue.

**The No-Red Rule.** Nothing in product UI uses alarm-red. Overdraw, expiry, and error states all route through Warn Amber. This is a deliberate tone choice: the product's job is to lower vacation-planning anxiety, not raise it.

## Typography

**Display Font:** Inter Tight (with system-ui, sans-serif fallback)
**Body Font:** Inter Tight (with system-ui, sans-serif fallback)
**Label/Numeral Font:** Inter Tight (tabular figures)

**Character:** A tight, geometric-humanist sans for everything read as language, paired with a monospace exclusively for anything read as a number. The pairing signals "this app takes your data seriously" without ever feeling like a spreadsheet.

### Hierarchy
- **Display** (600, 64px, 1.02 line-height, -0.035em tracking): landing hero headline only. Uses `textWrap: balance`.
- **Headline** (600, 40px, 1.08 line-height, -0.03em tracking): section headlines on the landing page (Features, How it works).
- **Title** (600, 26px, 1.2 line-height): dialog and modal titles.
- **Body** (500, 15–19px depending on context, 1.55 line-height): paragraph copy. Base body weight is 500, not 400 — text reads slightly firmer than typical default-weight body copy. Marketing body copy caps around 52ch line length.
- **Label** (600, 11–12px, 0.05–0.08em tracking, uppercase): eyebrows, section labels, day-of-week headers, dialog subtitles. Always uppercase, always wide-tracked.
- **Caption** (500, 10.5px, `--text-micro` token): the smallest step in the ramp, used only in genuinely space-constrained UI — the 22px month-grid weekday header letters, the year-navigator sub-label, badge sub-text (expiry badge, pool-year pill). Not a substitute for Label; reach for Label (12px) first, and only drop to Caption when the container itself can't fit it.
- **Numeral** (Inter Tight, 500 weight, tabular): every count, stat, date, and pool number in the app — the "days available" hero number, planned count, year label, pool breakdowns, all stepper values.

### Named Rules
**The Tabular-Numerals Rule.** Any digit that represents a quantity or date the user cares about (available days, planned count, year, pool remaining, expiry date) renders in Inter Tight with tabular figures.

**The Base-500 Rule.** Body text defaults to font-weight 500, not 400. The system has no true "light" body text — the lightest tier (Ink Soft on Inter Tight) still sits at medium weight.

## Layout

The app runs a fixed max-width container (1280px) on marketing surfaces with generous horizontal padding (56px) and tall section rhythm (72–80px top/bottom). The planning dashboard is denser but still breathing: the heatmap renders as a 2-row × 6-month grid on desktop, with each month a self-contained 7-column grid of 22×22px day cells at a 4px gap — small enough that a full year fits in one glance, the system's core spatial claim.

Mobile collapses the heatmap to a single vertically-scrolling column of full-width months (day cells become fluid `1fr` with `aspect-ratio: 1` instead of a fixed 22px), and popovers become bottom sheets (Drawer) instead of anchored popovers. Cards and sections stack single-column below the `sm` breakpoint.

Spacing is expressed mostly through Tailwind's default scale in-component, but a few hand-tuned values recur as the system's real rhythm: 4px (cell gap), 8px/12px (internal control padding), 16px (card padding), and 22px (the day-cell dimension itself, which several other measurements — legend swatch spacing, header icon size — echo).

## Elevation & Depth

Semester uses a hybrid model: mostly flat, warm-neutral surfaces at rest, with a small, deliberate shadow vocabulary reserved for content that's genuinely "lifted" above the page — cards, the sliding segmented-control indicator, and anything in a portal (popovers, dialogs, tooltips). Depth is conveyed more through the Surface/Bg color split than through heavy shadow work: `--surface` (near-white) sitting on `--bg` (warm sand) already implies elevation before any shadow is added.

### Shadow Vocabulary
- **sh-1** (`0 1px 2px oklch(0.20 0.01 80 / 0.04), 0 1px 1px oklch(0.20 0.01 80 / 0.03)`): the lightest lift — the sliding pill indicator behind an active segmented-control option.
- **sh-2** (`0 1px 2px oklch(0.20 0.01 80 / 0.05), 0 6px 18px oklch(0.20 0.01 80 / 0.06)`): the default card shadow — feature cards, the shadcn `Card` primitive.
- **sh-3** (`0 2px 6px oklch(0.20 0.01 80 / 0.06), 0 18px 40px oklch(0.20 0.01 80 / 0.10)`): a heavier lift for larger surfaces that need more separation than a card (available but used sparingly).
- **sh-pop** (`0 4px 14px oklch(0.20 0.01 80 / 0.10), 0 30px 60px oklch(0.20 0.01 80 / 0.14)`): the deepest shadow, reserved for content that floats fully above the page in a portal — dialogs and the day popover.

### Named Rules
**The Portal-Gets-The-Deep-Shadow Rule.** Shadow depth correlates directly with portal-ness: inline surfaces (cards) get sh-2 at most; anything rendered in a Dialog/Popover portal gets sh-pop. Nothing in normal document flow uses sh-pop.

## Shapes

Every corner in the system is rounded — there are no sharp 0px-radius rectangles anywhere in product UI. The radius scale runs from a tight 6px (day cells — small enough that the eight-cell grid still reads as a crisp mosaic, not a field of soft blobs) up through 22px (feature cards, the largest flat surfaces) to a full pill (999px) for every button, badge, and segmented control.

Borders are hairline-weight (1px, `--hairline`) and appear on cards, inputs, and dividers; they disappear entirely on colored/filled surfaces (pool cells, the primary button) where the fill itself provides the edge. The one deliberate exception to flat geometry is the half-day cell: a 135° SVG diagonal split (never CSS gradient, never a raster image) rendering two pool colors in one cell — the system's single most distinctive shape.

### Named Rules
**The Filled-Surfaces-Skip-Borders Rule.** A cell or button with a solid background color (a pool color, the accent) never also carries a border; borders exist only to define the edge of neutral/transparent surfaces.

## Components

Buttons, cards, and inputs across Semester feel **restrained and precise**: understated at rest, with confidence expressed through consistent geometry (pill shapes, tabular numerals) rather than loud color or heavy motion. Interactive feedback is present but quiet — a 1.08x hover scale on day cells, a sliding indicator on segmented controls, a brief pulse on save — never a bounce or a flash.

### Buttons
- **Shape:** `rounded-lg` (12px) by default; the `pill` rounded variant (999px) is used for all primary CTAs and segmented-control items.
- **Primary:** Quiet Teal background, Surface (near-white) text, 90% opacity on hover — no color shift, just a fade.
- **Ghost:** transparent at rest, Hairline background on hover — the default for icon-only actions (settings gear, year nav chevrons, dialog close).
- **Segment:** the segmented-control variant renders no visible boundary of its own; a separate sliding `sh-1`-shadowed pill (`segment` variant's active state) animates between options over 200ms ease-out.
- **Toggle (pill picker):** used for workday selection (Mon–Sun) and the "Deduct from" pool selector — Hairline border and Surface background at rest, Accent border + Accent-Soft fill + Accent text when pressed (`aria-pressed`).

### Badges / Chips
- **Accent badge:** Quiet-Teal-Soft background, Quiet-Teal-Ink text, pill radius — used for holiday/half-day status pills in the day popover and the "X holidays added" onboarding confirmation.
- **Warning badge:** amber-tinted background at 12% opacity over the warn color, pill radius, used only for expiry warnings.

### Cards / Containers
- **Corner Style:** `rounded-xl` (16px, shadcn Card default) for dashboard cards; `--r-xl` (22px) for landing-page feature cards — marketing surfaces run one radius step larger than app-UI surfaces.
- **Background:** Surface on Bg.
- **Shadow Strategy:** sh-2 at rest (see Elevation & Depth); no hover-shadow escalation on static cards.
- **Border:** 1px Hairline, present on nearly every card.
- **Internal Padding:** 16px default (`py-4`/`px-4`), 12px in the `sm` card density variant.

### Inputs / Fields
- **Style:** 1px `--input` (= Hairline) border, transparent/Surface background, `rounded-[10px]` — a bespoke radius between `sm` and `md`.
- **Focus:** border shifts to `--ring` (= Accent) with a soft 3px accent-tinted ring, no glow/shadow.
- **Stepper:** a compound control (Minus / value / Plus) sharing the input's border and radius family, with ghost ✚/− buttons inset by 2px.

### Day Cell (signature component)
The system's one truly custom, load-bearing primitive. A 22×22px square button, `--r-xs` (6px) radius, 4px grid gap, 1px Hairline border by default. State is carried entirely through background-color swaps (pool colors) plus two additive treatments: an inset outline ring for "today," and — uniquely — an SVG-rendered 135° diagonal split for half-days, painted with the two relevant pool colors rather than a gradient. Hover scales the cell to 1.08x with an accent ring (`box-shadow`, so it composes independently of state color); a successful save triggers a 0.35s scale-pulse. Weekend cells are visually present but `pointer-events: none` — muted, not hidden.

### Navigation
Marketing nav and the app header both lead with the sun-mark + "Semester" wordmark at `size-[22px]`/`text-base font-semibold`. The dashboard header additionally shows the signed-in user's email in Ink-Mute beneath the wordmark, indented to align under the logotype rather than the icon.

## Do's and Don'ts

### Do:
- **Do** render every user-facing count, date, or pool number in Inter Tight with tabular figures.
- **Do** use pill radius (999px) for every button, toggle, and badge; reserve smaller radii (6–22px) for cells, cards, and containers.
- **Do** keep Quiet Teal to a single deliberate use per screen region — it should never feel like the default color of anything.
- **Do** route all warning/attention states through Warn Amber; never introduce a second warning hue.
- **Do** keep hover and save feedback subtle (scale, ring, brief pulse) rather than color-flashing or bouncing.

### Don't:
- **Don't** use pure white or pure black anywhere — every neutral in the system carries the warm oklch hue-80 tint.
- **Don't** render the half-day diagonal split as a CSS gradient or raster image; it must stay an SVG polygon fill so the two pool colors remain exact and crisp at 22px.
- **Don't** introduce a destructive-red state; Semester has deliberately built zero-red UI.
- **Don't** apply sh-pop-level shadow depth to anything that isn't rendered in a portal (Dialog/Popover) — inline cards top out at sh-2/sh-3.
- **Don't** assume dark mode is implemented: the codebase declares a `dark` custom-variant selector but defines no dark-palette values yet — treat dark mode as unbuilt, not as an existing alternate theme.
