import { describe, expect, it } from "vitest"
import { balanceWindowFor, defaultYear, parseView, parseYearParam } from "./year-view"

describe("year-view", () => {
  it("validates url params", () => {
    expect(parseYearParam("2026")).toBe(2026)
    for (const v of ["1999", "2101", "abc", "20266", undefined, ["2026"]]) expect(parseYearParam(v as string)).toBeNull()
    expect(parseView("calendar", 4)).toBe("calendar")
    expect(parseView("whatever", 4)).toBe("accrual")
    expect(parseView("accrual", 1)).toBe("calendar")
  })

  it("defaults to the accrual year containing today (honouring accrual_day)", () => {
    expect(defaultYear("accrual", 4, 15, "2026-04-10")).toBe(2025)
    expect(defaultYear("accrual", 4, 15, "2026-04-15")).toBe(2026)
    expect(defaultYear("calendar", 4, 15, "2026-04-10")).toBe(2026)
  })

  it("anchors the calendar-view balance on today when inside the year, else Jan 1", () => {
    expect(balanceWindowFor("calendar", 2026, 4, 1, "2026-02-01")).toEqual({ start: "2025-04-01", end: "2026-03-31" })
    expect(balanceWindowFor("calendar", 2027, 4, 1, "2026-11-16")).toEqual({ start: "2026-04-01", end: "2027-03-31" })
  })

  it("uses the window starting in the viewed year for the accrual view, with Feb 29 clamped", () => {
    expect(balanceWindowFor("accrual", 2026, 4, 15, "2026-04-10")).toEqual({ start: "2026-04-15", end: "2027-04-14" })
    expect(balanceWindowFor("accrual", 2027, 2, 29, "2027-01-01")).toEqual({ start: "2027-02-28", end: "2028-02-28" })
  })
})
