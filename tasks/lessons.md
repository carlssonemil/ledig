# Lessons

Patterns from corrections, with the rule that prevents repeating them.

## Type re-exports in `"use server"` files break every action (dev)

- **Mistake:** `export type { X }` in `src/actions/*.ts` compiles to a runtime reference, so the module throws `ReferenceError: X is not defined`. Every action fails and the client shows its generic network-error message.
- **Rule:** never re-export types from a `"use server"` file; import them from their source module. Declaring `export type X = …` / `export interface` there is fine.
- **Debugging:** when an action reports a generic client error, read `.next/dev/logs/next-development.log` for server errors first, and re-read it after each fix attempt instead of theorising (I first blamed the auth proxy and dropped that idea once the `ReferenceError`s were fixed; it was a second, independent cause, see below).

## The auth proxy redirects every server action to /sign-in

- **Symptom:** switching year / saving a day label does nothing; the network tab shows only a 307 to `/sign-in`, and the dev log has no server error (the action never runs).
- **Cause:** server actions are POSTs to the page URL, so `src/proxy.ts` runs on them. The Neon middleware only uses its session cache for GET and forwards the POST (with the action body) to upstream `get-session`, which answers 405/415, so it sees "no session" and redirects.
- **Rule:** keep `missing: [{ type: "header", key: "next-action" }]` on every matcher in `src/proxy.ts`. Actions authenticate through `auth.getSession()` themselves. The matcher must be a static literal (a shared constant is silently ignored).
- **Debugging:** a 307 with no server log entry means the proxy, not the action. Reproduce with `curl -X POST -H 'Next-Action: x' /planning`, and test matcher changes on a fresh dev server (copy of the repo, other port), not the running one. Don't conclude "not the proxy" from one fixed cause when the symptom persists.
