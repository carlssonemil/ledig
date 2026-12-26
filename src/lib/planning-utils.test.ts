import { describe, it, expect } from "vitest"
import { accrualWindowForDate, buildMonths, passedMonths } from "./planning-utils"

describe("accrualWindowForDate", () => {
  it("returns the accrual year containing the date (April start)", () => {
    expect(accrualWindowForDate("2026-11-16", 4)).toEqual({ start: "2026-04-01", end: "2027-03-31" })
    expect(accrualWindowForDate("2027-03-31", 4)).toEqual({ start: "2026-04-01", end: "2027-03-31" })
    expect(accrualWindowForDate("2027-04-01", 4)).toEqual({ start: "2027-04-01", end: "2028-03-31" })
  })
  it("is the calendar year when accrual starts in January", () => {
    expect(accrualWindowForDate("2026-06-10", 1)).toEqual({ start: "2026-01-01", end: "2026-12-31" })
  })
  it("handles leap-year February ends", () => {
    expect(accrualWindowForDate("2027-09-01", 3)).toEqual({ start: "2027-03-01", end: "2028-02-29" })
  })
})

describe("accrualWindowForDate with accrual day", () => {
  it("starts mid-month", () => {
    expect(accrualWindowForDate("2026-04-14", 4, 15)).toEqual({ start: "2025-04-15", end: "2026-04-14" })
    expect(accrualWindowForDate("2026-04-15", 4, 15)).toEqual({ start: "2026-04-15", end: "2027-04-14" })
  })
  it("Jan 1 start is the calendar year", () => {
    expect(accrualWindowForDate("2026-01-01", 1, 1)).toEqual({ start: "2026-01-01", end: "2026-12-31" })
    expect(accrualWindowForDate("2026-12-31", 1, 1)).toEqual({ start: "2026-01-01", end: "2026-12-31" })
  })
  it("Feb 29 clamps to Feb 28 in non-leap years", () => {
    // 2028 is a leap year, 2027 and 2029 are not.
    expect(accrualWindowForDate("2028-03-01", 2, 29)).toEqual({ start: "2028-02-29", end: "2029-02-27" })
    expect(accrualWindowForDate("2029-02-27", 2, 29)).toEqual({ start: "2028-02-29", end: "2029-02-27" })
    expect(accrualWindowForDate("2029-02-28", 2, 29)).toEqual({ start: "2029-02-28", end: "2030-02-27" })
    expect(accrualWindowForDate("2027-02-27", 2, 29)).toEqual({ start: "2026-02-28", end: "2027-02-27" })
    expect(accrualWindowForDate("2027-02-28", 2, 29)).toEqual({ start: "2027-02-28", end: "2028-02-28" })
    expect(accrualWindowForDate("2028-02-28", 2, 29)).toEqual({ start: "2027-02-28", end: "2028-02-28" })
  })
  it("windows are contiguous: end + 1 day is the next start", () => {
    const w = accrualWindowForDate("2026-11-16", 6, 10)
    expect(accrualWindowForDate(w.end, 6, 10)).toEqual(w)
    expect(accrualWindowForDate("2027-06-10", 6, 10).start).toBe("2027-06-10")
  })
})

describe("passedMonths", () => {
  const april = buildMonths(2026, "accrual", { month: 4, day: 1 })
  it("counts the months before the one with today", () => {
    expect(passedMonths(april, "2026-04-30")).toBe(0)
    expect(passedMonths(april, "2026-12-26")).toBe(8)
    expect(passedMonths(april, "2027-03-01")).toBe(11)
  })
  it("none when today is in another year", () => {
    expect(passedMonths(april, "2026-03-31")).toBe(0)
    expect(passedMonths(april, "2027-04-01")).toBe(0)
  })
})
