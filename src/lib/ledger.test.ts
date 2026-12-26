import { describe, expect, it } from "vitest"
import { eachDay } from "./date-key"
import { assignDays, balanceFor, balanceOn, createLedger, kindsWithDaysLeft, mostPlanned, PLAN_ORDER, upcomingExpiries, usableFrom, type PoolInfo } from "./pool-rules"

const JAN = { month: 1, day: 1 }
const normal: PoolInfo = { id: "n", poolType: "normal", label: null, total: 25, accrualDate: "2026-01-01", expiryDate: null }
const batch = (o: Partial<PoolInfo> = {}): PoolInfo => ({
  id: "b", poolType: "stored", label: "Från 2026", total: 5, accrualDate: "2027-01-01", expiryDate: "2031-12-31", savedFrom: 2026, followsYear: true, ...o,
})
const days = (poolId: string, from: string, n: number) => eachDay(from, "2027-12-31").slice(0, n).map((date) => ({ poolId, date }))
/** 18 of 25 used in 2026. */
const used = days("n", "2026-06-01", 18)
const left = (usage: ReturnType<typeof days>, b = batch()) => {
  const ledger = createLedger([normal, b], usage, JAN)
  return { normal: ledger.left(normal, "2026-12-01"), saved: ledger.left(b, "2027-03-01") }
}

describe("a batch that follows its year", () => {
  it("shares its days with the year", () => {
    expect(left(used)).toEqual({ normal: 7, saved: 5 })
    expect(left([...used, ...days("b", "2027-03-01", 3)])).toEqual({ normal: 4, saved: 2 })
    expect(left([...used, ...days("n", "2026-11-01", 6)])).toEqual({ normal: 1, saved: 1 })
  })
  it("never has less than nothing when the year is overdrawn", () => {
    expect(left(days("n", "2026-05-01", 27))).toEqual({ normal: -2, saved: 0 })
  })
  it("one with a fixed number takes all of it from the year, whatever is planned", () => {
    const fixed = batch({ followsYear: false })
    expect(left(used, fixed)).toEqual({ normal: 2, saved: 5 })
    expect(left([...used, ...days("b", "2027-03-01", 3)], fixed)).toEqual({ normal: 2, saved: 2 })
  })
  it("pays from its first day only, and isn't counted in the year it comes from", () => {
    const pools = [normal, batch()]
    expect(balanceOn(pools, used, "2026-12-31", JAN)).toEqual({ normal: 7, stored: 0, extra: 0 })
    expect(balanceOn(pools, used, "2027-01-01", JAN)).toEqual({ normal: 25, stored: 5, extra: 0 })
    expect(balanceFor(pools, used, { start: "2026-01-01", end: "2026-12-31" }, "2026-12-26", JAN)).toEqual({ normal: 7, stored: 0, extra: 0 })
    expect(balanceFor(pools, used, { start: "2027-01-01", end: "2027-12-31" }, "2026-12-26", JAN)).toEqual({ normal: 25, stored: 5, extra: 0 })
  })
  it("a vacation over New Year never uses more than the year has", () => {
    const only2026: PoolInfo = { ...normal, annual: [{ fromYear: 2027, days: 0 }] }
    const range = eachDay("2026-12-26", "2027-01-10").map((date) => ({ date, poolTypes: PLAN_ORDER }))
    const { assignments, missing } = assignDays(range, [only2026, batch()], used, JAN)
    expect(assignments.map((a) => a.poolId).join("")).toBe("nnnnnnb")
    expect(missing).toHaveLength(9)
  })
  it("is in the lists as long as something is left", () => {
    const full = [...used, ...days("n", "2026-11-01", 7)]
    expect(kindsWithDaysLeft([normal, batch()], used, "2026-12-26", JAN)).toEqual(new Set(["stored"]))
    expect(kindsWithDaysLeft([normal, batch()], full, "2026-12-26", JAN)).toEqual(new Set())
    expect(upcomingExpiries([normal, batch()], used, "2026-12-26", JAN)).toMatchObject([{ left: 5 }])
    expect(upcomingExpiries([normal, batch()], full, "2026-12-26", JAN)).toEqual([])
  })
})

describe("usableFrom", () => {
  it("is the first day of a batch that can't be used yet", () => {
    const from = (date: string, pools = [normal, batch()]) => usableFrom(pools, used, date, "stored", JAN)
    expect(from("2026-12-28")).toBe("2027-01-01")
    expect(from("2027-01-01")).toBeNull()
    expect(from("2026-12-28", [normal, batch({ total: 0 })])).toBeNull()
    expect(from("2026-12-28", [normal, batch({ savedFrom: null, followsYear: false })])).toBeNull()
  })
})

describe("mostPlanned", () => {
  it("adds the days saved from each year", () => {
    const saved = new Map([[2026, 5], [2029, 3]])
    expect(mostPlanned(["2026-05-04"], JAN, 2026, false, saved)).toBe(6)
    expect(mostPlanned(["2026-05-04"], JAN, 2027, false, saved)).toBe(0)
    expect(mostPlanned(["2026-05-04"], JAN, 2027, true, saved)).toBe(3)
  })
})
