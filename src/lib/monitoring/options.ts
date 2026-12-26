import type { ErrorEvent } from "@sentry/browser"

/** Only set in production, so nothing is sent from development, tests or previews. */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN

// The privacy page promises that reports hold no name, email address, IP address or vacation. Keep these off.
export const PRIVATE = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  stackFrameVariables: false,
}

// What browsers say when the connection drops, which isn't a bug.
const NO_CONNECTION = /failed to fetch|load failed|networkerror|network connection was lost|appears to be offline|aborted/i

export function isLostConnection(event: ErrorEvent, online: boolean): boolean {
  return !online || (event.exception?.values ?? []).some(({ value }) => NO_CONNECTION.test(value ?? ""))
}

/** Postgres repeats the value it refused in messages with these codes. */
const REPEATS_VALUES = /^22/

/** The same error without anything the user typed. */
export function withoutValues(error: unknown): unknown {
  const code = error instanceof Error && "code" in error ? String(error.code) : ""
  if (!REPEATS_VALUES.test(code)) return error
  const safe = new Error(`Database error ${code}`)
  // The first line of a stack is the message.
  safe.stack = [`Error: ${safe.message}`, ...((error as Error).stack ?? "").split("\n").filter((line) => /^\s+at /.test(line))].join("\n")
  return safe
}
