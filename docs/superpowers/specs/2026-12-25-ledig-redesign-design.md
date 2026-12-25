# Ledig: full redesign and new name

Date: 2026-12-25. Status: approved by the owner 2026-12-25. Four details were corrected afterwards while writing the build plan, see "Refinements to the spec" in `../plans/2026-12-25-ledig-redesign.md`.

Reference: `2026-12-25-ledig-prototype.html` in this folder (open it in a browser; everything is clickable, light/dark and desktop/phone). The prototype decides how things look. This document decides how things behave, and wins where they differ.

## Intent

The app looks like "an off-brand Claude product": warm paper, serif headings, terracotta. Replace the whole look, rename the app from Semester to **Ledig**, and simplify how vacations are planned and edited.

Success: one glance at `/planning` answers three questions. How many days do I have left, when is my next vacation, and what does the year look like? When timelogging, it's obvious which kind of day was used on any date.

## Decided by the owner

- Name **Ledig**, palm tree icon, Swedish copy.
- Palette "Parasoll": soft yellow banner on neutral greys. Dark theme uses the same layout with a dark butter banner and **white** banner text.
- Inter. Square day cells with the date inside, 12 months, vacation list beside them.
- Yellow = normal, blue = saved, coral = extra, grey = red day or eve.
- Vacations are edited in a dialog (bottom sheet on phone). Pressing an empty day opens the planning dialog with that day picked.
- A vacation day on a half-day costs a **full** day. This also applies to days already taken or planned. Any workday can be marked as a half-day by hand.
- New users start with Midsummer Eve, Christmas Eve and New Year's Eve free. Any free day (eve, red day or non-working weekday) can be marked as a workday by hand, for people who work it.
- Days about to expire are shown as a quiet line under the vacation list.
- Yearly days can't be set lower than what is already planned.
- No yellow banner in setup.

## Not in this work

- Google login. The login and sign-up pages get the new look and keep email and password. The switch is a separate project, including what happens to existing accounts.
- An English version, calendar sync, sharing.
- Renaming the repo, database, hosting project or domain. Only what users see changes name.

## Look

### Tokens

| Role | Light | Dark |
|---|---|---|
| Page | `#FFFFFF` | `#131312` |
| Dialog, menu | `#FFFFFF` | `#232321` |
| Ordinary workday | `#F8F8F6` | `#1E1E1C` |
| Input, quiet button | `#F0F0EE` | `#32322F` |
| Text / muted text | `#262622` / `#66665F` | `#EDEDE8` / `#A3A39B` |
| Line | `#E4E4E0` | `#33332F` |
| Red day, eve | `#C6C6C1` | `#55554F` |
| Normal, primary button (text on it) | `#FFCE2B` (`#2E2600`) | `#F0C63C` (`#241D00`) |
| Saved (text on it) | `#5F92E8` (`#07152F`) | `#6A99E6` (`#07152F`) |
| Extra (text on it) | `#FF8F78` (`#3B0E03`) | `#EF8A74` (`#330C02`) |
| Banner / its text | `#FFE07A` / `#3B3000` | `#2A2611` / `#FFFFFF` |
| Banner button / its text | `#3B3000` / `#FFE9A3` | `#F0C63C` / `#241D00` |

These replace the "Lera & papper" and "Sommarkväll" tokens. Fraunces and Inter Tight are replaced by Inter. Body text and text on day colours must reach 4.5:1; the existing token/contrast tests are updated to the new values. Past days are deliberately faded and exempt. There is still no red: problems are shown in text, with an icon where the message stands alone.

### Shape and type

- Corners: cells 18 % of their size, buttons and inputs 12 px, menu 20 px, dialogs 26 px, banner 20 px. The banner is inset 12 px (8 px on phone).
- Banner sentence 31 px (28 px on phone), section titles 22 px, body 15–16 px. Weight 600 for headings, tabular numerals throughout.
- Ordinary days step back; past ordinary days lose their box; today has an outline.
- The focus ring shows for keyboard use only.

## Screens

### Year (`/planning`)

1. **Banner:** logo, account button, one sentence and "Planera semester".
   - "Du har 4 dagar kvar." With zero: "Du har inga dagar kvar." With one: "1 dag".
   - Next vacation: "Sommar börjar om 27 dagar." Ongoing: "Sommar pågår till 6 augusti." None: "Ingen ledighet är planerad."
   - Below zero (possible after the half-day change): "Du har planerat 1 dag för mycket."
   - When another year is viewed, the next-vacation sentence is hidden, as today.
2. **Calendar row:** year title with arrows, then the legend with days left per kind: "1 vanlig kvar", "2 sparade kvar", "1 extra kvar", "Röd dag eller afton", "Halvdag" (only when the year has any).
3. **12 months:** 4 × 3 on desktop, 2 columns on phone. Pressing a planned day opens the edit dialog, any other day the planning dialog, also red days, eves and weekends. Arrow-key navigation from the current grid is kept.
4. **"Din ledighet":** one row per vacation with a colour strip, name, dates and kinds. Hovering or focusing a row highlights its days. Empty: "Tryck på en dag i kalendern för att planera din första ledighet."

The year timeline, the monthly counts, the planned total and the separate settings button go away.

**Also on this screen** (the last two are not in the prototype):

- **Vacation year other than 1 January.** The year in the title is a menu with "Semesterår" and "Kalenderår" and the months each covers (changed after the build; two versions side by side were rejected). In vacation-year view the title reads "2027/28", the months start with the month the year starts in, and months in the second year carry their year ("Januari 2028"). It shows whenever the start isn't 1 January (today it only looks at the month, so 15 January is missed). In calendar view a muted line under the legend says "Vanliga dagar gäller semesteråret 1 april 2027 till 31 mars 2028."
- **Expiring days.** Today's timeline flags when saved and extra days expire. That moves to a muted line under "Din ledighet": "1 extra dag går ut 31 dec 2027.", with the kind's colour. One line per batch that has days left and expires within the viewed year. The batch that expires first is counted as used first.
- **Holidays that couldn't be loaded:** the existing warning, with an icon, above the months.
- **Loading another year:** the old year stays, dimmed, until the new one is ready.

### Planning dialog

- Top line says what you get: "4 semesterdagar ger 9 dagar ledigt." The second number is the unbroken stretch, including weekends, red days, eves and already planned days next to it.
- Two months side by side (one on phone). First press picks a day, second press the last day. A third starts over.
- Picked days take the colour of the kind they will use. Days already planned are faded and cost nothing extra.
- Three tiles choose which kinds may be used. In use: ticked box, coloured border and tint. Skipped: empty box and "används inte". At least one stays on. Order is unchanged: saved, normal, extra, and earliest expiry first within a kind.
- "Namn (valfritt)", max 60 characters as today. An unnamed vacation is shown as "Ledigt".
- Too few days: "9 semesterdagar behövs, men du har 4." with a suggestion, and the button is disabled. Days in another vacation year are checked against that year's own allowance. The dialog reaches one month before and three months after the year on screen.
- With a single unplanned day picked, a quiet button to the left changes what kind of day it is:
  - ordinary workday: "Gör till halvdag"
  - half-day: "Inte halvdag"
  - free day: "Gör till arbetsdag" (the top line says why it's free: "Midsommarafton, 25 juni. Du är redan ledig då.")
  - free day already marked as a workday: "Gör till ledig dag"

  It saves at once, closes the dialog and offers undo.

### Edit dialog

- Name, start and end (moved one workday at a time), the days, and tiles for switching every day to one kind. Pressing a single day switches its kind.
- Nothing is saved until "Spara". "Ta bort" deletes the vacation and offers undo.
- Moving an edge stops at the neighbouring vacation.
- A vacation is still derived from planned days, not stored as its own thing. Two different names next to each other stay two vacations (the current rule; the prototype merges them).

### Settings

One scrolling dialog with four parts: Varje år, Sparade och extra dagar, Arbetsdagar, Halvdagar och aftnar.

- Saved **and** extra days can be added here. Today only extra can.
- Yearly days can't go below the most normal days planned in any vacation year from the current one on. The row says why.
- A batch with planned days can't be removed or reduced below what's used. The message names the vacations.
- These limits only stop someone from going lower. A number that is already too low after the half-day change can be left as it is while other settings are saved.
- Half-days are one choice: "Inga halvdagar", "Före varje röd dag", "Bara vissa dagar". "Aftnar: Lediga utan semester" is its own switch, on for new users, and no longer depends on half-days. Its help text says that single days can be marked in the calendar.

### Account menu

Name, email, "Utseende" (Ljust, Mörkt, Auto, with icons), Inställningar, Logga ut.

### Setup (`/onboarding`)

Three steps without a banner. A plain heading follows the answers: "Du får 25 dagar om året.", "Du jobbar måndag till fredag.", "Du har 39 dagar att ta ut." Fields are the same components as in settings. The last button is "Visa mitt år".

### Login, sign-up and landing page

Same functions as today in the new look. The landing page is the banner with a headline and one button above a real example year, clearly marked "Ett exempel".

## Behaviour and data

### Half-days and marked days

A half-day becomes a **mark in the calendar**, not a price. Every charged day costs 1; unmarked red days, eves that are off and non-working days cost 0. This replaces the rule in `CLAUDE.md` and `PRODUCT.md`.

- New table `day_marks (user_id, date, kind, primary key (user_id, date))`, where `kind` is `half` or `work`. A mark beats every rule for that date: `half` is a workday shown as a half-day, `work` is an ordinary workday. Without a mark the rules decide.
- "Inte halvdag" on a day the rule made a half-day saves `work`. "Gör till arbetsdag" on a free day also saves `work`. Going back to what the rules say removes the mark.
- Marked workdays cost 1 like any other. They also end the unbroken stretch in "ger 9 dagar ledigt".
- A day with a planned vacation can't be marked; the vacation is edited instead. A red day keeps its name in the tooltip even when it's a workday.
- `planned_days.is_half_day` stops being read or written.
- The "manual" rule goes away, since marking by hand always works.
- `numeric(5,1)` stays, so an existing batch of 4,5 days still works and shows as 4,5. New amounts are whole days.

### Migration (applied by hand, in this order)

1. Create `day_marks`.
2. Copy planned days that are marked as half-days into it as `half`, so the marks are kept.
3. Turn on "eves are free" for all existing users and make it the default. The holiday service lists the three eves as public holidays, so they are free for everyone today whatever the setting says. This keeps it that way.
4. Change the "manual" rule to "no automatic half-days".

**Consequence:** a day that cost 0,5 costs 1 after the change, including past days. Balances can drop, in rare cases below zero. Nothing is deleted, and the banner says how many days too many are planned. The old column is dropped in a later migration, once the new version has run without problems.

### Server actions

- `planRangeAction`: same input and order of kinds; costs are now 0 or 1. Days already planned keep their kind and name (today they can be moved to another kind without notice).
- New `saveVacationAction`: saves a whole edit (removed, added and changed days, kinds, name) in **one transaction**, or nothing. It checks that the vacation still looks the way it did when the dialog was opened, and otherwise asks the user to open it again. Undoing an edit or a delete uses the same action.
- New `setDayMarkAction`: sets or clears one mark. Clearing or setting is refused if the day has a planned vacation.
- `saveSettingsAction`: also accepts new saved batches and enforces the lower limit on yearly days.
- `planDayAction` and `removePlannedDayAction` are removed when nothing uses them.
- Kept: the server picks the exact batch and never trusts a cost from the browser, "today" is Europe/Stockholm, planning and settings calls lock the user's settings row, and balances are re-read after each change.

### Errors

A failed save keeps the dialog open with everything the user entered and shows the message above the buttons. Undo that fails says so and re-reads the year.

## Accessibility

Every control has a Swedish name; day cells are read as "torsdag 24 juni, extra semesterdag". Colour is never the only signal: the kind is also in the tooltip, the spoken label and the vacation list. Dialogs keep focus inside, close with Escape and return focus. Reduced motion is respected.

## Order of work

Each step leaves the app working and passes `npx tsc --noEmit`, `npm test`, `npm run lint` and `npm run build`.

1. **Rules and data:** half-day cost, day marks, migration file, server actions, tests.
2. **Foundation:** tokens, Inter, shared components (dialog, tiles, number field, switch, inputs).
3. **Year screen** with the account menu.
4. **Planning and edit dialogs**, replacing the day editor.
5. **Settings and setup**, sharing components.
6. **Login, sign-up, landing page**, name and icon everywhere.
7. **Clean-up:** delete unused components, tokens and tests; rewrite `DESIGN.md`; update `PRODUCT.md` and `CLAUDE.md`.

All of it is released together, since the old and new look don't mix. The migration runs just before the release.

## Testing

- Pure logic: classifier with both kinds of marks and all rules, vacation years starting on other dates (including 29 February), allocation at cost 0/1, unbroken-stretch count, yearly lower limit, edit diff, banner sentences in every case.
- Token contrast in both themes.
- Rendering tests for the dialogs' states (nothing picked, enough, too few, across two vacation years).
- In a browser: each screen at desktop and 390 px, light and dark, keyboard only, no sideways scrolling.
- Never against the live database.
