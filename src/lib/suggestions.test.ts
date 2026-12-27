import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import { buildDayMap, type DaySettings, type PlannedEntry } from "./day-calendar"
import type { DayMark, PoolType } from "./day-map"
import { eachDay } from "./date-key"
import type { NationalHoliday } from "./holidays"
import { previewPlan } from "./plan-preview"
import type { Accrual, PoolInfo } from "./pool-rules"
import { ordinaryDaysOff, suggestVacations, type SuggestionGroup } from "./suggestions"
import { loadedMonths } from "./year-window"

/** Sweden's holidays with the names and dates the holiday service gives. The movable ones differ per year. */
const MOVABLE: Record<number, { goodFriday: string; easter: string; easterMonday: string; ascension: string; whitsun: string; midsummerEve: string; midsummer: string; allSaints: string }> = {
  2026: { goodFriday: "04-03", easter: "04-05", easterMonday: "04-06", ascension: "05-14", whitsun: "05-24", midsummerEve: "06-19", midsummer: "06-20", allSaints: "10-31" },
  2027: { goodFriday: "03-26", easter: "03-28", easterMonday: "03-29", ascension: "05-06", whitsun: "05-16", midsummerEve: "06-25", midsummer: "06-26", allSaints: "11-06" },
  2028: { goodFriday: "04-14", easter: "04-16", easterMonday: "04-17", ascension: "05-25", whitsun: "06-04", midsummerEve: "06-23", midsummer: "06-24", allSaints: "11-04" },
  2030: { goodFriday: "04-19", easter: "04-21", easterMonday: "04-22", ascension: "05-30", whitsun: "06-09", midsummerEve: "06-21", midsummer: "06-22", allSaints: "11-02" },
  2035: { goodFriday: "03-23", easter: "03-25", easterMonday: "03-26", ascension: "05-03", whitsun: "05-13", midsummerEve: "06-22", midsummer: "06-23", allSaints: "11-03" },
}
function holidaysOf(year: number): NationalHoliday[] {
  const m = MOVABLE[year]
  const fixed: Array<[string, string]> = [
    ["01-01", "Nyårsdagen"], ["01-06", "Trettondedag jul"], ["05-01", "Första maj"], ["06-06", "Sveriges nationaldag"],
    ["12-24", "Julafton"], ["12-25", "Juldagen"], ["12-26", "Annandag jul"], ["12-31", "Nyårsafton"],
  ]
  const moving: Array<[string, string]> = m
    ? [
        [m.goodFriday, "Långfredagen"], [m.easter, "Påskdagen"], [m.easterMonday, "Annandag påsk"], [m.ascension, "Kristi himmelsfärdsdag"],
        [m.whitsun, "Pingstdagen"], [m.midsummerEve, "Midsommarafton"], [m.midsummer, "Midsommardagen"], [m.allSaints, "Alla helgons dag"],
      ]
    : []
  return [...fixed, ...moving].map(([day, name]) => ({ date: `${year}-${day}`, name }))
}

const pool = (id: string, poolType: PoolType, total: number, expiryDate: string | null = null): PoolInfo => ({ id, poolType, label: null, total, accrualDate: "2020-01-01", expiryDate })
const plan = (from: string, to = from): PlannedEntry[] => eachDay(from, to).map((date) => ({ id: date, date, label: null, poolId: "n", poolType: "normal" }))

type Options = {
  year?: number; today?: string; settings?: Partial<DaySettings>; accrual?: Accrual; pools?: PoolInfo[]
  planned?: PlannedEntry[]; marks?: Array<[string, DayMark]>; missingHolidays?: number[]; startKey?: string; endKey?: string
}
function setup({ year = 2027, today = `${year}-01-01`, settings: s, accrual = { month: 1, day: 1 }, pools = [pool("n", "normal", 25)], planned = [], marks = [], missingHolidays, ...bounds }: Options = {}) {
  const settings = { workingDays: [1, 2, 3, 4, 5], halfDayRule: "before_all" as const, evesAreFullDaysOff: true, autoSave: true, autoSaveLimit: null, annualDays: 25, accrualMonth: accrual.month, accrualDay: accrual.day, ...s }
  const holidays = [year - 1, year, year + 1, year + 2].flatMap(holidaysOf)
  const dayMap = buildDayMap({ months: loadedMonths(year, accrual), settings, holidays, marks: new Map(marks), planned })
  return { data: { settings, dayMap, pools, planned, missingHolidays }, todayKey: today, startKey: bounds.startKey ?? `${year}-01-01`, endKey: bounds.endKey ?? `${year}-12-31` }
}
const say = (groups: SuggestionGroup[]) =>
  Object.fromEntries(groups.map((g) => [sv.plan.lengths[g.length], g.suggestions.map((x) => `${x.name} ${x.from.slice(5)}..${x.to.slice(5)} ${x.cost}→${x.daysOff}`)]))
const suggest = (o?: Options) => say(suggestVacations(setup(o)))
const names = (o: Options, label = "En vecka") => (suggest(o)[label] ?? []).map((x) => x.replace(/ \d\d-.*/, ""))

describe("ordinaryDaysOff", () => {
  it("is the longest stretch without any red days", () => {
    expect([1, 2, 3, 4, 5, 8, 10].map((n) => ordinaryDaysOff(n, [1, 2, 3, 4, 5]))).toEqual([3, 4, 5, 6, 9, 12, 16])
    expect([1, 4, 8].map((n) => ordinaryDaysOff(n, [1, 2, 3, 4]))).toEqual([4, 10, 17])
  })
})

describe("suggestVacations", () => {
  it("finds the good openings of 2027, best use of each, in date order", () => {
    expect(suggest()).toEqual({
      Långhelg: [
        "Trettonhelgen 01-04..01-05 2→7", "Påsk 03-30..03-30 1→5", "Kristi himmelsfärd 05-07..05-07 1→4",
        "Midsommar 06-28..06-28 1→4", "Jul 12-27..12-27 1→4", "Nyår 12-30..12-30 1→4",
      ],
      "En vecka": [
        "Trettonhelgen 01-04..01-08 4→11", "Påsk 03-30..04-02 4→10", "Kristi himmelsfärd 05-03..05-07 4→9",
        "Midsommar 06-21..06-24 4→9", "Jul och nyår 12-27..12-30 4→10",
      ],
      "Två veckor": ["Trettonhelgen 01-04..01-13 7→14", "Påsk 03-22..04-02 8→16", "Jul och nyår 12-27..01-07 8→17"],
    })
  })
  it("shows each opening once when red days lie close together", () => {
    for (const year of [2030, 2035]) {
      for (const g of suggestVacations(setup({ year }))) {
        g.suggestions.slice(1).forEach((s, i) => expect(s.start > g.suggestions[i].end, `${year} ${g.length}${s.name}`).toBe(true))
      }
    }
    expect(suggest({ year: 2030 })["En vecka"]).toEqual([
      "Nyår 01-02..01-04 3→9", "Påsk 04-23..04-30 6→13", "Kristi himmelsfärd 05-31..06-07 5→11", "Midsommar 06-17..06-20 4→9", "Jul och nyår 12-23..12-30 3→12",
    ])
  })
  it("every suggestion beats an ordinary year and gives two days off per vacation day", () => {
    for (const year of [2026, 2027, 2028, 2030, 2035]) {
      for (const s of suggestVacations(setup({ year })).flatMap((g) => g.suggestions)) {
        expect(s.daysOff).toBeGreaterThan(ordinaryDaysOff(s.cost, [1, 2, 3, 4, 5]))
        expect(s.daysOff).toBeGreaterThanOrEqual(2 * s.cost)
      }
    }
  })
  it("promises exactly what the planning dialog then shows", () => {
    const input = setup({ pools: [pool("n", "normal", 25), pool("s", "stored", 4, "2027-03-31")] })
    const { dayMap, pools, planned } = input.data
    for (const s of suggestVacations(input).flatMap((g) => g.suggestions)) {
      const preview = previewPlan({ from: s.from, to: s.to, use: ["normal", "stored", "extra"], dayMap, pools, planned, accrual: { month: 1, day: 1 } })
      expect(preview).toMatchObject({ needed: s.cost, daysOff: s.daysOff, missing: [], alreadyPlanned: 0, picks: s.picks })
    }
  })
  it("leaves out openings that have passed, but not one that has its first vacation day today", () => {
    expect(names({ today: "2027-05-03" })).toEqual(["Kristi himmelsfärd", "Midsommar", "Jul och nyår"])
    expect(names({ today: "2027-05-04" })).toEqual(["Midsommar", "Jul och nyår"])
    expect(suggest({ year: 2026, today: "2026-12-26" })["En vecka"]).toEqual(["Jul och nyår 12-28..12-30 3→11"])
    expect(suggest({ year: 2026, today: "2026-12-31" })).toEqual({})
    expect(suggest({ today: "2028-02-01" })).toEqual({})
  })
  it("leaves out openings inside or right beside planned vacation", () => {
    expect(names({ planned: plan("2027-03-22", "2027-03-25") })).not.toContain("Påsk")
    expect(names({ planned: plan("2027-06-28", "2027-07-16") })).toEqual(["Trettonhelgen", "Påsk", "Kristi himmelsfärd", "Jul och nyår"])
  })
  it("suggests only what the days left can pay for, and falls back on something cheaper", () => {
    expect(suggest({ pools: [pool("n", "normal", 0)] })).toEqual({})
    expect(Object.keys(suggest({ pools: [pool("n", "normal", 1)] }))).toEqual(["Långhelg"])
    expect(names({ pools: [pool("s", "stored", 4, "2027-04-02")] })).toEqual(["Trettonhelgen", "Påsk"])
  })
  it("a red day marked as a workday is no opening", () => {
    expect(names({ marks: [["2027-05-06", "work"]] })).not.toContain("Kristi himmelsfärd")
  })
  it("eves only count when they are free", () => {
    const o = suggest({ settings: { evesAreFullDaysOff: false } })
    expect(JSON.stringify(o)).not.toMatch(/Midsommar|Jul/)
  })
  it("prefers not to spend a whole day on a half-day", () => {
    expect(suggest({ settings: { halfDayRule: "none" } })["En vecka"][1]).toBe("Påsk 03-22..03-25 4→10")
    expect(suggest()["En vecka"][1]).toBe("Påsk 03-30..04-02 4→10")
  })
  it("compares a four-day week with itself", () => {
    const o = { settings: { workingDays: [1, 2, 3, 4] } }
    expect(names(o)).not.toContain("Midsommar")
    expect(suggest(o)["En vecka"][0]).toBe("Trettonhelgen 01-04..01-07 3→11")
  })
  it("counts each vacation year's own days, and follows the months on screen", () => {
    const accrual = { month: 4, day: 1 }
    const o: Options = { accrual, startKey: "2027-04-01", endKey: "2028-03-31", pools: [pool("n", "normal", 4)] }
    expect(names({ ...o, today: "2027-01-01" })).toEqual(["Kristi himmelsfärd", "Midsommar", "Jul och nyår"])
    // Last year's four days are used; this year's are not.
    expect(names({ ...o, today: "2027-01-01", planned: plan("2027-02-01", "2027-02-04") })).toHaveLength(3)
    // This year's are used in October.
    expect(suggest({ ...o, today: "2027-01-01", planned: plan("2027-10-04", "2027-10-07") })).toEqual({})
  })
  it("doesn't guess when holidays are missing, or cut off a stretch where the loaded days end", () => {
    expect(suggest({ missingHolidays: [2027] })).toEqual({})
    const input = setup()
    const dayMap = Object.fromEntries(Object.entries(input.data.dayMap).filter(([d]) => d <= "2027-12-31"))
    const cut = say(suggestVacations({ ...input, data: { ...input.data, dayMap } }))
    expect(JSON.stringify(cut["En vecka"])).not.toContain("nyår")
  })
})
