# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual employees planning their own vacation days — not HR admins or team managers. The product is Sweden-only by design: Swedish weekdays, Swedish national holidays, and a Swedish-language UI throughout — not a multi-market product with Sweden as the default. Swedish-market terms are load-bearing product vocabulary, not incidental: "kollektivavtal" (collective bargaining agreement), "sparade dagar" (stored/carried-over days). The user's situation: they've just started a job, hit a new accrual year, or simply want to stop losing track of scattered leave — normal allocation, carried-over days, and ad-hoc extra grants — and see it all against the calendar at once.

## Product Purpose

Semester lets a single employee configure their vacation entitlement (annual allocation, working pattern, half-day rules, carryover, extra batches) once, then plan and track time off against it on a year-view heatmap. Success is a user who can look at one grid and immediately know what's available, what's planned, and what's left — without spreadsheets or guessing against their kollektivavtal's rules.

## Positioning

"Ditt år, på en enda blick." ("Your year, in a single glance.") The mechanism a competitor would have to copy wholesale, not approximate: three independently-tracked day pools (normal / stored / extra) rendered as one unified color-coded heatmap, with half-day eves computed automatically from each user's own half-day rule and Swedish national holidays fetched and cached rather than hardcoded by date. The landing page is a single screen (headline, one button, a large demo heatmap). Its copy (Swedish-language) frames this in the same spirit as the original English positioning — "every state one color," "three pools, one budget," "half-days that match your kollektivavtal," "national holidays, fetched for you."

## Operating Context

- Onboarding is a three-step wizard (semesterår: annual days + accrual start → regler: half-day rule + working days, Mon–Fri by default → sparade och extra dagar, skippable) that writes directly to `user_settings` and `vacation_day_pools`, then fetches that year's holidays before landing the user in the main view. There is no welcome or confirmation screen.
- The main view (`/planning`) is the daily-use surface: a two-row, 12-month heatmap with a card-less summary row (days left, planned, ‹ year › navigation, Semesterår/Kalenderår toggle only when the accrual start is not 1 January, and the Planera semester action), the heatmap, and a one-line legend. Settings opens from a cog in the header; an avatar menu holds name, email and sign-out.
- Two viewing modes: calendar year (Jan–Dec) and accrual year (shifted to the user's own accrual month).
- Day-level interaction is a popover (single day) or a modal (date range) — both write through server actions and validate pool balance before allowing save, blocking overdraws with an inline warning.
- Settings are edited post-onboarding via a dedicated modal (allocation, work schedule).
- Employer-facing distrust is an explicit, stated concern: the sign-up footnote promises "Vi delar aldrig dina dagar med din arbetsgivare" ("We never share your dates with your employer"), and the landing FAQ addresses "Kan min arbetsgivare se vad jag planerar?" ("Can my employer see what I plan?") directly. This is a users need to feel safe planning honestly, not a technical access-control feature to build.

## Capabilities and Constraints

- Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, `@base-ui/react` + shadcn components, Neon Postgres (raw SQL via `@neondatabase/serverless`), Neon Auth.
- All day-count arithmetic is decimal (`numeric(5,1)`) to support half-days (0.5 units).
- Half-day-eve status is computed at render time from `half_days_enabled` and each holiday's preceding working day — never stored as its own row.
- National holidays come from the Nager.Date public API (Sweden only), cached per year in `national_holidays`; re-fetched when a new year is first viewed.
- No calendar sync (Google/Outlook) exists today — the landing FAQ names this gap explicitly rather than hiding it.
- Monetization beyond the beta period is an open decision: currently "free during beta, no card," with no confirmed pricing model or paid-tier plan.
- No confirmed accessibility standard beyond general good practice — not a compliance-driven product at this stage.

## Brand Commitments

- Name: Semester. Company name in footer copy: "Semester AB", "Made in Stockholm."
- Sun logo + wordmark, used consistently across auth pages, onboarding, and the main view header.
- Terminology commitments carried in product copy, not just internal naming: "sparade dagar", "kollektivavtal", "halvdag".
- Tone: calm, concrete, slightly warm — short declarative headlines ("Your year is set.", "Let's lay out your year.") over hype language.

## Evidence on Hand

- Full design reference set exists at `design/screens/*.png` (auth, onboarding steps 1–5, main view, day popover, plan-vacation modal, settings modal, landing page) and `design/tokens/*.png` (token sheet, component map), plus a static HTML reference for the main view at `design/html/`.
- `semester-dev-plan.md` is a phase-by-phase build brief that doubles as a detailed product/UX spec — treat it as strong supporting evidence for future work, not as this file's replacement.
- No real customer testimonials, press, case studies, or usage data exist yet; the landing page's "star rating + pull quote" is a design placeholder, not confirmed evidence — future work must not treat it as real without the user supplying actual content.

## Product Principles

- One glance beats one report: the heatmap, not a table or export, is the primary way a user understands their year.
- Pools stay legible individually even while being spent as one budget — normal, stored, and extra never blur into an undifferentiated number.
- Rules follow the user's actual employment terms (kollektivavtal, working days, half-day policy) rather than a fixed universal default.
- Trust is a stated product requirement, not an implementation detail — planning should never feel like it's visible to an employer.
- The product is deliberately single-market: Swedish weekdays, holidays, and language are hardcoded rather than configurable — scope is a design choice, not a gap to fill with multi-country support.
