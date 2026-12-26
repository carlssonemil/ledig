import { describe, expect, it } from "vitest"
import { annualRows, daysInYear, mergeAnnual, yearOf } from "./annual-days"

describe("daysInYear", () => {
  it("each number applies until the next one, and the base before the first", () => {
    const rows = [{ fromYear: 2027, days: 30 }]
    expect([2025, 2026, 2027, 2040].map((y) => daysInYear(25, rows, y))).toEqual([25, 25, 30, 30])
    expect(daysInYear(25, [], 2026)).toBe(25)
  })
  it("a short first year", () => {
    expect([2026, 2027].map((y) => daysInYear(12, [{ fromYear: 2027, days: 25 }], y))).toEqual([12, 25])
  })
  it("doesn't depend on the order of the rows", () => {
    expect(daysInYear(25, [{ fromYear: 2028, days: 31 }, { fromYear: 2027, days: 30 }], 2029)).toBe(31)
  })
})

describe("yearOf", () => {
  it("is the year the vacation year starts in", () => {
    expect(yearOf("2027-02-10", { month: 1, day: 1 })).toBe(2027)
    expect(yearOf("2027-02-10", { month: 4, day: 1 })).toBe(2026)
    expect(yearOf("2027-02-28", { month: 2, day: 29 })).toBe(2027)
  })
})

describe("annualRows", () => {
  it("is this year and the next, and the previous one when asked for", () => {
    const rows = [{ fromYear: 2027, days: 30 }]
    expect(annualRows(25, rows, 2026, false)).toEqual([{ fromYear: 2026, days: 25 }, { fromYear: 2027, days: 30 }])
    expect(annualRows(25, rows, 2027, true)).toEqual([{ fromYear: 2026, days: 25 }, { fromYear: 2027, days: 30 }, { fromYear: 2028, days: 30 }])
  })
})

describe("mergeAnnual", () => {
  const row = (fromYear: number, days: number) => ({ fromYear, days })
  it("only keeps rows that change something", () => {
    expect(mergeAnnual(25, [], [row(2026, 25), row(2027, 25)])).toEqual([])
    expect(mergeAnnual(25, [], [row(2026, 25), row(2027, 30)])).toEqual([row(2027, 30)])
    expect(mergeAnnual(25, [row(2027, 30)], [row(2027, 30), row(2028, 30)])).toEqual([row(2027, 30)])
  })
  it("earlier years keep their number", () => {
    expect(mergeAnnual(25, [], [row(2026, 30), row(2027, 30)])).toEqual([row(2026, 30)])
    expect(mergeAnnual(25, [row(2024, 20), row(2027, 30)], [row(2026, 20), row(2027, 28)])).toEqual([row(2024, 20), row(2027, 28)])
    expect(mergeAnnual(25, [row(2027, 30)], [row(2027, 25), row(2028, 25)])).toEqual([])
  })
})
