import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import type { PlannedEntry } from "./day-calendar"
import type { DayInfo, DayMap, PoolType } from "./day-map"
import { dayOfWeek, eachDay } from "./date-key"
import type { PoolInfo } from "./pool-rules"
import { leftFor, planHeadline, previewPlan, type PlanInput } from "./plan-preview"

const pool = (id: string, poolType: PoolType, total: number): PoolInfo => ({ id, poolType, label: null, total, accrualDate: "2026-01-01", expiryDate: null })

function input(o: Partial<PlanInput> & { days?: Record<string, Partial<DayInfo>> } = {}): PlanInput {
  const dayMap: DayMap = {}
  for (const date of eachDay("2027-03-01", "2027-07-31")) {
    const base = [0, 6].includes(dayOfWeek(date)) ? "weekend" : "default"
    dayMap[date] = { state: base, baseState: base, ruleState: base, ...o.days?.[date] }
  }
  const planned = o.planned ?? []
  for (const p of planned) dayMap[p.date] = { ...dayMap[p.date], state: p.poolType, plannedId: p.id, plannedPoolType: p.poolType }
  return {
    from: "2027-06-21", to: "2027-06-24", use: ["normal", "stored", "extra"], accrual: { month: 1, day: 1 },
    pools: [pool("n", "normal", 25), pool("s", "stored", 1), pool("e", "extra", 4)], ...o, planned, dayMap,
  }
}
const eve: Partial<DayInfo> = { state: "holiday", baseState: "holiday", ruleState: "holiday", holidayName: "Midsommarafton" }
const planned = (date: string): PlannedEntry => ({ id: date, date, label: null, poolId: "n", poolType: "normal" })
const say = (i: PlanInput) => planHeadline(sv, previewPlan(i), i)

describe("previewPlan", () => {
  it("counts the whole stretch off and uses normal, then saved days", () => {
    const p = previewPlan(input({ days: { "2027-06-25": eve } }))
    expect(p).toMatchObject({ needed: 4, daysOff: 9, missing: [], took: { stored: 0, normal: 4, extra: 0 }, available: { stored: 1, normal: 25, extra: 4 } })
    expect(p.picks).toEqual({ "2027-06-21": "normal", "2027-06-22": "normal", "2027-06-23": "normal", "2027-06-24": "normal" })
  })
  it("a day marked as a workday ends the stretch", () => {
    const work: Partial<DayInfo> = { ruleState: "holiday", mark: "work", holidayName: "Midsommarafton" }
    expect(previewPlan(input({ days: { "2027-06-25": work } }))).toMatchObject({ needed: 4, daysOff: 6 })
  })
  it("already planned days cost nothing, keep their kind and count as off", () => {
    const p = previewPlan(input({ planned: [planned("2027-06-22"), planned("2027-06-25")] }))
    expect(p).toMatchObject({ needed: 3, alreadyPlanned: 1, daysOff: 9 })
    expect(p.picks["2027-06-22"]).toBeUndefined()
  })
  it("skips kinds that are not used", () => {
    expect(previewPlan(input({ use: ["extra"] })).took).toEqual({ normal: 0, stored: 0, extra: 4 })
  })
  it("uses each vacation year's own normal days", () => {
    const p = previewPlan(input({
      from: "2027-03-30", to: "2027-04-02", use: ["normal"], accrual: { month: 4, day: 1 }, pools: [pool("n", "normal", 2)],
      planned: [planned("2027-03-01"), planned("2027-03-02")],
    }))
    expect(p.missing).toEqual(["2027-03-30", "2027-03-31"])
    expect(Object.keys(p.picks)).toEqual(["2027-04-01", "2027-04-02"])
  })
  it("one picked day is a range of one", () => {
    expect(previewPlan(input({ from: "2027-06-23", to: null }))).toMatchObject({ needed: 1, daysOff: 1 })
  })
})

describe("planHeadline", () => {
  it("asks first", () => {
    expect(planHeadline(sv, null, null)).toEqual({ title: "När vill du vara ledig?", detail: "Tryck på första och sista dagen." })
  })
  it("says what you get", () => {
    expect(say(input({ days: { "2027-06-25": eve } }))).toEqual({ title: "4 semesterdagar ger 9 dagar ledigt.", detail: "21–24 jun." })
    expect(say(input({ from: "2027-06-23", to: null }))).toEqual({ title: "1 semesterdag ger 1 dag ledigt.", detail: "23 jun. Tryck på sista dagen om du vill ha fler." })
    expect(say(input({ planned: [planned("2027-06-22")] })).detail).toBe("21–24 jun, 1 redan planerad.")
  })
  it("says when the days don't suffice, with the kinds left out", () => {
    const pools = [pool("n", "normal", 3), pool("s", "stored", 1), pool("e", "extra", 4)]
    expect(say(input({ to: "2027-07-01", use: ["normal", "stored"], pools }))).toEqual({
      title: "9 semesterdagar behövs, men du har 4.", detail: "Välj en kortare period eller ta med extra dagar.",
    })
    expect(say(input({ pools: [pool("n", "normal", 0)] }))).toEqual({ title: "4 semesterdagar behövs, men du har inga kvar.", detail: "Välj en kortare period." })
  })
  it("says when it is free and why", () => {
    expect(say(input({ from: "2027-06-25", to: null, days: { "2027-06-25": eve } }))).toEqual({ title: "Kostar ingen semester.", detail: "Midsommarafton, 25 juni. Du är redan ledig då." })
    expect(say(input({ from: "2027-06-26", to: "2027-06-27" })).detail).toBe("Du är redan ledig då.")
    expect(say(input({ from: "2027-06-22", to: "2027-06-22", planned: [planned("2027-06-22")] })).detail).toBe("De här dagarna är redan planerade.")
  })
})

describe("leftFor", () => {
  const accrual = { month: 1, day: 1 }
  const pools = [pool("n", "normal", 5)]
  const taken = [planned("2027-06-21"), planned("2027-06-22")]
  it("before a day is picked, counts the year the calendar opens on", () => {
    expect(leftFor(null, "2027-01-01", pools, taken, accrual).normal).toBe(3)
    expect(leftFor(null, "2026-12-25", pools, taken, accrual).normal).toBe(5)
  })
  it("over two vacation years, counts the one with the most left", () => {
    expect(leftFor({ from: "2027-12-30", to: "2028-01-04" }, "2027-01-01", pools, taken, accrual).normal).toBe(5)
    expect(leftFor({ from: "2027-12-30", to: null }, "2027-01-01", pools, taken, accrual).normal).toBe(3)
  })
})
