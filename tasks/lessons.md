# Lessons

Patterns from corrections, with the rule that prevents repeating them.

## Type re-exports in `"use server"` files break every action (dev)

- **Mistake:** `export type { X }` in `src/actions/*.ts` compiles to a runtime reference, so the module throws `ReferenceError: X is not defined`. Every action fails and the client shows its generic network-error message.
- **Rule:** never re-export types from a `"use server"` file; import them from their source module. Declaring `export type X = …` / `export interface` there is fine.
- **Debugging:** when an action reports a generic client error, read `.next/dev/logs/next-development.log` for server errors first, and re-read it after each fix attempt instead of theorising (I first blamed the auth proxy and dropped that idea once the `ReferenceError`s were fixed; it was a second, independent cause, see below).

## The auth proxy redirects every server action to /sign-in

Solved for good on 2026-12-26: the proxy is gone, and pages and actions check the login themselves. Kept in case one comes back.

- **Symptom:** switching year / saving a day label does nothing; the network tab shows only a 307 to `/sign-in`, and the dev log has no server error (the action never runs).
- **Cause:** server actions are POSTs to the page URL, so `src/proxy.ts` runs on them. The Neon middleware only uses its session cache for GET and forwards the POST (with the action body) to upstream `get-session`, which answers 405/415, so it sees "no session" and redirects.
- **Rule:** keep `missing: [{ type: "header", key: "next-action" }]` on every matcher in `src/proxy.ts`. Actions authenticate through `auth.getSession()` themselves. The matcher must be a static literal (a shared constant is silently ignored).
- **Debugging:** a 307 with no server log entry means the proxy, not the action. Reproduce with `curl -X POST -H 'Next-Action: x' /planning`, and test matcher changes on a fresh dev server (copy of the repo, other port), not the running one. Don't conclude "not the proxy" from one fixed cause when the symptom persists.

## Tailwind radius classes are remapped to the project's tokens

- **Mistake:** matched a mockup's `12px` radius with `rounded-xl`; in this theme `--radius-xl` is `--r-xl` = 22px, so the pool tiles came out pill-like.
- **Rule:** `rounded-{xs,sm,md,lg,xl}` are 6/8/12/16/22px here, not Tailwind's defaults. Pick the class from the px value in the design (12px = `rounded-md`), or use `rounded-[Npx]`.
- **Check:** after matching a mockup, compare the computed `border-radius` in devtools, not the class name.

## A scrolling container also scrolls sideways when something pads outside its box

- **Mistake:** the settings panel used `overflow-y-auto` with only 4px of right padding. `Switch` pads its click target 12px outside itself (`after:-inset-x-3`), and a switch at the right edge of a row pushed 12px past the panel, so a horizontal scrollbar appeared. A setting `overflow-y` other than `visible` makes `overflow-x` compute to `auto` as well.
- **Rule:** any panel that scrolls vertically gets `overflow-x-hidden` and right padding at least as large as the biggest outward click-target padding inside it (12px for `Switch`).
- **Check:** switches, checkboxes and chips at the right edge of a scrolling panel; look for a horizontal scrollbar at the bottom.

## Tailwind v4 scans every file in the repo, including markdown

- **Mistake:** the plan doc quoted `data-[pressed]:bg-[var(--cell-<pool>-soft)]` as an example. Tailwind v4's automatic source detection treated it as a class candidate and emitted invalid CSS (`var(--cell-<pool>-soft)`), so the dev server failed with "Parsing CSS source failed".
- **Rule:** `globals.css` excludes `docs/` and `tasks/` with `@source not`. Still, never write placeholder-style class names (`<pool>`, `{x}`) inside arbitrary-value brackets in any markdown or non-source file.
- **Check:** when a CSS parse error points at a class name that appears nowhere in `src/`, grep the whole repo (`grep -rn "<the string>" .`) for the origin.

## Visual feedback like "it doesn't feel right" is a request for options

- **Mistake:** Emil listed what bothered them about the landing page's yellow card, and one solution was built straight into the code.
- **Rule:** when the feedback leaves the design open, show 3 options as mockups outside the app and wait for a choice. Build directly only when the change itself is spelled out.
- **Check:** before editing a component for a visual complaint, ask whether there is more than one reasonable way to solve it.

## Look at the space, not only at whether it fits

- **Mistake:** the first version of the livelier setup passed at 390px without sideways scrolling, but was sent as done although text was squeezed into narrow columns beside controls, the tiles stopped halfway across the column on desktop, and an added tip packed four text styles and two buttons into the banner.
- **Rule:** on a phone, a control wider than about a third of the row goes below its text, not beside it. Content that has a row to itself fills the column. Add something to an existing box only if it still has as much air as before.
- **Check:** in the screenshots, look for labels that wrap beside a control, edges that don't line up, and boxes with more kinds of text than the ones around them.
