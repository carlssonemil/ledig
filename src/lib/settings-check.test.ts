import { describe, expect, it } from "vitest"
import type { PlannedEntry } from "./day-calendar"
import type { PoolType } from "./day-map"
import type { PoolInfo } from "./pool-rules"
import { checkSettings, MAX_BATCHES, lowestAllowedAnnualDays, type BatchDraft, type SettingsInput } from "./settings-check"

const TODAY = "2027-04-08"
const pool = (id: string, poolType: PoolType, total: number, label: string | null = null): PoolInfo => ({ id, poolType, label, total, accrualDate: "2026-01-01", expiryDate: null })
const batch = (o: Partial<BatchDraft> = {}): BatchDraft => ({ id: "s", poolType: "stored", label: "Från 2025", dayCount: 5, expiryDate: null, ...o })
const planned = (n: number, poolId: string, label: string | null, month = "05"): PlannedEntry[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${month}${i}${poolId}`, date: `2027-${month}-${String(i + 1).padStart(2, "0")}`, label, poolId, poolType: poolId === "n" ? "normal" : "stored" }))
const input = (o: Partial<SettingsInput> = {}): SettingsInput => ({
  annualDays: 25, accrualDay: 1, accrualMonth: 1, workingDays: [1, 2, 3, 4, 5], halfDayRule: "none", evesAreFullDaysOff: true, batches: [batch()], removed: [], ...o,
})
const current = (p: PlannedEntry[] = [], total = 5) => ({ annualDays: 25, pools: [pool("n", "normal", 25), pool("s", "stored", total, "Från 2025")], planned: p })

describe("checkSettings", () => {
  it("passes when nothing is in the way", () => {
    expect(checkSettings(input(), current(), TODAY)).toBeNull()
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current(), TODAY)).toBeNull()
  })
  it("a batch added somewhere else since the dialog opened is left alone, planned days or not", () => {
    expect(checkSettings(input({ batches: [] }), current(planned(3, "s", "Sommar")), TODAY)).toBeNull()
  })
  it("an account can't collect more than the maximum of batches", () => {
    const added = (n: number) => Array.from({ length: n }, () => batch({ id: null }))
    expect(checkSettings(input({ batches: added(MAX_BATCHES - 1) }), current(), TODAY)).toBeNull()
    expect(checkSettings(input({ batches: added(MAX_BATCHES) }), current(), TODAY)?.error).toContain("högst 50")
    expect(checkSettings(input({ batches: added(MAX_BATCHES), removed: ["s"] }), current(), TODAY)).toBeNull()
  })
  it("a batch with planned days can't be removed; the message names the vacations once each", () => {
    const p = [...planned(3, "s", "Sommar"), ...planned(1, "s", "Höstlov", "10"), ...planned(1, "s", null, "11")]
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current(p), TODAY)).toEqual({
      batchId: "s", error: "Från 2025 kan inte tas bort. 5 dagar är planerade i Sommar, Höstlov och Ledigt.",
    })
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current(p.slice(0, 1)), TODAY)?.error).toBe("Från 2025 kan inte tas bort. 1 dag är planerad i Sommar.")
  })
  it("a batch can't be lowered below its planned days", () => {
    expect(checkSettings(input({ batches: [batch({ dayCount: 2 })] }), current(planned(3, "s", "Sommar")), TODAY)).toEqual({
      batchId: "s", error: "Du har redan planerat 3 dagar från den här.",
    })
  })
  it("an already overdrawn batch can be kept or raised, not lowered further", () => {
    const over = current(planned(5, "s", "Sommar"), 4.5)
    expect(checkSettings(input({ batches: [batch({ dayCount: 4.5 })] }), over, TODAY)).toBeNull()
    expect(checkSettings(input({ batches: [batch({ dayCount: 5 })] }), over, TODAY)).toBeNull()
    expect(checkSettings(input({ batches: [batch({ dayCount: 4 })] }), over, TODAY)).not.toBeNull()
  })
  it("yearly days can't go below what is planned, but an unchanged number always passes", () => {
    const p = planned(12, "n", "Sommar")
    expect(checkSettings(input({ annualDays: 11 }), current(p), TODAY)?.error).toBe("Du har redan planerat 12 av dem.")
    expect(checkSettings(input({ annualDays: 12 }), current(p), TODAY)).toBeNull()
    expect(checkSettings(input({ annualDays: 10, accrualMonth: 4 }), { ...current(p), annualDays: 10 }, TODAY)).toBeNull()
    expect(lowestAllowedAnnualDays(input(), current(p), TODAY)).toBe(12)
    expect(lowestAllowedAnnualDays(input(), { ...current(p), annualDays: 10 }, TODAY)).toBe(10)
  })
  it("refuses unknown batches, a changed kind and new half days", () => {
    expect(checkSettings(input({ batches: [batch(), batch({ id: "x" })] }), current(), TODAY)?.error).toBe("Dagarna hittades inte. Ladda om sidan.")
    expect(checkSettings(input({ batches: [batch({ poolType: "extra" })] }), current(), TODAY)).not.toBeNull()
    expect(checkSettings(input({ batches: [batch(), batch({ id: null, dayCount: 1.5 })] }), current(), TODAY)?.error).toBe("Ange hela dagar.")
    expect(checkSettings(input({ batches: [batch({ dayCount: 2.5 })] }), current(), TODAY)?.error).toBe("Ange hela dagar.")
  })
})
