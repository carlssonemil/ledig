# Lessons

Patterns from corrections, with the rule that prevents repeating them.

## Type re-exports in `"use server"` files break every action (dev)

- **Mistake:** `export type { X }` in `src/actions/*.ts` compiles to a runtime reference, so the module throws `ReferenceError: X is not defined`. Every action fails and the client shows its generic network-error message.
- **Rule:** never re-export types from a `"use server"` file; import them from their source module. Declaring `export type X = …` / `export interface` there is fine.
- **Debugging:** when an action reports a generic client error, read `.next/dev/logs/next-development.log` for server errors first, and re-read it after each fix attempt instead of theorising (I first blamed the auth proxy, which was not the cause).
