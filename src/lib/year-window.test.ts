import { describe, expect, it } from "vitest"
import { windowContains, yearAfterViewSwitch } from "@/lib/year-window"

describe("yearAfterViewSwitch", () => {
  it("keeps the year while the current window does not contain today", () => {
    expect(yearAfterViewSwitch(2024, "accrual", "calendar", 4, 1, "2026-11-16")).toBe(2024)
  })
  it("keeps today in view when it falls outside the same-numbered window of the other view", () => {
    // accrual 2026 = Apr 2026 - Mar 2027 contains Feb 2027; calendar 2026 does not
    expect(windowContains(2026, "accrual", 4, "2027-02-10")).toBe(true)
    expect(windowContains(2026, "calendar", 4, "2027-02-10")).toBe(false)
    expect(yearAfterViewSwitch(2026, "accrual", "calendar", 4, 1, "2027-02-10")).toBe(2027)
    expect(yearAfterViewSwitch(2026, "calendar", "accrual", 4, 1, "2026-02-10")).toBe(2025)
  })
  it("is stable when both windows contain today", () => {
    expect(yearAfterViewSwitch(2026, "accrual", "calendar", 4, 1, "2026-11-16")).toBe(2026)
  })
})
