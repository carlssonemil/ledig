import { describe, expect, it } from "vitest"
import type { PoolInfo } from "./pool-rules"
import { changeStart, draftFrom } from "./settings-draft"
import type { Settings } from "./settings-row"

const settings: Settings = { annualDays: 25, accrualMonth: 1, accrualDay: 31, workingDays: [1, 2], halfDayRule: "none", evesAreFullDaysOff: true }
const pool = (id: string, poolType: PoolInfo["poolType"], total: number): PoolInfo => ({ id, poolType, label: id, total, accrualDate: "2026-01-01", expiryDate: null })

describe("draftFrom", () => {
  it("takes the settings and every batch, but not the yearly days", () => {
    const draft = draftFrom(settings, [pool("n", "normal", 25), pool("s", "stored", 4.5), pool("e", "extra", 2)])
    expect(draft).toMatchObject(settings)
    expect(draft.batches.map((b) => [b.id, b.dayCount])).toEqual([["s", 4.5], ["e", 2]])
  })
})

describe("changeStart", () => {
  const draft = draftFrom(settings, [])
  it("moves the day when the new month is shorter", () => {
    expect(changeStart(draft, { month: 4 })).toMatchObject({ accrualMonth: 4, accrualDay: 30 })
    expect(changeStart(draft, { month: 2 })).toMatchObject({ accrualMonth: 2, accrualDay: 29 })
    expect(changeStart(draft, { day: 15 })).toMatchObject({ accrualMonth: 1, accrualDay: 15 })
  })
})
