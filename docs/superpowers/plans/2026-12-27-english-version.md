# Ledig in English

Date: 2026-12-27. Status: **approved and built the same day.** The owner picked 1A with country flags, 2A, 3B and 4A, and one release instead of three. After trying it, the link in the top bar (1A) became a flag dropdown in the footer and at the bottom of the login pages. The steps below are the original plan.

Mockups: `docs/superpowers/specs/2026-12-27-english-version-mockups.html`. Press a language control in them to see both languages.

## Goal

People in Sweden who don't read Swedish can use all of Ledig in English, and switching takes one press. Swedish stays exactly as it is today.

**It would be a failure if** a page mixed both languages, a Swedish text changed by accident, or switching language changed anything a user has saved.

## Decided by the owner (2026-12-27)

- For English speakers **in Sweden**. Swedish holidays, vacation rules and Swedish time stay as they are.
- A first visit **follows the browser**. A choice made by hand always wins.
- **The same addresses** in both languages.
- The privacy page and terms are translated, with a line saying that **the Swedish text applies** if they differ.

## To pick from the mockups

| | Question | My pick | Others |
|---|---|---|---|
| 1 | Switching before login | **A** link in the top bar | B small SV/EN switch, C footer |
| 2 | Switching inside the app | **A** beside the theme in the account menu | B menu row, C settings dialog |
| 3 | Holiday names in English | **B** "Midsummer Eve (Midsommarafton)" | A English only, C Swedish only |
| 4 | English headline | **A** "Stay on top of your vacation days." | B "Know what's left of your vacation.", C "Make the most of your vacation days." |

The rest of the plan assumes my picks. Other picks change step 3 and a few texts, not the structure.

## How it behaves

**Which language**, in this order:

1. The cookie `ledig-language` (`sv` or `en`), if the user has chosen.
2. English, if the browser sends a list of languages and Swedish isn't anywhere in it (`Accept-Language`).
3. Otherwise Swedish, also when no list is sent, as with most search engines.

**Switching** changes the page in place. The year on screen, an open dialog and half-typed text stay.

- *Before login:* a link that names the other language in its own words, "English" or "Svenska". It's in the top bar of the landing, privacy and terms pages. The login page has no top bar, so there it's above the form, to the right.
- *In the app:* "Språk / Language" in the account menu, with "Svenska" and "English". The menu is there before setup is finished too. The setup steps themselves have no switch.

**The choice belongs to the browser, not the account**, just like the theme. No migration, no new user data. The price is that a new phone starts by following its browser again. The cookie is set by the server and lasts 400 days: Safari deletes cookies set by scripts after 7 days.

**What users have typed is never translated.** A suggestion fills in a name in the language on screen, "Easter", and once planned it's the user's own name.

**Always Swedish:** the preview of shared links (picture, title, text), and the headings in problem reports on GitHub, which only the owner reads.

**On release day**, existing users whose browser has no Swedish in its list will see English, and can switch back with one press.

## English words

| Swedish | English |
|---|---|
| semesterdag, semesterår, kalenderår | vacation day, vacation year, calendar year |
| vanliga, sparade, extra | regular, saved, extra |
| halvdag, röd dag, afton | half-day, public holiday, eve |
| ledighet, Din ledighet, Ledigt (no name) | time off, Your time off, Time off |
| Planera semester, Spara dagar, Ångra | Plan vacation, Save days, Undo |
| OJ! | OH! (one new letter in `DayWord`) |

- Dates: "25 June", "21–24 Jun". Weeks start on Monday. Decimals: "4.5".
- "Public holiday" and never "holiday" alone, which also means vacation in British English.
- `semesterlagen` becomes "the Swedish Annual Leave Act (semesterlagen)" where the app mentions it.
- The same tone as in Swedish: short, concrete, says the result.

## Approaches

1. **Our own typed text files (my pick).** One file per language, with plain strings and small functions. `src/lib/year-copy.ts` already works like this. TypeScript refuses to build if English lacks a text, and there's no new dependency.
2. **`next-intl`.** Made for this, and good with translators, many languages and addresses per language. None of that is needed here. All sentence functions would have to be rewritten as message strings, and the pure functions that build sentences today would need its translator passed in anyway.
3. **Both languages side by side in each component**, `t("Spara", "Save")`. Quickest to start, but the texts are spread over some 55 files and nobody can read one language through.

## Structure

New folder `src/lib/copy/`:

| File | What it does |
|---|---|
| `sv.ts` | Every Swedish text. `export type Copy = typeof sv` |
| `en.ts` | `export const en: Copy` |
| `language.ts` | `Language`, `pickLanguage(cookie, acceptLanguage)`, `copyFor(language)`. Pure and tested |
| `holidays.ts` | Swedish holiday name → English. An unknown name is shown in Swedish |
| `server.ts` | `getLanguage()` and `getCopy()` for pages and actions, from the cookie and header |
| `provider.tsx` | `CopyProvider` and `useCopy()` for client components |

- The root layout reads the language, sets `<html lang>` and hands only `"sv"` or `"en"` to the provider: functions can't be sent from server to browser. Both files are therefore in the browser's code. Compare the bundle size before and after.
- Pure functions that build sentences get `copy` as a parameter. They never look up the language themselves.
- Actions call `getCopy()` and pass it to the validators, so their errors are in the right language.
- `src/actions/language.ts` validates the value and sets the cookie (`path=/`, `sameSite=lax`, `secure` in production). It works without login. Next.js then sends the page back in the new language in the same round trip.
- The legal pages are long text with links, so each has `sv.tsx` and `en.tsx` beside its `page.tsx` instead of being in the text files.

### What needs extra care

1. **"Från 2026" is stored in the database** as the name of an automatically saved batch, and settings notice when a name has changed. Translating it there could make a batch stop following its year. It stays Swedish in the data. A shared helper shows "From 2026" when a batch with `savedFrom` still has exactly that automatic name, also in the name field until the user types.
2. **Holiday names are data.** `isRedDay` looks for names ending in "afton", and suggestions are named after them. All rules keep the Swedish names, and translation happens only when a name is shown. Suggestions get a key (`easter`) that becomes a word on screen.
3. **"Ledigt" is used as a value.** The edit dialog compares a vacation's name with it. `Period.name` becomes `null` for a vacation without a name, and the text is chosen on screen.
4. **Swedish grammar in code.** `parseDate(value, "Datumet")` builds "Datumet är ogiltigt." Each message becomes a whole sentence in the text files. "a, b och c" and lowercase weekdays move there too: English says "Monday".
5. **Privacy and terms are cached today.** They'll be made for each visit, since they depend on the visitor. The same goes for the 404 page.
6. **`global-error.tsx` has no layout around it**, so it reads the cookie in the browser and otherwise shows Swedish. That's why the cookie isn't `httpOnly`; it holds nothing secret.
7. **The CSV file** gets English headings but keeps semicolons, which Excel with Swedish regional settings needs.

## Steps

Every merge to `main` is released, so each step is a pull request that's safe on its own.

### 1. Gather the Swedish texts (nothing visible changes)

- [ ] `sv.ts`, `language.ts`, `provider.tsx`, `server.ts`, for now always Swedish
- [ ] Move the texts from `src/lib/` (year-copy, calendar-names, setup-copy, validation, settings-check, vacation-edit, plan-preview, saved-days, year-end, suggestions, day-labels, day-marks, export-data, example-year)
- [ ] Move the texts from the actions, `src/components/` and `src/app/`, including spoken labels and page titles
- [ ] Split names used as data from names on screen (care 1–4)
- [ ] Guards: a test that finds å, ä or ö outside the text files, the legal pages, the holiday data and the share preview, and `react/jsx-no-literals` for text in components, with "Ledig", "Emil Carlsson", "GitHub" and symbols allowed

**Done when** the existing tests pass with the same expected Swedish sentences. Only how the functions are called may change in them.

### 2. Write the English (not reachable yet)

- [ ] `en.ts` and `holidays.ts`, example year included
- [ ] `privacy/en.tsx` and `terms/en.tsx`, starting with "This is a translation. The Swedish version applies if they differ."
- [ ] Tests: singular and plural, dates, lists, every holiday in the example year has an English name, unknown ones fall back to Swedish
- [ ] **Owner:** read the English texts, above all the two legal pages

### 3. Turn it on

- [ ] Choose language from cookie and browser, `<html lang>`, page titles
- [ ] The language action, the link before login and the choice in the account menu
- [ ] Privacy page in both languages, with a new date: the cookie section says that the language you choose is remembered, and no longer that cookies are only for login
- [ ] Tests: `pickLanguage` (`sv`, `en-US,en;q=0.9,sv;q=0.8`, `de`, `sv;q=0`, empty, nonsense cookie), a batch named "Från 2026" still follows its year after saving settings in English
- [ ] `CLAUDE.md`, `PRODUCT.md` and `DESIGN.md`: these say Swedish only today. New rule: every text goes in both files

**Done when** all of this has been looked at in both languages, at 390 px and desktop, light and dark:

- [ ] Landing, login, setup, the year, every dialog, 404 and error page, with no sideways scrolling and no squeezed labels
- [ ] Switching with a dialog open, and Back after switching
- [ ] A refused save shows its error in the chosen language
- [ ] A screen reader gets the right `lang`, also on the link that names the other language
- [ ] `npx tsc --noEmit && npm test && npm run lint && npm run build`

## Not in this work

Other countries' holidays, more languages, `/en` addresses, the language saved in the account, and translating what users have typed. If English pages should be found on Google later, `/en` can be added for the public pages without redoing the texts.
