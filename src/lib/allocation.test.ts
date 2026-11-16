import { describe, expect, it } from "vitest"
import { allocateDays, canBeHalfDay, inclusiveDayCount, rangePlanDays, type PoolInfo } from "./allocation"
import { createDayClassifier } from "./day-calendar"

const normal: PoolInfo = { id: "n", poolType: "normal", total: 2, accrualDate: "2026-01-01", expiryDate: null }
const stored = (id: string, total: number, expiryDate: string | null, accrualDate = "2026-01-01"): PoolInfo => ({
  id,
  poolType: "stored",
  total,
  accrualDate,
  expiryDate,
})
const day = (date: string, cost: 1 | 0.5 = 1) => ({ date, cost })
const base = { accrualMonth: 1, accrualDay: 1 }

describe("allocateDays", () => {
  it("follows the preferred pool type order per day and spills over when exhausted", () => {
    const r = allocateDays({
      ...base,
      days: [day("2026-03-02"), day("2026-03-03"), day("2026-03-04")],
      poolTypes: ["stored", "normal"],
      pools: [normal, stored("s", 2, null)],
      usage: [],
    })
    expect(r.ok && r.assignments.map((a) => a.poolId)).toEqual(["s", "s", "n"])
  })

  it("fails when the allowed types cannot cover all days", () => {
    const r = allocateDays({ ...base, days: [day("2026-03-02"), day("2026-03-03"), day("2026-03-04")], poolTypes: ["normal"], pools: [normal], usage: [] })
    expect(r).toMatchObject({ ok: false })
    expect(!r.ok && r.error).toContain("2 av 3")
  })

  it("counts the normal pool per accrual window of each planned date", () => {
    // Window 2026 is already full (2 used); 2027 days are free.
    const usage = [
      { poolId: "n", date: "2026-06-01", cost: 1 },
      { poolId: "n", date: "2026-06-02", cost: 1 },
    ]
    const ok = allocateDays({ ...base, days: [day("2027-01-04"), day("2027-01-05")], poolTypes: ["normal"], pools: [normal], usage })
    expect(ok.ok).toBe(true)
    const full = allocateDays({ ...base, days: [day("2026-06-03")], poolTypes: ["normal"], pools: [normal], usage })
    expect(full.ok).toBe(false)
  })

  it("honours accrual_day when splitting windows", () => {
    // Window boundary is Apr 15: Apr 10 belongs to the previous accrual year.
    const usage = [{ poolId: "n", date: "2026-04-14", cost: 1 }, { poolId: "n", date: "2026-04-13", cost: 1 }]
    const args = { accrualMonth: 4, accrualDay: 15, poolTypes: ["normal" as const], pools: [normal], usage }
    expect(allocateDays({ ...args, days: [day("2026-04-15")] }).ok).toBe(true)
    expect(allocateDays({ ...args, days: [day("2026-04-14")] }).ok).toBe(false)
  })

  it("checks expiry and accrual against the planned date, not today", () => {
    const pools = [stored("s", 5, "2026-06-30", "2026-03-01")]
    const run = (date: string) => allocateDays({ ...base, days: [day(date)], poolTypes: ["stored"], pools, usage: [] }).ok
    expect(run("2026-06-30")).toBe(true)
    expect(run("2026-07-01")).toBe(false)
    expect(run("2026-02-27")).toBe(false)
  })

  it("takes the earliest-expiring pool of a type first and shares stored balances across windows", () => {
    const pools = [stored("late", 5, "2027-12-31"), stored("soon", 1, "2026-12-31")]
    const r = allocateDays({ ...base, days: [day("2026-05-04"), day("2026-05-05")], poolTypes: ["stored"], pools, usage: [] })
    expect(r.ok && r.assignments.map((a) => a.poolId)).toEqual(["soon", "late"])
    const shared = allocateDays({
      ...base,
      days: [day("2027-05-03")],
      poolTypes: ["stored"],
      pools: [stored("s", 1, null)],
      usage: [{ poolId: "s", date: "2026-05-04", cost: 1 }],
    })
    expect(shared.ok).toBe(false)
  })

  it("charges half days as 0.5", () => {
    const r = allocateDays({ ...base, days: [day("2026-03-02", 0.5), day("2026-03-03", 0.5), day("2026-03-04", 1)], poolTypes: ["normal"], pools: [normal], usage: [] })
    expect(r.ok).toBe(true) // 0.5 + 0.5 + 1 = 2 fits exactly
    const over = allocateDays({ ...base, days: [day("2026-03-02", 0.5), day("2026-03-03", 1), day("2026-03-04", 1)], poolTypes: ["normal"], pools: [normal], usage: [] })
    expect(over.ok).toBe(false)
  })
})

describe("rangePlanDays", () => {
  const holidays = [
    ...["01-01", "04-03", "04-06", "05-01", "05-14", "06-06", "06-19", "06-20", "11-01", "12-25", "12-26", "04-05", "12-24"].map((md) => ({ date: `2026-${md}`, name: "x" })),
  ]
  const settings = { workingDays: [1, 2, 3, 4, 5], halfDaysEnabled: true, halfDayRule: "before_all" as const, evesAreFullDaysOff: false }

  it("skips weekends/holidays and charges half-day eves 0.5", () => {
    const classify = createDayClassifier(settings, holidays)
    const { days, skipped } = rangePlanDays("2026-04-01", "2026-04-07", classify, new Map())
    // Apr 1 Wed, 2 Thu (eve of Good Friday = half), 3 holiday, 4-5 weekend, 6 holiday, 7 Tue
    expect(days).toEqual([day("2026-04-01"), day("2026-04-02", 0.5), day("2026-04-07")])
    expect(skipped).toBe(4)
  })

  it("keeps the stored cost of days that are already planned", () => {
    const classify = createDayClassifier(settings, holidays)
    const { days } = rangePlanDays("2026-04-01", "2026-04-02", classify, new Map([["2026-04-02", false], ["2026-04-01", true]]))
    expect(days).toEqual([day("2026-04-01", 0.5), day("2026-04-02", 1)])
  })
})

describe("canBeHalfDay / inclusiveDayCount", () => {
  it("allows half days on eves, or anywhere with the manual rule", () => {
    expect(canBeHalfDay({ isHalfDayEve: true }, true, "before_all")).toBe(true)
    expect(canBeHalfDay({ isHalfDayEve: false }, true, "before_all")).toBe(false)
    expect(canBeHalfDay({ isHalfDayEve: false }, true, "manual")).toBe(true)
    expect(canBeHalfDay({ isHalfDayEve: false }, false, "manual")).toBe(false)
  })
  it("counts inclusively", () => {
    expect(inclusiveDayCount("2026-01-01", "2026-01-01")).toBe(1)
    expect(inclusiveDayCount("2026-01-01", "2026-12-31")).toBe(365)
  })
})
