# When the vacation year changes

Date: 2026-12-26. Status: approved by the owner 2026-12-26.

Reference: `2026-12-26-vacation-year-change-mockups.html` in this folder. The mockups decide how things look. This document decides how things behave, and wins where they differ.

## Intent

Three problems have the same cause: Ledig doesn't know which days belong to which vacation year.

- **A.** Unused normal days vanish when a new vacation year starts, without a warning or a way to keep them. Saved days that expire just after the year on screen aren't mentioned. A past year says "Du har 25 dagar kvar."
- **B.** Days per year is one number for every year, so a raise for 2027 also changes 2026.
- **C.** Saved and extra days can't be used for dates before they were added.

Success: someone plans 2027 and their leftover days from 2026 are simply there, as saved days. In December they're told about the days that would be lost, and only those. Old years stay as they were.

**It would be a failure if** Ledig showed days people don't have, counted a day twice, changed a past year without being asked, or refused something a real agreement allows.

## Decided by the owner

- Leftover normal days are saved automatically, as far as that's allowed, and used as saved days when the next year is planned.
- A setting turns automatic saving off. It's on by default, because agreements differ and not everyone wants it.
- Planning uses normal days first (see "Which days are used first").
- The data model (option 2 below), the warning in the banner and two rows for days per year.

## Not in this work

- The edit dialog, the calendar grid's layout and `use-year.ts`. Other threads own them.
- Collective agreements as presets, notice to the employer, and vacation pay.
- Saving extra days, or moving saved days from one batch to another.
- Changing days per year for years further back than the previous one.

## The law, and how strict Ledig is

[Semesterlagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/) 18 §: days beyond 20 paid days may be saved, they must be used within five years from the end of the year they were saved in, and nothing may be saved in a year when saved days are taken. Agreements differ: [Uppsala University](https://www.uu.se/medarbetare/anstallning/sjukfranvaro-semester-och-ledigheter/semester) has a cap of 30 saved days and mentions no five-year limit.

**Principle: what Ledig does on its own follows the law. What the user does by hand is only limited by how many days are left.**

## Saving automatically

### How many

For a vacation year Y, the number saved is the smaller of:

- the normal days left in Y, in whole days
- the highest number per year: days per year minus 20 (never below 0), or the user's own number from settings

Nothing is saved automatically when any of these is true:

1. The setting is off.
2. No normal day is planned in Y. Without this, someone who has just joined would get days that may not exist.
3. A saved day is used on a date in Y.
4. The user has already decided for Y by hand, also when they chose 0.
5. Y ended before this was released (a constant date in the code). Nobody gets days from an old year because of an update.
6. A hand-made saved batch was added between three months before and three months after the end of Y. The leftover days may already be in it, so Ledig asks instead (see "What the user sees").

Y can be the current vacation year or one that has ended. The year after next is never filled from a year that hasn't started.

### How it's counted

- The saved days form a batch named "Från {Y}" (or "Från 2026/27"), usable from the first day of the next vacation year, expiring five years after the end of Y.
- **Nothing is written until it's needed.** Until then the batch is worked out from the year. The row is created the first time a day from it is planned, in the same transaction.
- **An automatic batch keeps following its year.** Y and its batch share the same days:
  - Left in Y = days per year − normal days planned in Y − days planned from the batch.
  - Left in the batch = the smaller of what's left in Y and the highest number minus what's already planned from the batch.
- So a saved day that isn't planned can still be used in Y, and neither side can go below zero because of the other. One vacation over New Year uses the same shared count.
- If one of the reasons above appears after days have been planned from the batch, the batch shrinks to those days. They are never taken away.
- Both years show the shared days: 2026 has 7 left, 2027 has 5 saved. That's correct, since either can use them.

### When it stops following

An automatic batch becomes an ordinary one with a fixed number when:

- the user changes its number or expiry date
- settings are saved after Y has ended. The batches of ended years are fixed **before** the new settings are applied, so a raise, a new limit, another start of the vacation year or turning saving off never changes what was saved from an old year.

After that, Y has the batch's whole number fewer days.

### By hand

"Spara dagar" and "Ändra" open the same small dialog: number (0 up to what's left, never below what's already planned from the batch) and an optional expiry date. From "Spara dagar" in the banner it starts at every whole normal day that is left, since the banner warns about the days that are not saved. From "Ändra" it starts at the number that is saved now, and saving without a change leaves the batch automatic. The change is one action, `saveLeftoverAction({ year, days, expiryDate })`, with "Ångra" in the toast. Undo restores exactly what was there, including "automatic", and is refused if days from the batch have been planned in the meantime.

## Which days are used first

1. Saved days that expire before the end of the vacation year the planned day is in
2. Normal days
3. Other saved days
4. Extra days

Before this, saved days always went first. That worked against automatic saving, because the law doesn't allow saving in a year when saved days are used. With 25 days in 2027, 5 saved from 2026 and 23 days off, saved first leaves 7 normal days that aren't saved. Normal first leaves the 5 from 2026 and saves 2 more.

A kind that is turned off in the planning dialog is still skipped. The dialog says "Vanliga dagar används först.", or "Sparade dagar som går ut används först." when that is what happens. Days that are already planned keep their kind. The example on the landing page follows the same order.

## What the user sees

- **Banner, last two months of the vacation year:** if some normal days won't be saved, the sentence about the next vacation is replaced: "Du har 12 dagar kvar. 2 av dem gäller till 31 december." There's also a quieter button, "Spara dagar". With automatic saving off, the number is all normal days left. Saved and extra days that expire before the year ends are counted too. If everything will be saved, the banner looks as usual.
- **Banner, a vacation year that has ended:** "2 vanliga dagar blev över 2026." with "Spara dagar", or "Du använde alla dina vanliga dagar 2026." Saved days don't count as left over. Overplanned: "Du planerade 2 dagar för mycket 2026." A year without any planned days says "Ingen semester är inlagd 2026.", because it's most often a year before the user joined. The legend names the kinds without numbers. This depends on the vacation year that is counted, not on which view is on.
- **Line under "Din ledighet":** "5 dagar från 2026 sparas till 2027. Ändra". It's shown in the year they come from, and in the next year as "5 dagar från 2026 är sparade. Ändra" until they're used up or fixed.
- **The question, instead of that line:** "Har du redan lagt in dagarna från 2026?" with "Ja" (saves 0 for that year) and "Nej, spara 5".
- **Expiring batches:** the lines cover the year on screen plus the three months after it, the same margin the planning dialog has.
- **Planning dialog:** saved days work as today. When a batch only becomes valid later, its tile says "från 1 jan" instead of "inga kvar".
- **Settings, "Sparade och extra dagar":** a switch, "Spara dagar automatiskt", with the help text "Vanliga dagar som blir över följer med till nästa år." When it's on there's also "Högst per år", with "Semesterlagen tillåter dagar utöver 20. Ditt avtal kan säga något annat." Saved batches from a year are in the list with the others. A batch that follows its year says "sparas automatiskt" until it's changed. Removing it means 0 for that year.
- **Setup** has no new questions. The dialog says "Du kan stänga av automatiskt sparande i inställningarna."

## Days per year

- Each number applies from a vacation year onwards, until the next one.
- Settings show two rows: the current vacation year and "2027 och framåt". During the first three months of a year, the previous year is there too if it has planned days, since what is left over depends on it.
- A number belongs to its vacation year. Moving the start of the vacation year can show other years, but never changes the number of one. In setup, where nothing is saved, the numbers follow this year and the next.
- If only the first row is changed, the second keeps its number. Changing one never changes earlier years.
- Setup asks for one number, with a link, "Annat antal i år", that shows both rows.
- **Lowest number per row:** the normal days planned in that year plus the days saved from it (for an automatic batch: only those already planned). For "och framåt", the highest such number of all later years. A number that's already too low may stay, as today.

## Saved and extra days on earlier dates

A batch added by hand pays for any date up to its expiry date. Its `accrual_date` is ignored, which also fixes the batches people already have, without touching any data. Only batches saved from a year have a first day.

## Database

Two migrations, both only adding things and safe to run twice. The version that's live keeps working on the changed database. **The owner runs them, just before each merge.**

```sql
-- 1. Days per year. Without a row, user_settings.annual_days applies, as today.
CREATE TABLE IF NOT EXISTS annual_days (
  user_id   UUID NOT NULL REFERENCES better_auth."user"(id) ON DELETE CASCADE,
  from_year INT NOT NULL CONSTRAINT annual_days_from_year_check CHECK (from_year BETWEEN 1999 AND 2101),
  days      NUMERIC(5,1) NOT NULL CONSTRAINT annual_days_days_check CHECK (days >= 0),
  PRIMARY KEY (user_id, from_year)
);

-- 2. Saving
ALTER TABLE vacation_day_pools ADD COLUMN IF NOT EXISTS saved_from INT;
ALTER TABLE vacation_day_pools ADD COLUMN IF NOT EXISTS follows_year BOOL NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS vacation_day_pools_one_saved_per_year
  ON vacation_day_pools (user_id, saved_from) WHERE saved_from IS NOT NULL;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS auto_save BOOL NOT NULL DEFAULT TRUE;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS auto_save_limit INT
  CONSTRAINT user_settings_auto_save_limit_check CHECK (auto_save_limit >= 0);
```

- Years are stored as the calendar year the vacation year starts in, so they survive a new start date.
- `auto_save_limit` empty means days per year minus 20. Choosing exactly that number stores it as empty, so it follows a raise.
- `user_settings.annual_days` stays as the number for years before the first row.
- `db/schema.sql`, `db/reset_db.sql` and the order in `README.md` follow along. The backup role already reads new tables.

## Code

- `pool-rules.ts` gets one function for what a batch has left on a date, given the days used so far. `assignDays`, `balanceFor`, `balanceOn` and `usedIn`'s callers go through it, so the preview, suggestions and server can't disagree.
- A new pure module, `src/lib/saved-days.ts`: how many to save, the reasons not to, and the batches that aren't written yet. Both `loadYearData` and `lockVacationState` add them, with a recognisable id. An action that assigns days from one creates the row first and uses its real id.
- Everything is written inside `withTransaction` after the lock on `user_settings`. The unique index is a second safeguard.
- **Export:** the new settings, days per year and the batch fields, including automatic batches that aren't written yet.
- **Privacy page:** "Dina inställningar" also mentions whether days are saved automatically, and the date changes.
- `DESIGN.md`, `PRODUCT.md` and the rules in `CLAUDE.md` change with the code.

## Release

1. **First, before 31 December:** past years, expiring batches, C, the order days are used in, the warning in the banner without "Spara dagar", and days per year (B).
2. **Then automatic saving**, as soon as it's ready.

This is the opposite of the order suggested first. Many people change their days per year around New Year. If that still changed 2026, automatic saving would create days that don't exist. Nothing is lost if step 2 comes in January: 2026 can still be saved from, and days can be added by hand until then.

## Testing

Tests first for the rules:

- each reason not to save, and the number at 20, 25 and 30 days, with and without an own limit
- the shared count: planning in Y after planning from its batch, and the reverse; a vacation over New Year
- settings saved after the end of the year leave its saved days unchanged: raise, limit, switch, new start date
- the order days are used in, with a saved batch that expires in the vacation year and one that doesn't
- vacation years from 1 April and mid-month, and 29 February
- undo after planning, after changing the number, and when days have been used since
- days per year: a raise, a short first year, the lowest number per row, no change to earlier years
- existing batches on dates before they were added
- every new sentence, including one day and zero days
- both migrations twice on a local database with existing rows

Then in a browser with made-up data in a local database, never the live one: December, January, a past year and a vacation year from April, at desktop and 390 px, light and dark, with keyboard.

## Approaches considered

| | Why not, or why |
|---|---|
| 1. Warn only, no database change | Leaves B, and counts saved days in both years. |
| **2. Each year has its own number, and a batch knows its year** | **Recommended.** Small additions, and no existing data is changed. |
| 3. One batch of normal days per vacation year | Moves every user's planned days, is hard to undo, and gets complicated when the start of the vacation year changes. |

Automatic saving could also have been a nightly job that writes the batches. Working them out when needed means there's no job to fail, and days used late in the year are counted correctly.

## Decided while building

- Settings are checked first. Then the batches of ended years are fixed with the old settings, but with a corrected number of days for that year if the user changed exactly that.
- Changing only a batch's name also stops it from following its year.
- A batch from a year that is removed in settings leaves a row with 0 days, so that it doesn't come back.
- An ended year that had nothing saved is remembered with 0 days when new settings would give it days: saving turned on, another limit or another start.
- Saved days added in settings after New Year leave the old year open, so that Ledig asks instead of counting them twice.
- "Ja" keeps the days that are already planned from the year.
- "Nej, spara 5" fixes the number at 5.
- The action is `saveLeftoverAction({ year, to })`, where `to` is null to go back to nothing decided. "Ångra" sends back what the action says was there.
