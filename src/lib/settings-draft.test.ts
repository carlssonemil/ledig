import { describe, expect, it } from "vitest"
import type { PoolInfo } from "./pool-rules"
import { changeStart, draftFrom } from "./settings-draft"
import type { Settings } from "./settings-row"

const settings: Settings = { annualDays: 25, accrualMonth: 1, accrualDay: 31, workingDays: [1, 2], halfDayRule: "none", evesAreFullDaysOff: true }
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
  const draft = { ...draftFrom(settings, [], [], TODAY), annual: [{ fromYear: 2027, days: 25 }, { fromYear: 2028, days: 30 }] }
  it("the numbers stay with this vacation year and the next", () => {
    expect(changeStart(draft, { month: 4 }, TODAY).annual).toEqual([{ fromYear: 2026, days: 25 }, { fromYear: 2027, days: 30 }])
    expect(changeStart(changeStart(draft, { month: 4 }, TODAY), { month: 1 }, TODAY).annual).toEqual(draft.annual)
    expect(changeStart(draft, { month: 2, day: 1 }, TODAY).annual).toEqual(draft.annual)
  })
  it("moves the day when the new month is shorter", () => {
    expect(changeStart(draft, { month: 4 }, TODAY)).toMatchObject({ accrualMonth: 4, accrualDay: 30 })
    expect(changeStart(draft, { month: 2 }, TODAY)).toMatchObject({ accrualMonth: 2, accrualDay: 29 })
    expect(changeStart(draft, { day: 15 }, TODAY)).toMatchObject({ accrualMonth: 1, accrualDay: 15 })
  })
})
