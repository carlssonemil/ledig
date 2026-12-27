import { describe, expect, it } from "vitest"
import type { PlannedEntry } from "./day-calendar"
import type { PoolType } from "./day-map"
import type { PoolInfo } from "./pool-rules"
import { en } from "./copy/en"
import { sv } from "./copy/sv"
import { batchName, checkSettings as checkIn, lowestDays, MAX_BATCHES, resolveYearIds, settledYears, type BatchDraft, type CurrentSettings, type SettingsInput } from "./settings-check"

const checkSettings = (input: SettingsInput, current: CurrentSettings) => checkIn(sv, input, current)

const pool = (id: string, poolType: PoolType, total: number, label: string | null = null): PoolInfo => ({ id, poolType, label, total, accrualDate: "2026-01-01", expiryDate: null })
const batch = (o: Partial<BatchDraft> = {}): BatchDraft => ({ id: "s", poolType: "stored", label: "Från 2025", dayCount: 5, expiryDate: null, follows: false, ...o })
const planned = (n: number, poolId: string, label: string | null, month = "05"): PlannedEntry[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${month}${i}${poolId}`, date: `2027-${month}-${String(i + 1).padStart(2, "0")}`, label, poolId, poolType: poolId === "n" ? "normal" : "stored" }))
const input = (o: Partial<SettingsInput> = {}): SettingsInput => ({
  annual: [{ fromYear: 2027, days: 25 }, { fromYear: 2028, days: 25 }], accrualDay: 1, accrualMonth: 1, workingDays: [1, 2, 3, 4, 5], halfDayRule: "none", evesAreFullDaysOff: true, autoSave: true, autoSaveLimit: null, batches: [batch()], removed: [], ...o,
})
const current = (p: PlannedEntry[] = [], total = 5) => ({ pools: [pool("n", "normal", 25), pool("s", "stored", total, "Från 2025")], planned: p })

describe("checkSettings", () => {
  it("passes when nothing is in the way", () => {
    expect(checkSettings(input(), current())).toBeNull()
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current())).toBeNull()
  })
  it("a batch added somewhere else since the dialog opened is left alone, planned days or not", () => {
    expect(checkSettings(input({ batches: [] }), current(planned(3, "s", "Sommar")))).toBeNull()
  })
  it("an account can't collect more than the maximum of batches", () => {
    const added = (n: number) => Array.from({ length: n }, () => batch({ id: null }))
    expect(checkSettings(input({ batches: added(MAX_BATCHES - 1) }), current())).toBeNull()
    expect(checkSettings(input({ batches: added(MAX_BATCHES) }), current())?.error).toContain("högst 50")
    expect(checkSettings(input({ batches: added(MAX_BATCHES), removed: ["s"] }), current())).toBeNull()
  })
  it("a batch with planned days can't be removed; the message names the vacations once each", () => {
    const p = [...planned(3, "s", "Sommar"), ...planned(1, "s", "Höstlov", "10"), ...planned(1, "s", null, "11")]
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current(p))).toEqual({
      batchId: "s", error: "Från 2025 kan inte tas bort. 5 dagar är planerade i Sommar, Höstlov och Ledigt.",
    })
    expect(checkSettings(input({ batches: [], removed: ["s"] }), current(p.slice(0, 1)))?.error).toBe("Från 2025 kan inte tas bort. 1 dag är planerad i Sommar.")
  })
  it("a batch can't be lowered below its planned days", () => {
    expect(checkSettings(input({ batches: [batch({ dayCount: 2 })] }), current(planned(3, "s", "Sommar")))).toEqual({
      batchId: "s", error: "Du har redan planerat 3 dagar från den här.",
    })
  })
  it("an already overdrawn batch can be kept or raised, not lowered further", () => {
    const over = current(planned(5, "s", "Sommar"), 4.5)
    expect(checkSettings(input({ batches: [batch({ dayCount: 4.5 })] }), over)).toBeNull()
    expect(checkSettings(input({ batches: [batch({ dayCount: 5 })] }), over)).toBeNull()
    expect(checkSettings(input({ batches: [batch({ dayCount: 4 })] }), over)).not.toBeNull()
  })
  it("yearly days can't go below what is planned, but an unchanged number always passes", () => {
    const p = planned(12, "n", "Sommar")
    const annual = (now: number, later: number) => [{ fromYear: 2027, days: now }, { fromYear: 2028, days: later }]
    expect(checkSettings(input({ annual: annual(11, 25) }), current(p))?.error).toBe("Du har redan planerat 12 av dem.")
    expect(checkSettings(input({ annual: annual(12, 11) }), current(p))).toBeNull()
    const low = { ...current(p), pools: [pool("n", "normal", 10)] }
    expect(checkSettings(input({ annual: annual(10, 10), batches: [] }), low)).toBeNull()
    expect(checkSettings(input({ annual: annual(9, 10), batches: [] }), low)).not.toBeNull()
  })
  it("a number that is already too low may stay, for the year it belongs to", () => {
    const normal = { ...pool("n", "normal", 25), annual: [{ fromYear: 2028, days: 10 }] }
    const later = planned(12, "n", "Sommar").map((d) => ({ ...d, date: d.date.replace("2027", "2028") }))
    expect(lowestDays(input(), 1, { pools: [normal], planned: later })).toBe(10)
    expect(lowestDays(input(), 0, { pools: [normal], planned: planned(12, "n", "Sommar") })).toBe(12)
  })
  it("the last row covers every later year", () => {
    const later = planned(12, "n", "Sommar").map((d) => ({ ...d, date: d.date.replace("2027", "2030") }))
    expect(lowestDays(input(), 0, current(later))).toBe(0)
    expect(lowestDays(input(), 1, current(later))).toBe(12)
  })
  it("refuses unknown batches, a changed kind and new half days", () => {
    expect(checkSettings(input({ batches: [batch(), batch({ id: "x" })] }), current())?.error).toBe("Dagarna hittades inte. Ladda om sidan.")
    expect(checkSettings(input({ batches: [batch({ poolType: "extra" })] }), current())).not.toBeNull()
    expect(checkSettings(input({ batches: [batch(), batch({ id: null, dayCount: 1.5 })] }), current())?.error).toBe("Ange hela dagar.")
    expect(checkSettings(input({ batches: [batch({ dayCount: 2.5 })] }), current())?.error).toBe("Ange hela dagar.")
  })
})

describe("batches saved from a year", () => {
  const from2027 = (o: Partial<PoolInfo> = {}): PoolInfo => ({ ...pool("y", "stored", 5, "Från 2027"), accrualDate: "2028-01-01", savedFrom: 2027, followsYear: true, ...o })
  const now = (p: PoolInfo, days: PlannedEntry[] = []) => ({ pools: [pool("n", "normal", 25), p], planned: [...planned(18, "n", "Sommar"), ...days] })
  const draft = (o: Partial<BatchDraft> = {}) => input({ batches: [batch({ id: "y", follows: false, ...o })] })
  const later = planned(3, "y", "Vår").map((d) => ({ ...d, date: d.date.replace("2027", "2028") }))

  it("one that still follows only counts what is planned from it", () => {
    expect(lowestDays(draft({ follows: true }), 0, now(from2027(), later))).toBe(21)
    expect(checkSettings(draft({ follows: true, dayCount: 1 }), now(from2027(), later))).toBeNull()
    expect(checkSettings(input({ batches: [batch({ id: "year:2027", follows: true })] }), { pools: [pool("n", "normal", 25)], planned: [] })).toBeNull()
  })
  it("a fixed one counts in full, and says so", () => {
    expect(lowestDays(draft(), 0, now(from2027()))).toBe(23)
    const low = { ...draft(), annual: [{ fromYear: 2027, days: 22 }, { fromYear: 2028, days: 25 }] }
    expect(checkSettings(low, now(from2027()))?.error).toBe("Du har redan planerat eller sparat 23 av dem.")
    expect(lowestDays(input({ batches: [], removed: ["y"] }), 0, now(from2027({ followsYear: false })))).toBe(18)
    expect(lowestDays(input({ batches: [] }), 0, now(from2027({ followsYear: false })))).toBe(23)
  })
  it("can't take more than is left in its year", () => {
    expect(checkSettings(draft({ dayCount: 7 }), now(from2027()))).toBeNull()
    expect(checkSettings(draft({ dayCount: 8 }), now(from2027()))).toEqual({ batchId: "y", error: "Du har bara 7 dagar kvar 2027." })
    const raised = { ...draft({ dayCount: 8 }), annual: [{ fromYear: 2027, days: 26 }, { fromYear: 2028, days: 26 }] }
    expect(checkSettings(raised, now(from2027()))).toBeNull()
  })
  it("has its automatic name in the user's language, but a name they've typed is left as it is", () => {
    expect([sv, en].map((copy) => batchName(copy, from2027()))).toEqual(["Från 2027", "From 2027"])
    expect(batchName(en, from2027({ label: "Från 2027/28" }))).toBe("From 2027/28")
    expect(batchName(en, from2027({ label: "Från Volvo" }))).toBe("Från Volvo")
    expect(batchName(en, from2027({ savedFrom: undefined }))).toBe("Från 2027")
  })
  it("is found by its year when it has got a row since the dialog opened", () => {
    const pools = [pool("n", "normal", 25), from2027()]
    const resolved = resolveYearIds(input({ batches: [batch({ id: "year:2027" }), batch({ id: "s" }), batch({ id: null })], removed: ["year:2027", "year:2020"] }), pools)
    expect(resolved.batches.map((b) => b.id)).toEqual(["y", "s", null])
    expect(resolved.removed).toEqual(["y", "year:2020"])
  })
})

describe("settledYears", () => {
  const JAN = "2027-01-10"
  const days = planned(18, "n", null).map((p) => ({ ...p, date: p.date.replace("2027", "2026") }))
  const settings = { accrualMonth: 1, accrualDay: 1, autoSave: true, autoSaveLimit: null }
  const settled = (o: Partial<SettingsInput>, old = {}) =>
    settledYears(input({ batches: [], ...o }), { pools: [pool("n", "normal", 25)], planned: days, settings: { ...settings, ...old } }, JAN).map((y) => [y.year, y.days])
  it("fixes the year that ended with the old settings and its own corrected number", () => {
    expect(settled({ autoSaveLimit: 1 })).toEqual([[2026, 5]])
    expect(settled({ annual: [{ fromYear: 2026, days: 23 }, { fromYear: 2027, days: 25 }] })).toEqual([[2026, 3]])
    expect(settled({}, { autoSave: false })).toEqual([[2026, 0]])
  })
  it("leaves the year open when saved days are added at the same time: they may be the same days", () => {
    expect(settled({ batches: [batch({ id: null })] })).toEqual([])
    expect(settled({ batches: [batch({ id: null, poolType: "extra" })] })).toEqual([[2026, 5]])
  })
})
