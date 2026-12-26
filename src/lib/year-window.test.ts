import { describe, expect, it } from "vitest"
import { eachDay } from "./date-key"
import { buildMonths } from "./planning-utils"
import {
  balanceWindowFor, defaultYear, expiryHorizon, hasOwnVacationYear, loadedMonths, parseView, parseYearParam, windowContains, yearAfterViewSwitch,
} from "./year-window"

const JAN = { month: 1, day: 1 }
const APRIL = { month: 4, day: 1 }
const MID_APRIL = { month: 4, day: 15 }

describe("url parameters", () => {
  it("reads years and views", () => {
    expect(parseYearParam("2026")).toBe(2026)
    for (const v of ["1999", "2101", "abc", "20266", undefined, ["2026"]]) expect(parseYearParam(v as string)).toBeNull()
    expect(parseView("calendar", APRIL)).toBe("calendar")
    expect(parseView("whatever", APRIL)).toBe("accrual")
    expect(parseView("accrual", JAN)).toBe("calendar")
  })
  it("a vacation year from 15 January is not the calendar year", () => {
    expect(hasOwnVacationYear({ month: 1, day: 15 })).toBe(true)
    expect(hasOwnVacationYear(JAN)).toBe(false)
    expect(parseView(undefined, { month: 1, day: 15 })).toBe("accrual")
  })
})

describe("defaultYear", () => {
  it("is the vacation year containing today, counted from its start day", () => {
    expect(defaultYear("accrual", MID_APRIL, "2026-04-10")).toBe(2025)
    expect(defaultYear("accrual", MID_APRIL, "2026-04-15")).toBe(2026)
    expect(defaultYear("calendar", MID_APRIL, "2026-04-10")).toBe(2026)
  })
})

describe("balanceWindowFor", () => {
  it("calendar view: the vacation year with today in it, else with 1 January", () => {
    expect(balanceWindowFor("calendar", 2026, APRIL, "2026-02-01")).toEqual({ start: "2025-04-01", end: "2026-03-31" })
    expect(balanceWindowFor("calendar", 2027, APRIL, "2026-11-16")).toEqual({ start: "2026-04-01", end: "2027-03-31" })
  })
  it("vacation-year view: the one starting in the viewed year, 29 February clamped", () => {
    expect(balanceWindowFor("accrual", 2026, MID_APRIL, "2026-04-10")).toEqual({ start: "2026-04-15", end: "2027-04-14" })
    expect(balanceWindowFor("accrual", 2027, { month: 2, day: 29 }, "2027-01-01")).toEqual({ start: "2027-02-28", end: "2028-02-28" })
  })
})

describe("a vacation year starting in the middle of a month", () => {
  it("shows today every day of the year, from the year the page opens on", () => {
    for (const accrual of [JAN, APRIL, MID_APRIL, { month: 1, day: 15 }, { month: 2, day: 29 }, { month: 12, day: 31 }]) {
      const hidden = eachDay("2027-01-01", "2028-12-31").filter((d) => !windowContains(defaultYear("accrual", accrual, d), "accrual", accrual, d))
      expect(hidden).toEqual([])
    }
  })
  it("has the month it ends in as a thirteenth", () => {
    expect(buildMonths(2027, "accrual", MID_APRIL)).toHaveLength(13)
    expect(buildMonths(2027, "accrual", MID_APRIL).at(-1)).toEqual({ year: 2028, month: 3 })
    expect(buildMonths(2027, "accrual", APRIL)).toHaveLength(12)
    expect(buildMonths(2027, "calendar", MID_APRIL)).toHaveLength(12)
    expect(loadedMonths(2027, MID_APRIL).at(-1)).toEqual({ year: 2028, month: 6 })
  })
})

describe("loadedMonths", () => {
  it("covers both views plus one month before and three after, without gaps", () => {
    const months = loadedMonths(2027, APRIL)
    expect(months[0]).toEqual({ year: 2026, month: 11 })
    expect(months.at(-1)).toEqual({ year: 2028, month: 5 })
    expect(months).toHaveLength(19)
    expect(loadedMonths(2027, JAN)).toHaveLength(16)
  })
})

describe("expiryHorizon", () => {
  it("is the end of the third month after the year on screen", () => {
    expect(expiryHorizon("2026-12-31")).toBe("2027-03-31")
    expect(expiryHorizon("2027-03-31")).toBe("2027-06-30")
    expect(expiryHorizon("2026-11-30")).toBe("2027-02-28")
  })
})

describe("yearAfterViewSwitch", () => {
  it("keeps the year while the current window does not contain today", () => {
    expect(yearAfterViewSwitch(2024, "accrual", "calendar", APRIL, "2026-11-16")).toBe(2024)
  })
  it("keeps today in view when it falls outside the same-numbered window of the other view", () => {
    expect(windowContains(2026, "accrual", APRIL, "2027-02-10")).toBe(true)
    expect(windowContains(2026, "calendar", APRIL, "2027-02-10")).toBe(false)
    expect(yearAfterViewSwitch(2026, "accrual", "calendar", APRIL, "2027-02-10")).toBe(2027)
    expect(yearAfterViewSwitch(2026, "calendar", "accrual", APRIL, "2026-02-10")).toBe(2025)
  })
})
