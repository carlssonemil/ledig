import { describe, expect, it } from "vitest"
import { parseDate, parseLabel, parseLeftover, parseRestore, parseSettingsInput, parseUuid, parseVacationDays, parseYear } from "./validation"

const settings = (input: unknown) => parseSettingsInput(input as Parameters<typeof parseSettingsInput>[0], "2026-12-26")
const valid = {
  annual: [{ fromYear: 2026, days: 25 }, { fromYear: 2027, days: 30 }],
  accrualDay: 1,
  accrualMonth: 4,
  workingDays: [1, 2, 3, 4, 5],
  halfDayRule: "before_all",
  evesAreFullDaysOff: false,
  autoSave: true,
  autoSaveLimit: null,
  batches: [],
  removed: [],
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

describe("parseSettingsInput", () => {
  it("accepts valid settings and sorts working days", () => {
    const r = settings({ ...valid, workingDays: [5, 1, 1, 3] })
    expect(r.ok && r.value.workingDays).toEqual([1, 3, 5])
  })
  it("allows Feb 29 but not Feb 30 or Apr 31", () => {
    expect(settings({ ...valid, accrualMonth: 2, accrualDay: 29 }).ok).toBe(true)
    expect(settings({ ...valid, accrualMonth: 2, accrualDay: 30 }).ok).toBe(false)
    expect(settings({ ...valid, accrualMonth: 4, accrualDay: 31 }).ok).toBe(false)
  })
  it("rejects bad numbers and working days", () => {
    expect(settings({ ...valid, accrualMonth: 13 }).ok).toBe(false)
    expect(settings({ ...valid, workingDays: [] }).ok).toBe(false)
    expect(settings({ ...valid, workingDays: [7] }).ok).toBe(false)
  })
  it("days per year: this year and the next, also when the dialog was open over New Year", () => {
    const run = (...rows: Array<[number, unknown]>) => settings({ ...valid, annual: rows.map(([fromYear, days]) => ({ fromYear, days })) }).ok
    expect(run([2025, 25], [2026, 25], [2027, 30])).toBe(true)
    expect(run([2024, 25], [2025, 25])).toBe(true)
    expect(run([2027, 25], [2028, 25])).toBe(true)
    expect(run([2023, 25], [2024, 25])).toBe(false)
    expect(run([2028, 25], [2029, 25])).toBe(false)
    expect(run([2026, 25])).toBe(false)
    expect(run([2026, 25], [2028, 25])).toBe(false)
    expect(run([2025, 25], [2026, 25], [2027, 30], [2028, 30])).toBe(false)
    expect(run([2026, 367], [2027, 25])).toBe(false)
    expect(run([2026, 24.5], [2027, 25])).toBe(false)
    expect(settings({ ...valid, annual: "x" }).ok).toBe(false)
  })
  it("knows three half-day rules", () => {
    expect(settings({ ...valid, halfDayRule: "none" }).ok).toBe(true)
    expect(settings({ ...valid, halfDayRule: "manual" }).ok).toBe(false)
  })
  it("rejects anything that isn't settings", () => {
    for (const v of [null, undefined, {}, { ...valid, batches: "x" }]) expect(settings(v as never).ok).toBe(false)
  })

  const id = "123e4567-e89b-12d3-a456-426614174000"
  const batch = { id: null, poolType: "extra", label: " ", dayCount: 2, expiryDate: "" }
  const run = (...batches: unknown[]) => settings({ ...valid, batches })
  it("reads batches; the name and date are optional", () => {
    const r = run(batch, { ...batch, id, poolType: "stored", label: "Från 2025", dayCount: 4.5, expiryDate: "2030-12-31" })
    expect(r.ok && r.value.batches).toEqual([
      { id: null, poolType: "extra", label: null, dayCount: 2, expiryDate: null, follows: false },
      { id, poolType: "stored", label: "Från 2025", dayCount: 4.5, expiryDate: "2030-12-31", follows: false },
    ])
  })
  it("rejects bad batches", () => {
    expect(run({ ...batch, dayCount: 0 }).ok).toBe(false)
    expect(run({ ...batch, poolType: "normal" }).ok).toBe(false)
    expect(run({ ...batch, expiryDate: "2026-02-31" }).ok).toBe(false)
    expect(run({ ...batch, id: "x" }).ok).toBe(false)
    expect(run({ ...batch, id }, { ...batch, id }).ok).toBe(false)
    expect(run(null).ok).toBe(false)
  })
})

describe("parseVacationDays", () => {
  const day = { date: "2027-07-05", poolType: "normal", label: " Sommar " }
  it("sorts and trims", () => {
    const r = parseVacationDays([{ ...day, date: "2027-07-06" }, day])
    expect(r.ok && r.value.map((d) => [d.date, d.label])).toEqual([["2027-07-05", "Sommar"], ["2027-07-06", "Sommar"]])
    expect(parseVacationDays([])).toEqual({ ok: true, value: [] })
  })
  it("rejects bad days, unknown kinds and the same date twice", () => {
    for (const v of [null, [null], [{ ...day, date: "x" }], [{ ...day, poolType: "x" }], [day, day], Array(367).fill(day)]) {
      expect(parseVacationDays(v).ok).toBe(false)
    }
  })
})

describe("parseSettingsInput, removed batches", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000"
  it("must be ids, and not also be kept", () => {
    expect(settings({ ...valid, removed: [id] })).toMatchObject({ ok: true, value: { removed: [id] } })
    expect(settings({ ...valid, removed: ["x"] }).ok).toBe(false)
    expect(settings({ ...valid, removed: undefined }).ok).toBe(false)
    expect(settings({ ...valid, removed: [id], batches: [{ id, poolType: "stored", label: null, dayCount: 1, expiryDate: null }] }).ok).toBe(false)
  })
})

describe("parseRestore", () => {
  const poolId = "123e4567-e89b-12d3-a456-426614174000"
  it("is optional and checked", () => {
    expect(parseRestore(undefined)).toEqual({ ok: true, value: [] })
    expect(parseRestore([{ date: "2027-07-12", poolId, level: 26 }])).toEqual({ ok: true, value: [{ date: "2027-07-12", poolId, level: 26 }] })
    for (const bad of ["x", [null], [{ date: "2027-02-30", poolId, level: 1 }], [{ date: "2027-07-12", poolId: "n", level: 1 }], [{ date: "2027-07-12", poolId, level: 1.5 }]]) {
      expect(parseRestore(bad).ok).toBe(false)
    }
  })
})

describe("saving leftover days", () => {
  const batch = { id: "year:2026", poolType: "stored", label: "Från 2026", dayCount: 5, expiryDate: "2031-12-31", follows: true }
  it("a batch without a row is known by its year", () => {
    expect(settings({ ...valid, batches: [batch] })).toMatchObject({ ok: true, value: { batches: [batch] } })
    expect(settings({ ...valid, removed: ["year:2026"] })).toMatchObject({ ok: true, value: { removed: ["year:2026"] } })
    expect(settings({ ...valid, batches: [{ ...batch, id: "year:26" }] }).ok).toBe(false)
  })
  it("the switch and the limit", () => {
    expect(settings({ ...valid, autoSave: false, autoSaveLimit: 7 })).toMatchObject({ ok: true, value: { autoSave: false, autoSaveLimit: 7 } })
    for (const bad of [{ autoSave: "yes" }, { autoSaveLimit: -1 }, { autoSaveLimit: 2.5 }, { autoSaveLimit: undefined }]) expect(settings({ ...valid, ...bad }).ok).toBe(false)
  })
  it("a decision by hand, or none", () => {
    const run = (to: unknown, year: unknown = 2026) => parseLeftover({ year, to } as never)
    const to = { days: 5, expiryDate: null, follows: false }
    expect(run(to)).toEqual({ ok: true, value: { year: 2026, to } })
    expect(run(null)).toEqual({ ok: true, value: { year: 2026, to: null } })
    for (const bad of [undefined, { ...to, days: 1.5 }, { ...to, days: -1 }, { ...to, expiryDate: "x" }, { ...to, follows: 1 }]) expect(run(bad).ok).toBe(false)
    expect(run(to, "2026").ok).toBe(false)
  })
})
