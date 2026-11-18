import { describe, it, expect } from "vitest"
import {
  computeHalfDayHolidayNames,
  halfDayDateForHoliday,
  isCompleteYear,
  parseNagerResponse,
  yearsForRange,
} from "./holidays"

describe("halfDayDateForHoliday (keyed on the red day's weekday)", () => {
  it("Tue-Sat red day -> the eve itself", () => {
    expect(halfDayDateForHoliday("2026-12-25")).toBe("2026-12-24") // Fri
    expect(halfDayDateForHoliday("2029-12-25")).toBe("2029-12-24") // Tue -> Mon eve
    expect(halfDayDateForHoliday("2026-06-20")).toBe("2026-06-19") // Sat -> Fri
  })
  it("Sunday red day -> preceding Friday", () => {
    expect(halfDayDateForHoliday("2022-12-25")).toBe("2022-12-23")
  })
  it("Monday red day -> none", () => {
    expect(halfDayDateForHoliday("2028-12-25")).toBeNull()
  })
})

describe("computeHalfDayHolidayNames", () => {
  const hs = [
    { date: "2022-12-25", name: "Juldagen" },
    { date: "2026-12-25", name: "Juldagen" },
    { date: "2026-12-26", name: "Annandag jul" },
    { date: "2026-05-01", name: "Första maj" },
  ]
  const wd = [1, 2, 3, 4, 5]
  it("disabled / manual -> empty", () => {
    expect(computeHalfDayHolidayNames(hs, wd, false).size).toBe(0)
    expect(computeHalfDayHolidayNames(hs, wd, true, "manual").size).toBe(0)
  })
  it("before_all uses every holiday; skips eves that are holidays themselves", () => {
    const m = computeHalfDayHolidayNames(hs, wd, true, "before_all")
    expect(m.get("2022-12-23")).toBe("Juldagen")
    expect(m.get("2026-12-24")).toBe("Juldagen")
    expect(m.has("2026-12-25")).toBe(false)
    expect(m.get("2026-04-30")).toBe("Första maj")
  })
  it("before_select keeps only selected holidays (May 1 only if Apr 30 is a Friday)", () => {
    const m = computeHalfDayHolidayNames(hs, wd, true, "before_select")
    expect(m.has("2026-04-30")).toBe(false) // Apr 30 2026 is Thursday
    expect(m.get("2026-12-24")).toBe("Juldagen")
    expect(m.has("2026-12-25")).toBe(false)
    const fri = computeHalfDayHolidayNames([{ date: "2027-05-01", name: "Första maj" }], wd, true, "before_select")
    expect(fri.get("2027-04-30")).toBe("Första maj") // Apr 30 2027 is a Friday
  })
  it("observances (…afton) never trigger an eve", () => {
    expect(computeHalfDayHolidayNames([{ date: "2026-12-24", name: "Julafton" }], wd, true).size).toBe(0)
  })
  it("evesAreFullDaysOff moves a half day off a full-day-off eve to the day before", () => {
    const xmas = [
      { date: "2026-12-25", name: "Juldagen" },
      { date: "2027-01-01", name: "Nyårsdagen" },
    ]
    const m = computeHalfDayHolidayNames(xmas, wd, true, "before_all", true)
    expect(m.get("2026-12-23")).toBe("Juldagen")
    expect(m.get("2026-12-30")).toBe("Nyårsdagen")
    expect(m.has("2026-12-24")).toBe(false)
    expect(m.has("2026-12-31")).toBe(false)
    expect(computeHalfDayHolidayNames(xmas, wd, true, "before_all", false).get("2026-12-24")).toBe("Juldagen")
  })
  it("shifts past Julafton/Nyårsafton when the data lists them as holidays", () => {
    const data = [
      { date: "2026-12-24", name: "Julafton" },
      { date: "2026-12-25", name: "Juldagen" },
      { date: "2026-12-26", name: "Annandag jul" },
      { date: "2026-12-31", name: "Nyårsafton" },
      { date: "2027-01-01", name: "Nyårsdagen" },
    ]
    const m = computeHalfDayHolidayNames(data, wd, true, "before_all", false)
    expect(m.get("2026-12-23")).toBe("Juldagen")
    expect(m.get("2026-12-30")).toBe("Nyårsdagen")
    expect([...m.keys()].sort()).toEqual(["2026-12-23", "2026-12-30"])
  })
  it("skips non-working half days", () => {
    expect(computeHalfDayHolidayNames(hs, [1, 2, 3], true).has("2026-12-24")).toBe(false)
  })
})

describe("isCompleteYear / parseNagerResponse", () => {
  const full = (y: number) => [
    `${y}-01-01`, `${y}-01-06`, `${y}-04-03`, `${y}-04-05`, `${y}-04-06`, `${y}-05-01`, `${y}-05-14`,
    `${y}-05-24`, `${y}-06-06`, `${y}-06-20`, `${y}-10-31`, `${y}-12-25`, `${y}-12-26`,
  ].map((date) => ({ date, name: "x" }))
  it("accepts a full year, rejects partial, empty or foreign-year data", () => {
    expect(isCompleteYear(2026, full(2026))).toBe(true)
    expect(isCompleteYear(2026, full(2026).slice(0, 5))).toBe(false)
    expect(isCompleteYear(2026, [])).toBe(false)
    expect(isCompleteYear(2026, full(2025))).toBe(false)
    expect(isCompleteYear(2026, full(2026).filter((h) => h.date !== "2026-12-25"))).toBe(false)
  })
  it("drops non-Public types when given", () => {
    expect(parseNagerResponse([{ date: "2026-12-24", name: "Eve", types: ["Observance"] }, { date: "2026-12-25", name: "X", types: ["Public"] }]))
      .toEqual([{ date: "2026-12-25", name: "X" }])
  })
  it("parses, de-duplicates and drops malformed rows", () => {
    expect(
      parseNagerResponse([
        { date: "2026-01-06", localName: "Trettondedag jul", name: "Epiphany" },
        { date: "2026-01-01", localName: "", name: "New Year" },
        { date: "2026-01-01", localName: "dup" },
        { date: "bad", name: "x" },
        null,
      ]),
    ).toEqual([
      { date: "2026-01-01", name: "New Year" },
      { date: "2026-01-06", name: "Trettondedag jul" },
    ])
    expect(parseNagerResponse({ error: true })).toEqual([])
  })
})

describe("yearsForRange", () => {
  it("includes year+1 so Dec 31 sees Jan 1", () => {
    expect(yearsForRange("2026-01-01", "2026-12-31")).toEqual([2026, 2027])
    expect(yearsForRange("2026-04-01", "2027-03-31")).toEqual([2026, 2027, 2028])
  })
})
