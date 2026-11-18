# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual employees planning their own vacation days — not HR admins or team managers. The product is Sweden-only by design: Swedish weekdays, Swedish national holidays, and a Swedish-language UI throughout — not a multi-market product with Sweden as the default. Swedish-market terms are load-bearing product vocabulary, not incidental: "kollektivavtal" (collective bargaining agreement), "sparade dagar" (stored/carried-over days). The user's situation: they've just started a job, hit a new accrual year, or simply want to stop losing track of scattered leave — normal allocation, carried-over days, and ad-hoc extra grants — and see it all against the calendar at once.

## Product Purpose

Semester lets a single employee configure their vacation entitlement (annual allocation, working pattern, half-day rules, carryover, extra batches) once, then plan and track time off against it on a year-view heatmap. Success is a user who can look at one grid and immediately know what's available, what's planned, and what's left — without spreadsheets or guessing against their kollektivavtal's rules.

## Positioning

"Hela semesteråret, på ett ställe." ("The whole vacation year, in one place.") The mechanism a competitor would have to copy wholesale, not approximate: three independently-tracked day pools (normal / stored / extra) rendered as one unified color-coded heatmap, with half-day eves computed automatically from each user's own half-day rule and Swedish national holidays fetched and cached rather than hardcoded by date. The landing page is a single screen (headline, one button, a large demo heatmap). Its copy (Swedish-language) frames this in the same spirit as the original English positioning — "every state one color," "three pools, one budget," "half-days that match your kollektivavtal," "national holidays, fetched for you."

## Operating Context

- Onboarding is a three-step wizard (semesterår: annual days + accrual start → regler: half-day rule + working days, Mon–Fri by default → sparade och extra dagar, skippable) that writes directly to `user_settings` and `vacation_day_pools`, then lands the user in the main view, which fetches and caches the needed holidays server-side. There is no welcome or confirmation screen. The save is atomic: a failed save shows an inline error and the wizard stays reachable.
- The main view (`/planning`) is the daily-use surface: a card-less summary band (days left, planned, a year timeline of the breaks with expiry flags, and the Planera semester action) above one dense 12-month year grid with ‹ year › navigation, a Semesterår/Kalenderår toggle only when the accrual start is not 1 January, a one-line legend and a rail listing the breaks. Day dates are shown in tooltips; there is no separate month view. Settings opens from a cog in the header; an avatar menu holds name, email, theme (system/light/dark) and sign-out. The page is desktop-first (container up to 1536px); below `lg` the grid shows fewer months per row (down to two on a phone), the break list moves under it, and the day editor becomes a bottom sheet.
- Two viewing modes: calendar year (Jan–Dec) and accrual year (starting on the user's own accrual month and day). The normal pool's allowance is always counted per accrual year, even in calendar view; the summary says which accrual year the balance refers to.
- Pools are chosen by the server, not the user's click target: a plan names a pool *type* and the server draws from the earliest-expiring pool of that type that is accrued, unexpired and has capacity. Users may have several stored and extra pools.
- "Today" is always Europe/Stockholm.
- Day-level interaction is a popover (single day) or a modal (date range) — both write through server actions and validate pool balance before allowing save, blocking overdraws with an inline warning. Range planning charges exactly like single days (half-day eves 0.5, full-day-off eves and holidays free); failures show a small notice and roll back only the affected day.
- Settings are edited post-onboarding via a dedicated modal (allocation, rules, stored and extra pools). A pool that still has planned days cannot be deleted; the modal explains why and lists the affected dates.
- Employer-facing distrust is an explicit, stated concern: a sign-up footnote promising "Vi delar aldrig dina dagar med din arbetsgivare" ("We never share your dates with your employer") was removed from the sign-up page; a landing FAQ addressing it was part of the original brief but is not currently built. This is a users need to feel safe planning honestly, not a technical access-control feature to build.

## Capabilities and Constraints

- Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, `@base-ui/react` + shadcn components, Neon Postgres (raw SQL via `@neondatabase/serverless`), Neon Auth.
- All day-count arithmetic is decimal (`numeric(5,1)`) to support half-days (0.5 units).
- Half-day-eve status is computed from `half_days_enabled`, the half-day rule and the red days — never stored as its own row. Only red days trigger it: for a red day on Tuesday–Saturday the eve is the half day, on a Sunday the preceding Friday is, on a Monday there is none. "Eves are full days off" (Dec 24, Dec 31, Midsummer Eve) only applies when half-days are enabled.
- National holidays come from the Nager.Date public API (Sweden only), cached per year in `national_holidays`; fetched the first time a year is needed (with a timeout, and only cached when complete). If a year cannot be loaded the UI warns instead of guessing.
- No calendar sync (Google/Outlook) exists today — do not imply otherwise in copy.
- Monetization beyond the beta period is an open decision: currently "free during beta, no card," with no confirmed pricing model or paid-tier plan.
- No confirmed accessibility standard beyond general good practice — not a compliance-driven product at this stage.

## Brand Commitments

- Name: Semester. There is no company entity; the footer reads "© {year} Emil Carlsson" and links to emilcarlsson.se. "Made in Stockholm" is fine copy.
- Sun logo + wordmark, used consistently across auth pages, onboarding, and the main view header.
- Terminology commitments carried in product copy, not just internal naming: "sparade dagar", "kollektivavtal", "halvdag".
- Tone: calm, concrete, slightly warm — short declarative headlines ("Your year is set.", "Let's lay out your year.") over hype language.

## Evidence on Hand

- The design source of truth is `DESIGN.md` and `src/app/globals.css`; the older reference screenshots, HTML mockups and `semester-dev-plan.md` were deleted in the 2026-11 cleanup. Owner decisions from that pass are in `tasks/todo.md`.
- No real customer testimonials, press, case studies, or usage data exist yet; the landing page's "star rating + pull quote" is a design placeholder, not confirmed evidence — future work must not treat it as real without the user supplying actual content.

## Product Principles

- One glance beats one report: the heatmap, not a table or export, is the primary way a user understands their year.
- Pools stay legible individually even while being spent as one budget — normal, stored, and extra never blur into an undifferentiated number.
- Rules follow the user's actual employment terms (kollektivavtal, working days, half-day policy) rather than a fixed universal default.
- Trust is a stated product requirement, not an implementation detail — planning should never feel like it's visible to an employer.
- The product is deliberately single-market: Swedish weekdays, holidays, and language are hardcoded rather than configurable — scope is a design choice, not a gap to fill with multi-country support.
