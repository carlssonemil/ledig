import { describe, expect, it } from "vitest"
import type { PoolEntry } from "@/actions/settings"
import { initialPoolsDraft } from "./pool-draft"
import { isDirty, nextTab, validateSettingsDraft, type SettingsValues } from "./settings-state"
import type { SettingsSnapshot } from "./settings-types"

const stored: PoolEntry = { id: "s1", poolType: "stored", label: null, dayCount: 5, accrualDate: "2025-04-01", expiryDate: null }
const extra: PoolEntry = { id: "e1", poolType: "extra", label: "Övertid", dayCount: 2, accrualDate: "2026-01-01", expiryDate: "2026-12-01" }
const pools = [stored, extra]

const snapshot: SettingsSnapshot = {
  annualDays: 25,
  accrualDay: 1,
  accrualMonth: 1,
  workingDays: [1, 2, 3, 4, 5],
  halfDaysEnabled: true,
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
}
const values = (over: Partial<SettingsValues> = {}): SettingsValues => ({
  annualDays: 25,
  accrualDate: "2000-01-01",
  workingDays: [1, 2, 3, 4, 5],
  halfDaysEnabled: true,
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
  draft: initialPoolsDraft(pools),
  ...over,
})

describe("validateSettingsDraft", () => {
  it("reports the first problem in tab order, with the tab that owns it", () => {
    const draft = initialPoolsDraft(pools)
    expect(validateSettingsDraft({ accrualDate: null, workingDays: [], draft })).toEqual({
      tab: "year",
      message: "Välj ett startdatum för semesteråret.",
    })
    expect(validateSettingsDraft({ accrualDate: "2000-01-01", workingDays: [], draft })).toEqual({
      tab: "rules",
      message: "Välj minst en arbetsdag.",
    })
  })
  it("maps pool problems to the pools tab and names the pool", () => {
    const draft = initialPoolsDraft([stored, { ...extra, label: " " }])
    const problem = validateSettingsDraft({ accrualDate: "2000-01-01", workingDays: [1], draft })
    expect(problem?.tab).toBe("pools")
    expect(problem?.message.startsWith("Extra dagar:")).toBe(true)
  })
  it("is null when everything is valid", () => {
    expect(validateSettingsDraft({ accrualDate: "2000-01-01", workingDays: [1], draft: initialPoolsDraft(pools) })).toBeNull()
  })
})

describe("isDirty", () => {
  it("is false for untouched values", () => {
    expect(isDirty(values(), snapshot, pools)).toBe(false)
  })
  it("is true when a simple setting changes", () => {
    expect(isDirty(values({ annualDays: 26 }), snapshot, pools)).toBe(true)
    expect(isDirty(values({ halfDayRule: "manual" }), snapshot, pools)).toBe(true)
    expect(isDirty(values({ accrualDate: "2000-04-01" }), snapshot, pools)).toBe(true)
  })
  it("compares only day and month of the start date (the picker returns the current year)", () => {
    expect(isDirty(values({ accrualDate: "2026-01-01" }), snapshot, pools)).toBe(false)
    expect(isDirty(values({ accrualDate: "2026-04-01" }), snapshot, pools)).toBe(true)
  })
  it("treats the same working days in another order as unchanged", () => {
    expect(isDirty(values({ workingDays: [5, 4, 3, 2, 1] }), snapshot, pools)).toBe(false)
    expect(isDirty(values({ workingDays: [1, 2, 3, 4] }), snapshot, pools)).toBe(true)
  })
  it("treats a pool edit that was set back by hand as clean", () => {
    const draft = initialPoolsDraft(pools)
    draft.pools = draft.pools.map((p) => (p.id === "s1" ? { ...p, dayCount: 6 } : p))
    expect(isDirty(values({ draft }), snapshot, pools)).toBe(true)
    draft.pools = draft.pools.map((p) => (p.id === "s1" ? { ...p, dayCount: 5 } : p))
    expect(isDirty(values({ draft }), snapshot, pools)).toBe(false)
  })
  it("treats a blank label like no label", () => {
    const draft = initialPoolsDraft(pools)
    draft.pools = draft.pools.map((p) => (p.id === "s1" ? { ...p, label: "  " } : p))
    expect(isDirty(values({ draft }), snapshot, pools)).toBe(false)
  })
  it("is true when a pool is deleted or a batch is added", () => {
    expect(isDirty(values({ draft: { ...initialPoolsDraft(pools), deletedIds: ["e1"] } }), snapshot, pools)).toBe(true)
    expect(
      isDirty(values({ draft: { ...initialPoolsDraft(pools), newBatches: [{ label: "Bonus", dayCount: 1, expiryDate: null }] } }), snapshot, pools),
    ).toBe(true)
  })
})

describe("nextTab", () => {
  it("moves with arrows and wraps", () => {
    expect(nextTab("pools", "ArrowDown")).toBe("year")
    expect(nextTab("year", "ArrowUp")).toBe("pools")
    expect(nextTab("year", "ArrowRight")).toBe("rules")
    expect(nextTab("rules", "ArrowLeft")).toBe("year")
  })
  it("jumps with Home and End and ignores other keys", () => {
    expect(nextTab("rules", "Home")).toBe("year")
    expect(nextTab("rules", "End")).toBe("pools")
    expect(nextTab("rules", "x")).toBe("rules")
  })
})
