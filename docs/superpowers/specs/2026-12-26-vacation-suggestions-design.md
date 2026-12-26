# Suggestions in "Planera semester"

Date: 2026-12-26. Status: approved by the owner 2026-12-26.

Reference: `2026-12-26-vacation-suggestions-prototype.html` in this folder (open it in a browser and press through it). The prototype decides how things look. This document decides how things behave, and wins where they differ.

## Intent

Some dates give far more time off per vacation day than others, but today you have to find them yourself. In May 2027, 4 days give 9 days off around Kristi himmelsfärd. Ledig already knows the red days, the working days and the days left, so it can point these dates out.

Success: someone who isn't sure when to take time off opens the dialog, presses one button, and sees only dates that are clearly worth it. Someone who already knows their dates isn't disturbed.

## Decided by the owner

- Suggestions live inside the "Planera semester" dialog. They are never shown by default: the user asks for them with a button beside the question.
- The button has small day tiles as its icon.
- Only specific dates with a clear gain: the fewest vacation days for the most days off in a row. Ordinary weeks are never suggested.
- No suggestions for a year means no button.
- Each suggestion is a card with a small calendar of the days off.

## Not in this work

- A plan for the whole year, or wishes such as "two weeks in July" or months to avoid.
- Suggestions in the calendar, under "Din ledighet" or on the landing page.
- Suggesting days to save for next year, or suggestions built around days that expire.
- Any change to the database, the server actions or what is stored.

## Which dates are suggested

A candidate is a run of 1 or more workdays in a row, with nothing but free days between them. Its **cost** is the number of workdays. Its **days off** is the unbroken stretch from the day after the previous workday to the day before the next one, the same number the dialog already shows.

A candidate is suggested when all of this is true:

1. **It beats a year without red days.** The same number of days off would cost at least one vacation day more if there were no red days or free eves. The difference is what it **saves**. This is counted from the user's own working days, so a four-day week is compared with itself.
2. **It gives at least two days off per vacation day.** This removes long vacations that only happen to touch a red day, such as 10 days for 17 around Midsummer.
3. **It starts today or later,** counted from the first vacation day, and that day is in the year on screen. The stretch may continue into the next year.
4. **The days can be paid for** with what's left, all kinds included, by the same rules as when planning (`assignDays`).
5. **It doesn't touch planned vacation.** If the stretch contains a planned day or lies right against one, it's left out: that opening is already used.
6. **The whole stretch and the workdays on both sides are loaded,** so that it's never cut off and counted wrong.

They are sorted into three lengths by days off: **Långhelg** 4–8, **En vecka** 9–13, **Två veckor** 14–18. Longer ones aren't suggested.

Within each length, the best is chosen first: most saved, then most days off per vacation day, then fewest half-days used (a half-day costs a whole vacation day), then earliest. A candidate whose stretch overlaps one already chosen is dropped, so each opening is shown once. The chosen ones are listed in date order.

If holidays could not be loaded (`holidayWarning`), nothing is suggested, because the numbers could be wrong.

### What it gives

Checked with the app's own day classifier and real holidays for 2026–2036, Monday–Friday, free eves. For 2027, on 1 January with all days left:

| Långhelg | En vecka | Två veckor |
|---|---|---|
| Trettonhelgen, 4–5 jan: 2 → 7 | Trettonhelgen, 4–8 jan: 4 → 11 | Trettonhelgen, 4–13 jan: 7 → 14 |
| Påsk, 30 mar: 1 → 5 | Påsk, 30 mar–2 apr: 4 → 10 | Påsk, 22 mar–2 apr: 8 → 16 |
| Kristi himmelsfärd, 7 maj: 1 → 4 | Kristi himmelsfärd, 3–7 maj: 4 → 9 | Jul och nyår, 27 dec–7 jan: 8 → 17 |
| Midsommar, 28 jun: 1 → 4 | Midsommar, 21–24 jun: 4 → 9 | |
| Jul, 27 dec: 1 → 4 | Jul och nyår, 27–30 dec: 4 → 10 | |
| Nyår, 30 dec: 1 → 4 | | |

Every full year in that period has between 2 and 8 suggestions per length. The button is therefore missing mainly for past years, at the very end of a year, and when the days are used up or the openings are already planned. For 2026 it's still there on 26 December (28–30 dec: 3 → 11) and gone on 31 December.

### Names

A suggestion is named after the red days and free eves it uses, meaning those on the user's working weekdays:

| Contains | Name |
|---|---|
| Julafton, Juldagen or Annandag jul, together with Nyårsafton or Nyårsdagen | Jul och nyår |
| Julafton, Juldagen or Annandag jul | Jul |
| Trettondedag jul | Trettonhelgen |
| Nyårsafton or Nyårsdagen | Nyår |
| Långfredagen, Påskdagen or Annandag påsk | Påsk |
| Kristi himmelsfärdsdag | Kristi himmelsfärd |
| Midsommarafton or Midsommardagen | Midsommar |
| Sveriges nationaldag | Nationaldagen |
| anything else | the red day's own name |

The first row that matches wins. "Trettondedag jul" must not count as Christmas.

## The dialog

**When it opens** it looks as today, with "Visa förslag" to the right of the question. On a phone the button gets its own full-width row under the text. It's shown only while no day is picked and the year has at least one suggestion. Opening the dialog by pressing a day therefore shows no button until that day is cleared.

**"Visa förslag"** replaces the calendar, the kinds and the name field with the list:

- Headline "Förslag på ledighet", text "Tryck på ett förslag för att fylla i dagarna.", and the button "Visa kalendern" in the same place.
- `Segmented` with the lengths that have suggestions. It opens on "En vecka" when there is one, otherwise on the first. With only one length there's no choice to show.
- One card per suggestion, three beside each other. An empty spot at the end stays empty. On a phone there's one card per row, with the text to the left of the calendar and the name on the same line as the weekday letters. (Decided after the first build; the prototype still shows two per row.)
- A card has the grey of a button and an arrow after the name, and gives a little when pressed.
- A card has the name, the dates of the vacation ("3–7 maj"), a small calendar, and the result: "9 dagar ledigt" with "4 semesterdagar" under it.
- The small calendar runs Monday to Sunday with weekday letters above, and draws only the days of the stretch. The days look as in the year: the colour of the kind that would pay, grey for red days and free eves, only the date for weekends. The whole card is the button.
- "Avbryt" as usual. "Planera" is disabled until a suggestion is chosen.

**Pressing a suggestion** brings the calendar back on the right month with the dates picked, all kinds in use, and the suggestion's name in the name field unless the user has typed one. From there everything is as today: change dates, kinds or name, then press "Planera". Nothing is saved before that, and "Ångra" works as usual.

The text under the headline then has a link, "Andra förslag", back to the list. It clears the picked dates, and the name if it came from the suggestion. Picking other days in the calendar removes the link and clears such a name too.

The dialog always opens on the calendar. The choice isn't remembered.

**Keyboard and screen readers:** the list and the calendar replace each other, so focus moves to the headline each time. The small calendars are hidden from screen readers. A card is read as "Påsk, 30 mar–2 apr, 10 dagar ledigt, 4 semesterdagar".

**The icon:** four small tiles: normal, normal, grey, normal. Vacation around a red day. The button is otherwise an ordinary grey one, with no badge or animation. `DESIGN.md` says yellow means normal days, which still holds, since the tiles show vacation days.

## How it's built

- `src/lib/suggestions.ts`, pure and safe in the browser: takes the day map, pools, planned days, vacation year, working days, today, and the first and last date on screen. Returns the suggestions per length. It counts from the day map, so marks made by hand and the eve setting are included.
- `PlanDialog` works the suggestions out once when it opens, from the same frozen data as the rest of the dialog. `DashboardClient` passes the first and last date on screen, which it already has.
- `suggestion-list.tsx` in `planning/_components` draws the length choice and the cards, with the day cells from `day-labels.ts`.
- Saving uses `planRangeAction` unchanged. The server still decides cost and batch.
- `DESIGN.md`, `PRODUCT.md` and the code map in `CLAUDE.md` are updated.

### Tests

- 2027 gives exactly the table above.
- 2030 and 2035, where red days lie close together, give one suggestion per opening.
- Ordinary weeks and ordinary long weekends never appear.
- Each of these removes the right suggestions: planned days, too few days left, dates that have passed, a day marked as a workday, eves that aren't free.
- A Monday–Thursday week is compared with itself.
- Christmas works across New Year, and a vacation year starting in April draws from the right year's days.
- For every suggestion, cost and days off are the same as `previewPlan` shows.
- The button is missing when there are no suggestions, and when holidays couldn't be loaded.

## Approaches considered

- **Inside the dialog, on request (chosen).** Helps at the moment of asking "when?", and reuses all of planning. It's only seen by those who open the dialog.
- **In the year itself.** Easier to discover, but a permanent extra layer on a calendar that should be calm.
- **A plan for the whole year.** Does the most, but without many wishes it gives poor plans: free to spend 25 days, it chose January, Easter and Christmas and no summer.

For how a suggestion looks, a row of small tiles had no dates, a row of dated days didn't fit two weeks on a phone, and a big number hid why the dates are good. Small calendars look like the rest of the app and work for every length and screen.

For the way in, two tabs made suggestions as prominent as picking days and added a row every time. Buttons for lengths under the calendar showed one suggestion at a time, so they couldn't be compared.

## Calls made while writing, approved with the design

1. The limit of two days off per vacation day.
2. Openings next to planned vacation are left out, rather than suggested as a way to extend it.
3. The lengths are kept as a choice, but only those with suggestions are shown.
4. The line about what an ordinary week costs is gone.
5. Suggestions follow the year on screen. In late December, next year's are found by stepping to next year.
