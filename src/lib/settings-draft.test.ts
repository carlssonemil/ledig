import { describe, expect, it } from "vitest"
import { mergeAnnual } from "./annual-days"
import type { PoolInfo } from "./pool-rules"
import { changeStart, draftFrom, followingDays } from "./settings-draft"
import type { Settings } from "./settings-row"

const settings: Settings = { annualDays: 25, accrualMonth: 1, accrualDay: 31, workingDays: [1, 2], halfDayRule: "none", evesAreFullDaysOff: true, autoSave: true, autoSaveLimit: null }
const pool = (id: string, poolType: PoolInfo["poolType"], total: number): PoolInfo => ({ id, poolType, label: id, total, accrualDate: "2026-01-01", expiryDate: null })

describe("draftFrom", () => {
  it("takes the settings, this year and the next, and every batch but the normal days", () => {
    const draft = draftFrom(settings, [pool("n", "normal", 25), pool("s", "stored", 4.5), pool("e", "extra", 2)], [], "2027-06-01")
    expect(draft).toMatchObject({ accrualMonth: 1, accrualDay: 31, workingDays: [1, 2], annual: [{ fromYear: 2027, days: 25 }, { fromYear: 2028, days: 25 }] })
    expect(draft.batches.map((b) => [b.id, b.dayCount])).toEqual([["s", 4.5], ["e", 2]])
  })
})

describe("the previous year", () => {
  const normal = pool("n", "normal", 25)
  const years = (todayKey: string, ...dates: string[]) =>
    draftFrom({ ...settings, accrualDay: 1 }, [normal], dates.map((date) => ({ id: date, date, label: null, poolId: "n", poolType: "normal" as const })), todayKey).annual.map((a) => a.fromYear)
  it("is there for three months when it has planned days", () => {
    expect(years("2027-01-02", "2026-07-06")).toEqual([2026, 2027, 2028])
    expect(years("2027-03-31", "2026-07-06")).toEqual([2026, 2027, 2028])
    expect(years("2027-04-01", "2026-07-06")).toEqual([2027, 2028])
    expect(years("2027-01-02", "2025-07-07")).toEqual([2027, 2028])
  })
})

describe("changeStart", () => {
  const TODAY = "2027-02-10"
  const start = { ...settings, accrualDay: 1 }
  const taken = (...dates: string[]) => dates.map((date) => ({ id: date, date, label: null, poolId: "n", poolType: "normal" as const }))
  const row = (fromYear: number, days: number) => ({ fromYear, days })
  const saved = (rows: ReturnType<typeof row>[], ...dates: string[]) => ({ pools: [{ ...pool("n", "normal", 25), annual: rows }], planned: taken(...dates) })
  const open = (current: ReturnType<typeof saved>, today = TODAY, month = 1) => draftFrom({ ...start, accrualMonth: month }, current.pools, current.planned, today)

  it("moves the day when the new month is shorter", () => {
    const draft = draftFrom(settings, [], [], TODAY)
    const now = { pools: [], planned: [] }
    expect(changeStart(draft, { month: 4 }, TODAY, now)).toMatchObject({ accrualMonth: 4, accrualDay: 30 })
    expect(changeStart(draft, { month: 2 }, TODAY, now)).toMatchObject({ accrualMonth: 2, accrualDay: 29 })
    expect(changeStart(draft, { day: 15 }, TODAY, now)).toMatchObject({ accrualMonth: 1, accrualDay: 15 })
  })
  it("in setup the numbers stay with this vacation year and the next", () => {
    const draft = { ...draftFrom(start, [], [], TODAY), annual: [row(2027, 12), row(2028, 25)] }
    const now = { pools: [], planned: [] }
    const april = changeStart(draft, { month: 4 }, TODAY, now)
    expect(april.annual).toEqual([row(2026, 12), row(2027, 25)])
    expect(changeStart(april, { month: 1 }, TODAY, now).annual).toEqual(draft.annual)
  })
  it("saved numbers stay with their own year", () => {
    const current = saved([row(2027, 30)])
    expect(changeStart(open(current), { month: 4 }, TODAY, current).annual).toEqual([row(2026, 25), row(2027, 30)])
  })
  it("there and back changes nothing, whether or not it was saved in between", () => {
    for (const rows of [[row(2027, 30)], [row(2026, 30)], [row(2027, 30), row(2028, 32)]]) {
      const current = saved(rows, "2026-07-06")
      const draft = open(current)
      const april = changeStart(draft, { month: 4 }, TODAY, current)
      expect(changeStart(april, { month: 1 }, TODAY, current).annual).toEqual(draft.annual)
    }
    const once = mergeAnnual(25, [row(2027, 30)], changeStart(open(saved([row(2027, 30)])), { month: 4 }, TODAY, saved([row(2027, 30)])).annual)
    expect(once).toEqual([row(2027, 30)])
    const back = saved(once)
    expect(mergeAnnual(25, once, changeStart(open(back, TODAY, 4), { month: 1 }, TODAY, back).annual)).toEqual([row(2027, 30)])
  })
  it("never touches the year before the ones shown", () => {
    const current = saved([row(2026, 30)], "2026-07-06")
    const draft = open(current, "2027-01-10")
    expect(draft.annual).toHaveLength(3)
    const april = changeStart(draft, { month: 4 }, "2027-01-10", current)
    expect(april.annual).toEqual([row(2026, 30), row(2027, 30)])
    expect(mergeAnnual(25, [row(2026, 30)], april.annual)).toEqual([row(2026, 30)])
  })
  it("keeps numbers that were just changed", () => {
    const current = saved([row(2027, 30)])
    const draft = { ...open(current), annual: [row(2027, 31), row(2028, 31)] }
    const april = changeStart(draft, { month: 4 }, TODAY, current)
    expect(april.annual).toEqual([row(2026, 25), row(2027, 31)])
    expect(changeStart(april, { month: 1 }, TODAY, current).annual).toEqual(draft.annual)
  })
})

describe("batches saved from a year", () => {
  const normal = pool("n", "normal", 25)
  const planned = Array.from({ length: 18 }, (_, i) => `2026-06-${String(i + 1).padStart(2, "0")}`).map((date) => ({ id: date, date, label: null, poolId: "n", poolType: "normal" as const }))
  const saved = (o: Partial<PoolInfo> = {}): PoolInfo => ({ ...pool("y", "stored", 5), accrualDate: "2027-01-01", savedFrom: 2026, followsYear: true, ...o })
  const now = { ...settings, accrualDay: 1 }
  it("are in the draft, unless nothing is saved", () => {
    expect(draftFrom(now, [normal, saved()], planned, "2026-12-26").batches).toMatchObject([{ id: "y", dayCount: 5, follows: true }])
    expect(draftFrom(now, [normal, saved({ followsYear: false })], planned, "2026-12-26").batches).toMatchObject([{ follows: false }])
    expect(draftFrom(now, [normal, saved({ followsYear: false, total: 0 })], planned, "2026-12-26").batches).toEqual([])
  })
  it("show what the draft would give, but an ended year keeps what it has", () => {
    const current = { pools: [normal, saved()], planned, settings: now }
    const draft = draftFrom(now, current.pools, planned, "2026-12-26")
    const days = (change: Partial<typeof draft>, today = "2026-12-26") => followingDays({ ...draft, ...change }, saved(), current, today)
    expect([days({}), days({ autoSaveLimit: 6 }), days({ autoSave: false })]).toEqual([5, 6, 0])
    expect(days({ annual: [{ fromYear: 2026, days: 24 }, { fromYear: 2027, days: 24 }] })).toBe(4)
    expect(days({ autoSave: false }, "2027-01-05")).toBe(5)
    expect(days({ autoSave: false, annual: [{ fromYear: 2026, days: 23 }, { fromYear: 2027, days: 25 }] }, "2027-01-05")).toBe(3)
  })
})
