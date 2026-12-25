import { describe, expect, it } from "vitest"
import type { DayInfo, DayMap, PoolType } from "@/lib/day-map"
import { buildMonths } from "@/lib/planning-utils"
import {
  derivePeriods,
  dayWord,
  formatDays,
  nextBreak,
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
    const state = wd === 0 || wd === 6 ? "weekend" : "default"
    map[keyOf(d)] = { state, baseState: state, ruleState: state }
  }
  for (const [k, o] of Object.entries(overrides)) map[k] = { ...map[k], ...o } as DayInfo
  return map
}

const plan = (pool: PoolType, label: string | null = null): Partial<DayInfo> => ({
  state: pool,
  plannedId: "x",
  plannedPoolType: pool,
  plannedLabel: label,
})
const holiday: Partial<DayInfo> = { state: "holiday", baseState: "holiday", ruleState: "holiday", holidayName: "Röd dag" }

function days(keys: string[], o: Partial<DayInfo>) {
  return Object.fromEntries(keys.map((k) => [k, o]))
}

describe("derivePeriods", () => {
  it("joins planned weekdays separated by a weekend into one period", () => {
    const keys = ["2026-06-22", "2026-06-23", "2026-06-24", "2026-06-25", "2026-06-26", "2026-06-29", "2026-06-30", "2026-07-01", "2026-07-02", "2026-07-03"]
    const periods = derivePeriods(build("2026-06-20", "2026-07-05", days(keys, plan("normal"))))
    expect(periods).toHaveLength(1)
    expect(periods[0]).toMatchObject({ start: "2026-06-22", end: "2026-07-03", days: 10, name: "Ledigt", label: null })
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

  it("a day marked as a workday keeps two vacations apart, even on a weekend", () => {
    const map = build("2026-06-22", "2026-06-30", {
      "2026-06-26": plan("normal"),
      "2026-06-27": { state: "default", baseState: "default", ruleState: "weekend", mark: "work" },
      "2026-06-29": plan("normal"),
    })
    expect(derivePeriods(map)).toHaveLength(2)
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

  it("counts the kinds in the order they come", () => {
    const map = build("2026-06-22", "2026-06-26", {
      ...days(["2026-06-22", "2026-06-25"], plan("stored")),
      ...days(["2026-06-23", "2026-06-24", "2026-06-26"], plan("normal")),
    })
    expect(derivePeriods(map)[0].kinds).toEqual([{ pool: "stored", days: 2 }, { pool: "normal", days: 3 }])
  })

  it("returns no periods for an empty map", () => {
    expect(derivePeriods({})).toEqual([])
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
})

describe("window helpers", () => {
  const months = buildMonths(2026, "accrual", { month: 4, day: 1 })
  it("derives window bounds", () => {
    expect(windowBounds(months)).toEqual({ startKey: "2026-04-01", endKey: "2027-03-31" })
  })
})

describe("nextBreak beyond the loaded months", () => {
  const planned = [
    { date: "2028-07-04", label: "Sommar" },
    { date: "2028-07-03", label: null },
  ]
  it("finds a vacation in a later year", () => {
    expect(nextBreak([], "2028-07-01", planned)).toEqual({ kind: "upcoming", name: "Ledigt", startKey: "2028-07-03", daysTo: 2 })
  })
  it("ignores past days", () => {
    expect(nextBreak([], "2029-01-01", planned)).toEqual({ kind: "none" })
  })
})
