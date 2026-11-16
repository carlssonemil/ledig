import { describe, expect, it } from "vitest"
import type { DayInfo, DayMap, PoolType } from "@/lib/day-map"
import { buildMonths, formatShortDate } from "@/lib/planning-utils"
import {
  defaultFocusIndex,
  derivePeriods,
  dayWord,
  formatDays,
  greeting,
  balanceWindowLabel,
  plannedByMonth,
  nextBreak,
  pillRange,
  plannedValue,
  stepMonth,
  windowBounds,
} from "@/lib/planning-view"

function keyOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Fills every day in [start, end] with weekend/default, then applies overrides. */
function build(startKey: string, endKey: string, overrides: Record<string, Partial<DayInfo>> = {}): DayMap {
  const map: DayMap = {}
  const end = new Date(endKey + "T00:00:00")
  for (let d = new Date(startKey + "T00:00:00"); d <= end; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay()
    map[keyOf(d)] = { state: wd === 0 || wd === 6 ? "weekend" : "default" }
  }
  for (const [k, o] of Object.entries(overrides)) map[k] = { ...map[k], ...o } as DayInfo
  return map
}

const plan = (pool: PoolType, label: string | null = null, half = false): Partial<DayInfo> => ({
  state: pool,
  plannedId: "x",
  plannedPoolType: pool,
  plannedLabel: label,
  plannedIsHalfDay: half,
})
const holiday: Partial<DayInfo> = { state: "holiday", holidayName: "Röd dag" }

function days(keys: string[], o: Partial<DayInfo>) {
  return Object.fromEntries(keys.map((k) => [k, o]))
}

describe("derivePeriods", () => {
  it("joins planned weekdays separated by a weekend into one period", () => {
    const keys = ["2026-06-22", "2026-06-23", "2026-06-24", "2026-06-25", "2026-06-26", "2026-06-29", "2026-06-30", "2026-07-01", "2026-07-02", "2026-07-03"]
    const periods = derivePeriods(build("2026-06-20", "2026-07-05", days(keys, plan("normal"))))
    expect(periods).toHaveLength(1)
    expect(periods[0]).toMatchObject({ start: "2026-06-22", end: "2026-07-03", days: 10, name: "Semester", pool: "normal" })
  })

  it("bridges holidays and weekends between planned days", () => {
    const map = build("2026-04-01", "2026-04-10", {
      "2026-04-02": plan("normal"),
      "2026-04-03": holiday,
      "2026-04-06": holiday,
      "2026-04-07": plan("normal"),
    })
    expect(derivePeriods(map)).toHaveLength(1)
  })

  it("splits when an unplanned weekday sits between planned days", () => {
    const map = build("2026-06-22", "2026-06-26", { "2026-06-22": plan("normal"), "2026-06-24": plan("normal") })
    expect(derivePeriods(map)).toHaveLength(2)
  })

  it("splits on label change and names periods by label", () => {
    const map = build("2026-06-22", "2026-06-24", {
      "2026-06-22": plan("normal", "Sommar"),
      "2026-06-23": plan("normal", "Sommar"),
      "2026-06-24": plan("normal", "Resa"),
    })
    const periods = derivePeriods(map)
    expect(periods.map((p) => p.name)).toEqual(["Sommar", "Resa"])
    expect(periods.map((p) => p.days)).toEqual([2, 1])
  })

  it("does not split on an unlabelled day inside a labelled run", () => {
    const keys = ["2026-07-06", "2026-07-07", "2026-07-08", "2026-07-09", "2026-07-10"]
    const map = build("2026-07-06", "2026-07-14", {
      ...days(keys, plan("normal", "Sommar")),
      "2026-07-13": plan("normal"),
      "2026-07-14": plan("normal", "Sommar"),
    })
    const periods = derivePeriods(map)
    expect(periods).toHaveLength(1)
    expect(periods[0]).toMatchObject({ name: "Sommar", days: 7 })
  })

  it("names a run by its first non-empty label even if the first day is unlabelled", () => {
    const map = build("2026-07-06", "2026-07-07", { "2026-07-06": plan("normal"), "2026-07-07": plan("normal", "Resa") })
    expect(derivePeriods(map)).toEqual([expect.objectContaining({ name: "Resa", days: 2 })])
  })

  it("names an all-half-day run 'Halvdag' and counts 0.5 per day", () => {
    const map = build("2026-09-17", "2026-09-18", { "2026-09-17": plan("normal", null, true), "2026-09-18": plan("normal", null, true) })
    const [p] = derivePeriods(map)
    expect(p).toMatchObject({ name: "Halvdag", days: 1 })
  })

  it("keeps one period across a month and year boundary through holidays", () => {
    const map = build("2026-12-26", "2027-01-06", {
      ...days(["2026-12-28", "2026-12-29", "2026-12-30"], plan("normal")),
      "2026-12-31": holiday,
      "2027-01-01": holiday,
      "2027-01-04": plan("normal"),
      "2027-01-05": plan("normal"),
    })
    const periods = derivePeriods(map)
    expect(periods).toHaveLength(1)
    expect(periods[0]).toMatchObject({ start: "2026-12-28", end: "2027-01-05", days: 5 })
  })

  it("picks the dominant pool, ties resolved normal → stored → extra", () => {
    const keys = ["2026-06-22", "2026-06-23", "2026-06-24", "2026-06-25", "2026-06-26"]
    const mixed = build("2026-06-22", "2026-06-26", {
      ...days(keys.slice(0, 3), plan("normal")),
      ...days(keys.slice(3), plan("stored")),
    })
    expect(derivePeriods(mixed)[0].pool).toBe("normal")
    const tie = build("2026-06-22", "2026-06-25", {
      ...days(keys.slice(0, 2), plan("stored")),
      ...days(keys.slice(2, 4), plan("extra")),
    })
    expect(derivePeriods(tie)[0].pool).toBe("stored")
  })

  it("returns no periods for an empty map", () => {
    expect(derivePeriods({})).toEqual([])
  })
})

describe("planned values", () => {
  const map = build("2026-11-01", "2026-12-31", {
    ...days(["2026-11-02", "2026-11-03", "2026-11-04"], plan("normal")),
    "2026-11-05": plan("normal", null, true),
    "2026-12-01": plan("normal"),
  })
  it("sums half days as 0.5 within a month", () => {
    const byMonth = plannedByMonth(map)
    expect(byMonth["2026-11"]).toBe(3.5)
    expect(byMonth["2026-12"]).toBe(1)
    expect(byMonth["2027-01"]).toBeUndefined()
  })
  it("sums over a key range", () => {
    expect(plannedValue(map)).toBe(4.5)
    expect(plannedValue(map, "2026-11-01", "2026-11-30")).toBe(3.5)
  })
})

describe("nextBreak", () => {
  const periods = derivePeriods(
    build("2026-11-16", "2027-01-05", {
      ...days(["2026-11-17", "2026-11-18"], plan("normal", "Höstlov")),
      ...days(["2026-12-28", "2026-12-29"], plan("normal", "Jul")),
    }),
  )
  it("is ongoing when today is inside a period", () => {
    expect(nextBreak(periods, "2026-11-17")).toEqual({ kind: "ongoing", name: "Höstlov", endKey: "2026-11-18" })
  })
  it("returns the nearest upcoming period with days until it", () => {
    expect(nextBreak(periods, "2026-11-19")).toEqual({ kind: "upcoming", name: "Jul", startKey: "2026-12-28", daysTo: 39 })
  })
  it("is none when nothing lies ahead", () => {
    expect(nextBreak(periods, "2027-02-01")).toEqual({ kind: "none" })
    expect(nextBreak([], "2026-11-16")).toEqual({ kind: "none" })
  })
})

describe("greeting", () => {
  it.each([
    [2, "Du har ", "två", " lediga dagar kvar."],
    [0, "Du har ", "inga", " lediga dagar kvar."],
    [1, "Du har ", "en", " ledig dag kvar."],
    [0.5, "Du har ", "en halv", " ledig dag kvar."],
    [2.5, "Du har ", "2,5", " lediga dagar kvar."],
    [10, "Du har ", "tio", " lediga dagar kvar."],
    [11, "Du har ", "11", " lediga dagar kvar."],
    [-2, "Du har planerat ", "2", " dagar för mycket."],
  ])("remaining %s", (remaining, lead, figure, tail) => {
    expect(greeting(remaining)).toEqual({ lead, figure, tail })
  })
})

describe("formatting helpers", () => {
  it("formats day counts with a decimal comma", () => {
    expect(formatDays(2.5)).toBe("2,5")
    expect(formatDays(3)).toBe("3")
  })
  it("chooses singular only for exactly one", () => {
    expect(dayWord(1)).toBe("dag")
    expect(dayWord(0.5)).toBe("dagar")
    expect(dayWord(2)).toBe("dagar")
  })
  it("formats short dates", () => {
    expect(formatShortDate("2026-12-12")).toBe("12 dec")
  })
})

describe("window helpers", () => {
  const months = buildMonths(2026, "accrual", 4)
  it("defaults focus to today's month, else the first month", () => {
    expect(defaultFocusIndex(months, "2026-11-16")).toBe(7)
    expect(defaultFocusIndex(months, "2025-01-05")).toBe(0)
  })
  it("derives window bounds", () => {
    expect(windowBounds(months)).toEqual({ startKey: "2026-04-01", endKey: "2027-03-31" })
  })
  it("steps months and signals crossing the window edge", () => {
    expect(stepMonth(11, 1)).toEqual({ index: 0, yearDelta: 1 })
    expect(stepMonth(0, -1)).toEqual({ index: 11, yearDelta: -1 })
    expect(stepMonth(5, 1)).toEqual({ index: 6, yearDelta: 0 })
  })
})

describe("pillRange", () => {
  it("shows five consecutive months around the focus, clamped to the window", () => {
    expect(pillRange(0)).toEqual([0, 1, 2, 3, 4])
    expect(pillRange(7)).toEqual([5, 6, 7, 8, 9])
    expect(pillRange(11)).toEqual([7, 8, 9, 10, 11])
  })
})

describe("balanceWindowLabel", () => {
  it("labels accrual years that start on the 1st", () => {
    expect(balanceWindowLabel({ start: "2026-04-01", end: "2027-03-31" })).toBe("Semesterår 2026/27")
    expect(balanceWindowLabel({ start: "2026-01-01", end: "2026-12-31" })).toBe("Semesterår 2026")
  })
  it("names the start date otherwise", () => {
    expect(balanceWindowLabel({ start: "2026-04-15", end: "2027-04-14" })).toBe("Semesterår från 15 april 2026")
  })
})
