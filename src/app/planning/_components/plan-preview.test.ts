import { describe, expect, it } from "vitest"
import { MAX_RANGE_DAYS, previewRange, rangeInsideWindow, weekdayCostFn } from "./plan-preview"

const MON_FRI = [1, 2, 3, 4, 5]

describe("weekdayCostFn", () => {
  it("skips weekends and holidays", () => {
    const cost = weekdayCostFn(MON_FRI, ["2026-11-17"])
    expect(cost("2026-11-16")).toBe(1) // Monday
    expect(cost("2026-11-17")).toBe(0) // holiday
    expect(cost("2026-11-21")).toBe(0) // Saturday
  })
})

describe("previewRange", () => {
  const cost = weekdayCostFn(MON_FRI, [])
  it("counts chargeable days", () => {
    expect(previewRange("2026-11-16", "2026-11-22", cost).newCost).toBe(5)
  })
  it("does not charge days that are already planned", () => {
    const r = previewRange("2026-11-16", "2026-11-22", cost, new Set(["2026-11-16", "2026-11-17", "2026-11-21"]))
    expect(r).toMatchObject({ chargeableDays: 5, alreadyPlanned: 2, newCost: 3 })
  })
  it("sums half-day costs from a classifier", () => {
    const r = previewRange("2026-12-23", "2026-12-24", (d) => (d === "2026-12-24" ? 0.5 : 1))
    expect(r.newCost).toBe(1.5)
  })
  it("flags ranges beyond the server limit without iterating", () => {
    const r = previewRange("2026-01-01", "2027-12-31", cost)
    expect(r.tooLong).toBe(true)
    expect(r.calendarDays).toBeGreaterThan(MAX_RANGE_DAYS)
    expect(r.newCost).toBe(0)
  })
  it("returns an empty preview for missing or reversed ranges", () => {
    expect(previewRange("", "", cost).calendarDays).toBe(0)
    expect(previewRange("2026-11-20", "2026-11-16", cost).calendarDays).toBe(0)
  })
})

describe("rangeInsideWindow", () => {
  const w = { start: "2026-04-01", end: "2027-03-31" }
  it("needs a known window containing the whole range", () => {
    expect(rangeInsideWindow("2026-06-01", "2026-06-10", w)).toBe(true)
    expect(rangeInsideWindow("2027-03-30", "2027-04-02", w)).toBe(false)
    expect(rangeInsideWindow("2026-06-01", "2026-06-10", undefined)).toBe(false)
  })
})
