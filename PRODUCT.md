# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual employees planning their own vacation days — not HR admins or team managers. The product is Sweden-only by design: Swedish weekdays, Swedish national holidays and Swedish vacation rules — not a multi-market product with Sweden as the default. Most users read Swedish. The English version is for people who work in Sweden but don't. Swedish-market terms are load-bearing product vocabulary, not incidental: "kollektivavtal" (collective bargaining agreement), "sparade dagar" (stored/carried-over days). The user's situation: they've just started a job, hit a new accrual year, or simply want to stop losing track of scattered leave — normal allocation, carried-over days, and ad-hoc extra grants — and see it all against the calendar at once.

## Product Purpose

Ledig lets a single employee set up their vacation once (days per year, working days, half-days, saved and extra days), then plan and follow it on a year view. Success is a user who looks at one screen and knows how many days are left, when the next vacation is and what the year looks like, without spreadsheets. When reporting time, it's obvious which kind of day was used on any date.

## Positioning

"Full koll på dina semesterdagar.", in English "Stay on top of your vacation days." Three kinds of days (vanliga, sparade, extra) are counted separately but shown in one calendar, with half-days worked out from the user's own rule and Swedish holidays fetched rather than hardcoded. The landing page is a banner with a headline and one button above an example year that visitors can plan in without logging in. Nothing they do there is saved.

## Operating Context

- **Setup** is three steps without a banner: days per year and when the vacation year starts, working days and half-days, saved and extra days (can be left empty). A plain heading follows the answers ("Du får 25 dagar om året."). The save is atomic: a failed save keeps every answer and shows the message above the buttons.
- **The year** (`/planning`) is the daily surface: a banner with one sentence (days left, next vacation) and "Planera semester", then twelve months with dates in square cells and the list "Din ledighet" beside them. A phone shows one big month per row, starting with this month, and the list below. The legend says how many days are left per kind. Days about to expire are a quiet line under the list, and the banner says when days are about to be lost. Settings, theme, language, account (export, other logins, deletion), problem reports and logout are in the account menu.
- **Planning** happens in a dialog, opened by the button or by pressing a free day. It says what you get ("4 semesterdagar ger 9 dagar ledigt.") and lets the user leave out kinds of days. "Visa förslag" lists dates where red days give much time off for few vacation days, and pressing one fills in the dialog. Ordinary weeks are never suggested, and without good dates in the year the button isn't there.
- **Editing** happens in a dialog, opened by pressing a planned day or a row in the list: name, first and last day, kind per day, removing single days, delete. Pressing a day goes through the kinds and then removes it. A day removed in the middle, for example when ill, leaves two vacations with the same name, and the dialog says so before saving. Every change can be undone right after.
- **Marking days:** any workday can be marked as a half-day, and any free day (red day, eve, non-working weekday) as a workday, for people whose job differs from the rules.
- **Two views** when the vacation year doesn't start on 1 January: Semesterår and Kalenderår. Normal days are always counted per vacation year, and the calendar view says which one.
- Normal days are used first, then saved, then extra. Saved days that expire before the vacation year ends go before the normal ones.
- Days per year can change from one vacation year to the next, without changing earlier years.
- Normal days left at the end of a vacation year are saved to the next one, as far as the law allows. It can be turned off, and any number that is left can be saved by hand: agreements differ, so only the days themselves set the limit. What was saved from an old year never changes afterwards by itself.
- The server picks the exact batch: the one that expires first and still has days. A user can have several batches of saved and extra days.
- "Today" is always Europe/Stockholm.
- **Language:** a first visit follows the browser, and Swedish wins if it's anywhere in the browser's list. Changing it takes one press, before and after login, and is remembered in that browser. Holidays, rules and what the user has typed stay the same.
- Trust: users need to feel safe planning honestly. Nothing is shared with an employer. Everyone can download or delete everything, and the privacy page says what is saved in plain words.

## Capabilities and Constraints

- Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, `@base-ui/react`, Neon Postgres (raw SQL via `@neondatabase/serverless`), Better Auth with Google login only.
- **A vacation day always costs one whole day, also on a half-day.** Amounts are `numeric(5,1)` so that an existing batch of 4,5 days still works; new amounts are whole days.
- Half-days are only information in the calendar. They come from the user's rule (none, before every red day, before certain days) or from a mark on a single day.
- Midsummer Eve, Christmas Eve and New Year's Eve are free by default. That's one switch, independent of half-days.
- Limits: days per year can't go below what's already planned, and a batch with planned days can't be removed or lowered below what's used.
- National holidays come from the Nager.Date API (Sweden only), cached per year in `national_holidays`. If a year can't be loaded the UI warns instead of guessing.
- No calendar sync or sharing. Don't imply otherwise in copy.
- Pricing is an open decision.

## Brand Commitments

- Name: **Ledig**. It means "off work" and "free". There is no company; the footer reads "© {year} Emil Carlsson" with links to emilcarlsson.se, the privacy page and the terms.
- Palm tree logo and the palette "Parasoll" (see `DESIGN.md`).
- Words: "vanliga", "sparade" and "extra" days, "halvdag", "röd dag", "afton", "ledighet". In English "regular", "saved" and "extra" days, "half-day", "public holiday", "eve", "time off".
- Tone: short, concrete, slightly warm sentences that say the result.

## Evidence on Hand

- The design source of truth is `DESIGN.md` and `src/app/globals.css`. The owner's decisions from the 2026-12 redesign are in `docs/superpowers/specs/2026-12-25-ledig-redesign-design.md`.
- No customer testimonials, press or usage data exist. Never invent any.

## Product Principles

- One glance beats a report: the calendar is how a user understands their year.
- Normal, saved and extra days never blur together.
- Rules follow the user's actual job, and a single day can always be marked by hand when the rules are wrong.
- Function beats decoration.
- One market on purpose: Swedish weekdays, holidays and rules are built in, in both languages.
