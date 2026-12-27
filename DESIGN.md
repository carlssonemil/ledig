---
name: Ledig
description: A clean, quiet vacation planner. White page, one soft yellow banner, square dated days.
---

# Design system: Ledig

The source of truth for values is `src/app/globals.css` (tokens and day cells) and `src/app/layout.tsx` (font). This file explains the intent. If they disagree, the CSS wins; fix this file. The approved prototype is `docs/superpowers/specs/2026-12-25-ledig-prototype.html`.

## Idea

One glance at the year answers three questions: how many days are left, when is the next vacation, and what does the year look like. When reporting time, it's obvious which kind of day was used on any date.

Clean, minimal and intuitive. Function beats decoration. The only things with colour are the banner, the vacation days and the primary button; everything else is neutral grey. Structure comes from space and type, not from boxes.

## Colour

The palette is called "Parasoll". Two themes switch with a `.dark` class on `<html>`, set before first paint. The choice (Ljust, Mörkt, Auto) is stored under `semester-theme`, a key kept from the app's old name so that nobody's choice is lost.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#131312` | Page |
| `surface` | `#FFFFFF` | `#232321` | Dialogs, menus, toast |
| `field` | `#F0F0EE` | `#32322F` | Inputs, square buttons |
| `ink`, `ink-mute` | `#262622`, `#66665F` | `#EDEDE8`, `#A3A39B` | Text |
| `hairline` | `#E4E4E0` | `#33332F` | Lines |
| `cell-empty` | `#F8F8F6` | `#1E1E1C` | Ordinary workday, grey boxes in dialogs |
| `cell-off` | `#C6C6C1` | `#55554F` | Red days, free eves, the corner of a half-day |
| `cell-normal` | `#FFCE2B` | `#F0C63C` | Normal days, also `primary` |
| `cell-stored` | `#5F92E8` | `#6A99E6` | Saved days |
| `cell-extra` | `#FF8F78` | `#EF8A74` | Extra days |
| `banner` | `#FFE07A` | `#2A2611` | Banner. White text in dark, `#3B3000` in light |
| `error` | `#C4123F` | `#FF7D95` | Problems only |
| `error-fill`, `on-error` | `#C4123F`, `#FFFFFF` | the same | The toast when something went wrong |

Rules:
- **Yellow is normal, blue is saved, coral is extra, grey is free anyway.** These colours mean nothing else, apart from the word on the error pages, which is written with planned days. The primary button is yellow because that's the brand colour.
- `kind-normal`, `kind-stored` and `kind-extra` set `--kind` and `--on-kind` for anything that shows a kind of day.
- Colour is never the only signal: the kind is also in the tooltip, the spoken label and the list.
- Text and text on day colours reach 4.5:1 (`tokens.test.ts`). Past days are deliberately faded and exempt.
- Problems have a colour of their own, a raspberry red kept apart from the coral of extra days: text with an icon (`InlineError`), a filled toast, and the planning dialog when the days don't suffice. Nothing else uses it.
- Use tokens, never raw colours, `bg-white` or `text-white` (`contrast-usage.test.ts`).

## Type

Inter, 400 for text, 500 for labels and buttons, 600 for headings. Headings are tight (`--tracking-heading`, -0.045em). Tabular numerals everywhere.

Banner sentence 31px (28px on phone), page titles 31–38px, section titles 18–22px, text 15–16px, help text 14–15px, dates in cells 13px (15px in the year on a phone, where month names are 18px).

## Shape

`rounded-md` 12px for buttons and inputs, `lg` 16px for grey boxes, `banner` 20px for the banner and menu, `dialog` 26px. `xs` and `sm` are 6 and 8px: these are not Tailwind's defaults. Day cells have corners of 18% of their size, 9px where they are wider than high. Shadows are only for things that float (`shadow-pop`).

## Day cells

Built in `src/lib/day-labels.ts` (`dayLook`, `dayClassName`) and styled in `globals.css`.

- Ordinary workdays have a barely visible box, weekends none. Red days and free eves are grey. A half-day has a grey corner. Planned days are filled with their kind.
- Square, except in the year on a phone: there they are about 47×39px (43×35px at 360px), as in the planning dialog, so that it's easy to hit the right day.
- Past ordinary days lose their box. Today has a 2px outline.
- Pointing at a vacation, in the list or in the calendar, makes all other days step back. With the keyboard this happens when moving with Tab or the arrow keys, not when a dialog gives focus back. The highlight stays for 250 ms after the pointer leaves and holds over weekends inside the vacation, so it doesn't flicker.

## Layout

- **Top bar** (`TopBar`): the logo, which links to the landing page, and, to the right, the account button or the setup steps, on the page background. The palm sits on a yellow tile, like the browser icon: thin yellow lines would disappear on white. The landing page has it too, with "Logga in" to the right, or "Ditt år" when logged in. Login has it only on a phone.
- **Footer:** one row on a big screen. On a phone the links are above, and the name and the language share the row below.
- **Language:** before login, a dropdown (`LanguageSelect`) with the chosen language, its flag and its own name. It's last in the footer, and at the bottom of the login pages: in the middle on a phone, otherwise in the right corner. It opens upwards and lists both with their flags. The flags are drawn, because Windows has no flag emojis. The landing page's banner is as tall in both languages, so that it doesn't move when the language is changed: check that when its texts change. In the account menu it's a `Segmented` under the theme, without flags. The setup steps have no switch.
- **Palm backdrop** (`PalmBackdrop`): the big yellow palm in the banner on the landing and login pages, cut off by the banner's edges. It never runs behind text, so phones don't have it.
- **Banner:** inset 12px from the window (8px on phone). One sentence and "Planera semester" on the same row (below each other on phone). Never in setup. During the last two months of the vacation year, normal days that won't be saved replace the next vacation: "2 av dem gäller till 31 december." A year that is over says what was left over. Both have a quieter "Spara dagar", to the left of the main button and below it on a phone. Its dialog starts at every normal day that is left, while "Ändra" in the list starts at the number that is saved now.
- **Setup:** one coloured tile per vacation day under the heading in steps 1 and 3, as wide as the fields: ten per row on a phone, otherwise fifteen. That way the kinds are known before the calendar is seen.
- **Fields in setup and settings:** the half-day rules are shown as small weeks with real day cells. On a phone, the weeks and the start of the vacation year stand below their text instead of beside it.
- **Days per year** in settings has a row for this vacation year and one for the next "och framåt". During the first three months the previous year is there too, if it has planned days. Setup asks for one number, and "Annat antal i år" shows both rows.
- **Leftover days:** a quiet line under the list, "5 dagar från 2026 sparas till 2027. Ändra", also in the next year until they are used. It's a question with two grey buttons when the days may have been added by hand already. Settings have a switch, and "Högst per år" while it's on. The rows in the list follow the switch and the limit at once.
- **Year:** title with arrows, legend joined with days left per kind, then the months: 4 columns from 1280px, 3 from 640px, 1 on phone. A vacation year that starts mid-month shows a thirteenth month. "Din ledighet" sits beside them, below on small screens. Days that expire during the year or the three months after it are a quiet line under the list.
- **Year on a phone:** it starts with this month. The passed ones are behind a grey button, "Visa januari–november", and stay open once opened, also with Back. They are hidden with CSS, so the page never scrolls by itself or changes shape when it opens. "Din ledighet" beside the year goes straight to the list, which is far down early in the year. The price is that the whole year isn't seen at once: that glance belongs to bigger screens.
- When the vacation year doesn't start on 1 January, the year in the title is a menu with "Semesterår" and "Kalenderår" and the months each one covers. Otherwise it's only a title.
- Saved and extra days are left out of the legend and the planning and edit dialogs when there are none left. Normal days are always there. The legend still names a used-up kind, without a number, when the year has such days.
- **Edit dialog:** pressing a day goes to the next kind, then to removed, then back. A removed day keeps its place, grey and crossed out, until saving. "Ta bort allt" deletes the whole vacation.
- **Landing page:** the example year can be tried out. Pressing a workday plans it, pressing it again takes it away, and the days left, the legend and the list follow. Nothing is saved. For someone logged in, its three buttons lead to their own year and say so.
- **Login** fills the whole window, however wide. Other pages stop at 1440px. A phone has no banner: the question "Hur många dagar har du kvar?" is the heading, answered with the tiles from setup, 9 yellow of 25 as in the example on the landing page. The page after deleting an account has only its text and buttons there.
- **Error pages** (`ProblemPage`): "404" or "OJ!" ("OH!" in English) written with planned days, and below it what happened and one way out. The word is only a picture (`DayWord`).
- Nothing scrolls sideways at 390px.

## Components (`src/components/ui`)

- `Dialog`: 400, 560 or 640px wide, a bottom sheet under 640px. Long content scrolls inside and the buttons stay visible. While there is more below, the bottom fades out and a dark button names the next headings (`ScrollArea`). Buttons: a grey (`soft`) destructive or secondary action to the left, its box in line with the content, "Avbryt" and the primary action to the right.
- `Button`: `primary`, `quiet`, `soft` (grey, for a side step in a dialog), `square`, `icon`, `banner`. While something is saved or fetched (`pending`), a `Spinner` takes the label's place in the button that was pressed. The button keeps its width and never changes its words.
- **Icons in buttons** mark what stands apart: a bin for "Ta bort" and "Ta bort allt", an arrow for "Ladda ner", the menu's own icon for "Logga ut". Save, cancel and continue have none. "Ta bort" is only red when it can't be undone.
- `KindTile`: a kind of day. On is a ticked box, a coloured border and a tint; off is an empty box.
- **Suggestions** (`SuggestionList`, in the planning dialog): cards with a small calendar that draws only the days off, Monday to Sunday. They have the grey of a button and an arrow, so that they look pressable without a mouse. They fill the row: three beside each other, two when there are two or four, and a single one is wide with the text beside the calendar. On a phone there is always one per row, with the text beside the calendar. Shown only when asked for. The button's icon is four day tiles, vacation around a red day: yellow still means normal days.
- `Segmented`: a few choices side by side. `NumberField`: − value +, whole steps. `Select` and dates are the browser's own controls.
- Every text field has a visible label above it. Placeholders are only examples.
- `Toast` confirms a change and offers "Ångra". It goes away after 6 seconds unless hovered or focused. An undone change is confirmed too.

## Words

Swedish, short, concrete, "du". Say the result rather than the mechanism: "4 semesterdagar ger 9 dagar ledigt." An error says what happened and what to do. Kinds are always "vanliga", "sparade" and "extra".

English has the same tone, and is written to sound like English rather than to follow the Swedish word for word: "4 vacation days give 9 days off." Kinds are "regular", "saved" and "extra". Red days are "public holidays", never only "holidays", which also means vacation. Dates are "25 June" and "21–24 Jun". This document quotes the Swedish words; the English are in `src/lib/copy/en.ts`. A new text has to fit in both languages at 390px.

## Motion

Short and quiet, and only where something would otherwise appear out of nowhere. Everything that moves uses `--ease-settle` and is done within 300 ms, apart from the big palm and the landing page. All of it is switched off with reduced motion.

- **A page arriving:** first the text, then the colour. Text rises 6px (`settle`), in a few parts 40–50 ms apart. Then the yellow comes: the planned days in date order, with each vacation in the list following its first day, the big palm growing from its base, and the first tile in setup. The boxes of the year are there from the start, as in the skeleton, and the numbers fade into them. The text pages have no colour to bring in, and all their sections come together so that nobody waits for a paragraph.
- **Newly planned days** grow into their boxes one after another, 45 ms apart and never more than half a second in all, once the dialog has faded. Undone, edited and removed days only change colour.
- **The toast** rises from the bottom edge and leaves the same way.
- **Another year** comes in from the side it lies on. **Setup steps** do the same: forward from the right, back from the left. A tile added in setup grows into place.
- **Controls:** buttons give a little when pressed, the choice in `Segmented` slides, ticks pop, menus grow from their button.
- **Spinner:** eight spokes that light up in turn, the same as in Stark. It keeps going for as long as the wait does.
- **Landing page:** the example's days appear in order once, over a full second, and the palm sways for 2.6 s every 15 s. On the login pages it stands still.
- **Never animated:** moving between days, and numbers counting up or down.
