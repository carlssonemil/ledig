import { redirect } from "next/navigation"
import { describe, expect, it } from "vitest"
import { isRedirecting } from "./redirecting"

const thrownBy = (run: () => void): unknown => {
  try {
    run()
  } catch (e) {
    return e
  }
}

describe("isRedirecting", () => {
  it("is true when an action sent the user to another page", () => {
    expect(isRedirecting(thrownBy(() => redirect("/planning")))).toBe(true)
  })
  it("is false for a lost connection and other failures", () => {
    expect(isRedirecting(new TypeError("Failed to fetch"))).toBe(false)
    expect(isRedirecting(undefined)).toBe(false)
  })
})
