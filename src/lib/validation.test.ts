import { describe, expect, it } from "vitest"
import { blockedPoolsMessage } from "./blocked-pools"
import { parseBatch, parseDate, parseLabel, parseSettingsFields, parseUuid, parseYear } from "./validation"

const valid = {
  annualDays: 25,
  accrualDay: 1,
  accrualMonth: 4,
  workingDays: [1, 2, 3, 4, 5],
  halfDaysEnabled: true,
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
}

describe("parseDate", () => {
  it("accepts real dates in 2000-2100", () => {
    expect(parseDate("2026-02-28")).toEqual({ ok: true, value: "2026-02-28" })
    expect(parseDate("2024-02-29").ok).toBe(true)
  })
  it("rejects impossible, malformed and out-of-range dates", () => {
    for (const v of ["2026-02-30", "2025-02-29", "2026-13-01", "26-01-01", "1999-12-31", "2101-01-01", "2026-1-1", 5, null, "2026-01-01T00:00"]) {
      expect(parseDate(v).ok).toBe(false)
    }
  })
})

describe("simple parsers", () => {
  it("validates uuid, year and label", () => {
    expect(parseUuid("123e4567-e89b-12d3-a456-426614174000").ok).toBe(true)
    expect(parseUuid("nope").ok).toBe(false)
    expect(parseYear(2026).ok).toBe(true)
    expect(parseYear(1999).ok).toBe(false)
    expect(parseYear(2026.5).ok).toBe(false)
    expect(parseLabel("  Sommar  ")).toEqual({ ok: true, value: "Sommar" })
    expect(parseLabel("   ")).toEqual({ ok: true, value: null })
    expect(parseLabel("x".repeat(61)).ok).toBe(false)
  })
})

describe("parseSettingsFields", () => {
  it("accepts valid settings and sorts working days", () => {
    const r = parseSettingsFields({ ...valid, workingDays: [5, 1, 1, 3] })
    expect(r.ok && r.value.workingDays).toEqual([1, 3, 5])
  })
  it("allows Feb 29 but not Feb 30 or Apr 31", () => {
    expect(parseSettingsFields({ ...valid, accrualMonth: 2, accrualDay: 29 }).ok).toBe(true)
    expect(parseSettingsFields({ ...valid, accrualMonth: 2, accrualDay: 30 }).ok).toBe(false)
    expect(parseSettingsFields({ ...valid, accrualMonth: 4, accrualDay: 31 }).ok).toBe(false)
  })
  it("rejects bad numbers and working days", () => {
    expect(parseSettingsFields({ ...valid, annualDays: 367 }).ok).toBe(false)
    expect(parseSettingsFields({ ...valid, annualDays: 24.5 }).ok).toBe(false)
    expect(parseSettingsFields({ ...valid, accrualMonth: 13 }).ok).toBe(false)
    expect(parseSettingsFields({ ...valid, workingDays: [] }).ok).toBe(false)
    expect(parseSettingsFields({ ...valid, workingDays: [7] }).ok).toBe(false)
  })
  it("stores a null rule when half days are disabled and rejects a bad rule when enabled", () => {
    const off = parseSettingsFields({ ...valid, halfDaysEnabled: false, halfDayRule: "garbage" })
    expect(off.ok && off.value.halfDayRule).toBeNull()
    expect(parseSettingsFields({ ...valid, halfDayRule: "garbage" }).ok).toBe(false)
  })
})

describe("parseBatch", () => {
  it("requires a label for extra batches and a positive count", () => {
    expect(parseBatch({ label: "", count: 2 }, "extra").ok).toBe(false)
    expect(parseBatch({ label: "", count: 2 }, "stored").ok).toBe(true)
    expect(parseBatch({ label: "x", count: 0 }, "extra").ok).toBe(false)
    expect(parseBatch({ label: "x", count: 1, expiryDate: "" }, "extra")).toMatchObject({ ok: true, value: { expiryDate: null } })
    expect(parseBatch({ label: "x", count: 1, expiryDate: "2026-02-31" }, "extra").ok).toBe(false)
  })
})

describe("blockedPoolsMessage", () => {
  it("lists at most 10 dates and counts the rest", () => {
    const dates = Array.from({ length: 13 }, (_, i) => `2026-07-${String(i + 1).padStart(2, "0")}`)
    const msg = blockedPoolsMessage([{ poolId: "p", label: "Extra", dates }])
    expect(msg).toContain("1 jul 2026")
    expect(msg).toContain("10 jul 2026")
    expect(msg).not.toContain("11 jul 2026")
    expect(msg).toContain("och 3 till")
  })
})
