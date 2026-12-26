import { SENTRY_DSN } from "./options"

export type Mechanism = { type: string; handled: boolean }

/** Sends an error to Sentry, which is only loaded at the first error because it's large. Never throws. */
export function reportError(error: unknown, mechanism?: Mechanism) {
  if (!SENTRY_DSN) return
  import("./sentry-browser").then(
    ({ send }) => send(error, mechanism),
    () => {}, // no connection, so the report couldn't be sent either
  )
}
