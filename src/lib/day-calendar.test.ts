import { describe, expect, it } from "vitest"
import { buildDayMap, createDayClassifier, monthUnion, type DaySettings, type PlannedEntry } from "./day-calendar"
import type { DayMark } from "./day-map"
import { buildMonths } from "./planning-utils"

const settings = (o: Partial<DaySettings> = {}): DaySettings => ({
  workingDays: [1, 2, 3, 4, 5], halfDayRule: "before_all", evesAreFullDaysOff: true, ...o,
})
// As the holiday service delivers them: the three eves are in the list. 2026: Midsummer Day Sat 20 June, 25 Dec Fri.
const holidays = [
  { date: "2026-04-03", name: "Långfredagen" },
  { date: "2026-04-05", name: "Påskdagen" },
  { date: "2026-04-06", name: "Annandag påsk" },
  { date: "2026-05-14", name: "Kristi himmelsfärdsdag" },
  { date: "2026-06-19", name: "Midsommarafton" },
  { date: "2026-06-20", name: "Midsommardagen" },
  { date: "2026-12-24", name: "Julafton" },
  { date: "2026-12-25", name: "Juldagen" },
  { date: "2026-12-26", name: "Annandag jul" },
  { date: "2026-12-31", name: "Nyårsafton" },
  { date: "2027-01-01", name: "Nyårsdagen" },
]
const classifier = (o: Partial<DaySettings> = {}, marks: Array<[string, DayMark]> = []) =>
  createDayClassifier(settings(o), holidays, new Map(marks))

describe("createDayClassifier", () => {
  it("charges a full day for workdays and half-days, nothing for free days", () => {
    const c = classifier()
    expect(c("2026-11-17")).toMatchObject({ baseState: "default", cost: 1 })
    expect(c("2026-05-13")).toMatchObject({ baseState: "half", cost: 1, halfDayHolidayName: "Kristi himmelsfärdsdag" })
    expect(c("2026-11-21")).toMatchObject({ baseState: "weekend", cost: 0 })
    expect(c("2026-05-14")).toMatchObject({ baseState: "holiday", cost: 0, holidayName: "Kristi himmelsfärdsdag" })
  })
  it("eves follow the setting, not the holiday data", () => {
    for (const eve of ["2026-06-19", "2026-12-24", "2026-12-31"]) {
      expect(classifier()(eve)).toMatchObject({ baseState: "holiday", cost: 0 })
      expect(classifier({ evesAreFullDaysOff: false, halfDayRule: "none" })(eve)).toMatchObject({ baseState: "default", cost: 1, holidayName: undefined })
      expect(classifier({ evesAreFullDaysOff: false })(eve)).toMatchObject({ baseState: "half", cost: 1 })
      expect(classifier({ evesAreFullDaysOff: false, halfDayRule: "before_select" })(eve).baseState).toBe("half")
    }
    expect(classifier()("2026-12-24").holidayName).toBe("Julafton")
  })
  it("eves are free without any half-day rule too", () => {
    expect(classifier({ halfDayRule: "none" })("2026-12-24")).toMatchObject({ baseState: "holiday", cost: 0 })
  })
  it("a half-day moves to the day before a free eve", () => {
    expect(classifier()("2026-12-23").baseState).toBe("half")
    expect(classifier({ evesAreFullDaysOff: false })("2026-12-23").baseState).toBe("default")
  })
  it("rule none gives no half-days, rule before_select only some", () => {
    expect(classifier({ halfDayRule: "none" })("2026-05-13").baseState).toBe("default")
    expect(classifier({ halfDayRule: "before_select" })("2026-05-13").baseState).toBe("default")
    expect(classifier({ halfDayRule: "before_select" })("2026-04-02").baseState).toBe("half")
  })
  it("marks beat every rule and change no other day", () => {
    const c = classifier({}, [
      ["2026-12-24", "work"],
      ["2026-05-14", "work"],
      ["2026-11-21", "work"],
      ["2026-11-17", "half"],
      ["2026-05-13", "work"],
    ])
    expect(c("2026-12-24")).toMatchObject({ baseState: "default", ruleState: "holiday", mark: "work", cost: 1, holidayName: "Julafton" })
    expect(c("2026-05-14")).toMatchObject({ baseState: "default", ruleState: "holiday", cost: 1, holidayName: "Kristi himmelsfärdsdag" })
    expect(c("2026-11-21")).toMatchObject({ baseState: "default", ruleState: "weekend", cost: 1 })
    expect(c("2026-11-17")).toMatchObject({ baseState: "half", ruleState: "default", mark: "half", cost: 1 })
    expect(c("2026-05-13")).toMatchObject({ baseState: "default", ruleState: "half", cost: 1 })
    expect(c("2026-12-23").baseState).toBe("half")
    expect(c("2026-12-25").baseState).toBe("holiday")
  })
})

describe("monthUnion", () => {
  it("dedupes and sorts across views", () => {
    const u = monthUnion(buildMonths(2026, "calendar", 4), buildMonths(2026, "accrual", 4))
    expect(u).toHaveLength(15)
    expect(u[14]).toEqual({ year: 2027, month: 2 })
  })
})

describe("buildDayMap", () => {
  const months = [{ year: 2026, month: 10 }, { year: 2026, month: 11 }]
  const entry = (o: Partial<PlannedEntry>): PlannedEntry => ({ id: "p", date: "2026-11-17", label: null, poolId: "pool", poolType: "normal", ...o })
  const map = buildDayMap({
    months, settings: settings(), holidays, marks: new Map([["2026-11-18", "half" as const]]),
    planned: [
      entry({ id: "a", label: "Höst", poolId: "pa", poolType: "stored" }),
      entry({ id: "b", date: "2026-11-21" }),
      entry({ id: "c", date: "2026-12-23", poolType: "extra" }),
      entry({ id: "outside", date: "2027-02-02" }),
    ],
  })
  it("covers every day of the months and nothing else", () => {
    expect(Object.keys(map)).toHaveLength(30 + 31)
  })
  it("shows planned days as their kind and remembers the day underneath", () => {
    expect(map["2026-11-17"]).toMatchObject({ state: "stored", baseState: "default", plannedId: "a", plannedLabel: "Höst", plannedPoolId: "pa", plannedPoolType: "stored" })
    expect(map["2026-11-21"]).toMatchObject({ state: "normal", baseState: "weekend" })
    expect(map["2026-12-23"]).toMatchObject({ state: "extra", baseState: "half" })
  })
  it("shows marks", () => {
    expect(map["2026-11-18"]).toMatchObject({ state: "half", ruleState: "default", mark: "half" })
  })
})
