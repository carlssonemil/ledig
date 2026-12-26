import type { ErrorEvent } from "@sentry/browser"
import { describe, expect, it } from "vitest"
import { isLostConnection, withoutValues } from "./options"

const event = (value: string) => ({ exception: { values: [{ value }] } }) as ErrorEvent

describe("isLostConnection", () => {
  it("tells a lost connection from a bug", () => {
    for (const message of ["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource.", "The operation was aborted."]) {
      expect(isLostConnection(event(message), true)).toBe(true)
    }
    expect(isLostConnection(event("x is undefined"), true)).toBe(false)
    expect(isLostConnection(event("x is undefined"), false)).toBe(true)
  })
})

describe("withoutValues", () => {
  it("leaves out what the user typed", () => {
    const error = Object.assign(new Error('invalid input syntax for type date: "Hemlig resa"'), { code: "22007" })
    const safe = withoutValues(error) as Error
    expect(safe.message).toBe("Database error 22007")
    expect(safe.stack).not.toContain("Hemlig")
    expect(safe.stack).toContain("monitoring.test")
  })
  it("keeps other errors as they are", () => {
    const error = Object.assign(new Error("permission denied"), { code: "42501" })
    expect(withoutValues(error)).toBe(error)
    expect(withoutValues("text")).toBe("text")
  })
})
