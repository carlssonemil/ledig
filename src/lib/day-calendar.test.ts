import { describe, it, expect } from "vitest"
import {
  buildDayMap,
  createDayClassifier,
  monthUnion,
  monthUnionBounds,
  planCostForRange,
  type DaySettings,
  type PlannedEntry,
} from "./day-calendar"
import { buildMonths } from "./planning-utils"

const settings = (o: Partial<DaySettings> = {}): DaySettings => ({
  workingDays: [1, 2, 3, 4, 5],
  halfDaysEnabled: true,
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
  ...o,
})

// 2026: Dec 25 Fri, Jan 1 2027 Fri, Midsummer Day Sat Jun 20. 2027: Dec 25 Sat.
const holidays = [
  { date: "2026-06-20", name: "Midsommardagen" },
  { date: "2026-12-25", name: "Juldagen" },
  { date: "2026-12-26", name: "Annandag jul" },
  { date: "2027-01-01", name: "Nyårsdagen" },
  { date: "2027-12-25", name: "Juldagen" },
  { date: "2028-12-25", name: "Juldagen" },
  { date: "2029-12-25", name: "Juldagen" },
]

const entry = (o: Partial<PlannedEntry> = {}): PlannedEntry => ({
  id: "p1", date: "2026-11-17", label: null, isHalfDay: false, poolId: "pool", poolType: "normal", ...o,
})

describe("createDayClassifier", () => {
  const c = createDayClassifier(settings(), holidays)

  it("workday costs 1, weekend 0, holiday 0", () => {
    expect(c("2026-11-17")).toMatchObject({ kind: "default", cost: 1 })
    expect(c("2026-11-21")).toMatchObject({ kind: "weekend", cost: 0 })
    expect(c("2026-12-25")).toMatchObject({ kind: "holiday", cost: 0, holidayName: "Juldagen" })
  })

  it("eve before a holiday is a half day (0.5)", () => {
    expect(c("2026-12-24")).toMatchObject({ kind: "half", cost: 0.5, isHalfDayEve: true, halfDayHolidayName: "Juldagen" })
  })

  it("Saturday red day: Friday eve is the half day", () => {
    expect(c("2027-12-24")).toMatchObject({ kind: "half", cost: 0.5 }) // Dec 25 2027 is Sat
    expect(c("2027-12-23")).toMatchObject({ cost: 1 })
  })

  it("Monday red day gives no half day; Tuesday red day gives Monday", () => {
    expect(c("2028-12-24").isHalfDayEve).toBe(false) // Dec 25 2028 is Mon
    expect(c("2028-12-22").cost).toBe(1)
    expect(c("2029-12-24")).toMatchObject({ isHalfDayEve: true, cost: 0.5 }) // Dec 25 2029 is Tue -> Mon
  })

  it("January 1 gives a Dec 31 half day when the next year's holidays are present", () => {
    expect(c("2026-12-31")).toMatchObject({ kind: "half", cost: 0.5 })
  })

  it("half days disabled -> eves are plain workdays", () => {
    const off = createDayClassifier(settings({ halfDaysEnabled: false }), holidays)
    expect(off("2026-12-24")).toMatchObject({ kind: "default", cost: 1, isHalfDayEve: false })
  })

  it("full-day-off eves: cost 0 when enabled and half days on", () => {
    const eves = createDayClassifier(settings({ evesAreFullDaysOff: true }), holidays)
    expect(eves("2026-12-24")).toMatchObject({ kind: "holiday", cost: 0, holidayName: "Julafton" })
    expect(eves("2026-12-31")).toMatchObject({ kind: "holiday", cost: 0, holidayName: "Nyårsafton" })
    expect(eves("2026-06-19")).toMatchObject({ kind: "holiday", cost: 0, holidayName: "Midsommarafton" })
  })

  it("full-day-off eves are ignored when half days are disabled", () => {
    const x = createDayClassifier(settings({ halfDaysEnabled: false, evesAreFullDaysOff: true }), holidays)
    expect(x("2026-12-24")).toMatchObject({ kind: "default", cost: 1 })
  })

  it("rule 'manual' never makes half days", () => {
    const m = createDayClassifier(settings({ halfDayRule: "manual" }), holidays)
    expect(m("2026-12-24").cost).toBe(1)
  })

  it("rule 'before_select' only uses selected holidays", () => {
    const sel = createDayClassifier(
      settings({ halfDayRule: "before_select" }),
      [...holidays, { date: "2026-12-26", name: "Annandag jul" }, { date: "2026-11-19", name: "Annan" }],
    )
    expect(sel("2026-12-24").cost).toBe(0.5)
    expect(sel("2026-11-18").cost).toBe(1)
  })

  it("planned entry on a non-working weekday stays visible and carries its cost", () => {
    const sat = createDayClassifier(settings({ workingDays: [1, 2, 3, 4] }), holidays)
    expect(sat("2026-11-20")).toMatchObject({ kind: "weekend", cost: 0 })
    expect(sat("2026-11-20", entry({ date: "2026-11-20", poolType: "stored" }))).toMatchObject({ kind: "stored", cost: 1 })
    expect(sat("2026-11-20", entry({ date: "2026-11-20", isHalfDay: true }))).toMatchObject({ kind: "normal", cost: 0.5 })
  })

  it("planned half day on an eve renders as half; full day on an eve as the pool", () => {
    expect(c("2026-12-24", entry({ date: "2026-12-24", isHalfDay: true }))).toMatchObject({ kind: "half", cost: 0.5 })
    expect(c("2026-12-24", entry({ date: "2026-12-24" }))).toMatchObject({ kind: "normal", cost: 1 })
  })
})

describe("planCostForRange", () => {
  const c = createDayClassifier(settings({ evesAreFullDaysOff: false }), holidays)
  it("charges exactly like single days: skips weekends/holidays, halves eves", () => {
    // Wed Dec 23 .. Mon Dec 28 2026: 23 (1), 24 (0.5 eve), 25 hol, 26 hol, 27 Sun, 28 Mon (1)
    expect(planCostForRange("2026-12-23", "2026-12-28", c)).toEqual([
      { date: "2026-12-23", cost: 1 },
      { date: "2026-12-24", cost: 0.5 },
      { date: "2026-12-28", cost: 1 },
    ])
  })
  it("skips full-day-off eves; the half day moves to the day before", () => {
    const eves = createDayClassifier(settings({ evesAreFullDaysOff: true }), holidays)
    expect(planCostForRange("2026-12-23", "2026-12-24", eves)).toEqual([{ date: "2026-12-23", cost: 0.5 }])
  })
  it("empty when from > to", () => {
    expect(planCostForRange("2026-12-24", "2026-12-23", c)).toEqual([])
  })
})

describe("month helpers", () => {
  it("monthUnion dedupes and sorts across views", () => {
    const u = monthUnion(buildMonths(2026, "calendar", 4), buildMonths(2026, "accrual", 4))
    expect(u).toHaveLength(15)
    expect(u[0]).toEqual({ year: 2026, month: 0 })
    expect(u[14]).toEqual({ year: 2027, month: 2 })
  })
  it("monthUnionBounds gives first and last day", () => {
    const b = monthUnionBounds(buildMonths(2027, "calendar", 2), buildMonths(2027, "accrual", 2))
    expect(b.startKey).toBe("2027-01-01")
    expect(b.endKey).toBe("2028-01-31")
  })
})

describe("buildDayMap", () => {
  const months = [{ year: 2026, month: 10 }, { year: 2026, month: 11 }]
  const planned = [
    entry({ id: "a", date: "2026-11-17", label: "Höst", poolId: "pa", poolType: "stored" }),
    entry({ id: "b", date: "2026-11-21", poolType: "normal" }), // Saturday
    entry({ id: "c", date: "2026-12-24", isHalfDay: true, poolType: "extra" }),
  ]
  const map = buildDayMap({ months, settings: settings(), holidays, planned })

  it("covers every day of every month", () => {
    expect(Object.keys(map)).toHaveLength(30 + 31)
  })
  it("fills planned enrichment fields", () => {
    expect(map["2026-11-17"]).toMatchObject({
      state: "stored", plannedId: "a", plannedLabel: "Höst", plannedPoolId: "pa", plannedPoolType: "stored", plannedIsHalfDay: false,
    })
  })
  it("keeps a planned weekend day visible", () => {
    expect(map["2026-11-21"].state).toBe("normal")
  })
  it("half day eve gets split colours from the pool", () => {
    expect(map["2026-12-24"]).toMatchObject({ state: "half", halfTopColor: "var(--surface)", halfBottomColor: "var(--cell-extra)" })
  })
  it("unplanned half day eve uses the normal colour and names the holiday", () => {
    const m = buildDayMap({ months, settings: settings(), holidays, planned: [] })
    expect(m["2026-12-24"]).toMatchObject({ state: "half", halfBottomColor: "var(--cell-normal)", halfDayHolidayName: "Juldagen" })
    expect(m["2026-12-25"]).toMatchObject({ state: "holiday", holidayName: "Juldagen" })
    expect(m["2026-11-22"].state).toBe("weekend")
  })
  it("has no isToday", () => {
    expect("isToday" in map["2026-11-17"]).toBe(false)
  })
})
