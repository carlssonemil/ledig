import { describe, it, expect } from "vitest"
import { calendarViewAnchor, pickPool, summarizeBalance, type PoolRow } from "./pool-balance"

const pool = (o: Partial<PoolRow>): PoolRow => ({
  id: "a", poolType: "stored", total: 5, used: 0, accrualDate: "2026-01-01", expiryDate: null, ...o,
})

describe("pickPool", () => {
  it("earliest expiry first, no expiry last", () => {
    const pools = [
      pool({ id: "none" }),
      pool({ id: "late", expiryDate: "2027-12-31" }),
      pool({ id: "soon", expiryDate: "2027-03-31" }),
    ]
    expect(pickPool(pools, "2027-01-10", 1)?.id).toBe("soon")
  })
  it("skips pools not yet accrued or already expired at the planned date", () => {
    const pools = [
      pool({ id: "future", accrualDate: "2027-06-01", expiryDate: "2027-07-01" }),
      pool({ id: "expired", expiryDate: "2026-12-31" }),
      pool({ id: "ok", expiryDate: "2030-01-01" }),
    ]
    expect(pickPool(pools, "2027-02-01", 1)?.id).toBe("ok")
    expect(pickPool(pools, "2027-06-15", 1)?.id).toBe("future")
  })
  it("expiry date itself is still valid", () => {
    expect(pickPool([pool({ expiryDate: "2027-01-10" })], "2027-01-10", 1)).not.toBeNull()
  })
  it("requires enough remaining; falls through to the next pool", () => {
    const pools = [
      pool({ id: "almost", expiryDate: "2027-01-31", total: 2, used: 1.5 }),
      pool({ id: "plenty", expiryDate: "2027-06-30" }),
    ]
    expect(pickPool(pools, "2027-01-05", 1)?.id).toBe("plenty")
    expect(pickPool(pools, "2027-01-05", 0.5)?.id).toBe("almost")
  })
  it("returns null when nothing fits", () => {
    expect(pickPool([pool({ total: 1, used: 1 })], "2026-05-05", 0.5)).toBeNull()
    expect(pickPool([], "2026-05-05", 1)).toBeNull()
  })
  it("filters by type and ignores dates for the normal pool", () => {
    const pools = [pool({ id: "n", poolType: "normal", accrualDate: "2020-01-01", total: 25 }), pool({ id: "s" })]
    expect(pickPool(pools, "2027-01-01", 1, "normal")?.id).toBe("n")
    expect(pickPool(pools, "2027-01-01", 1, "extra")).toBeNull()
  })
  it("handles float noise in remaining", () => {
    expect(pickPool([pool({ total: 1, used: 0.5 + 0.1 + 0.1 + 0.1 + 0.1 })], "2026-05-05", 0.5 - 0.4 + 0.4 - 0.4 + 0.4)).toBeNull()
    expect(pickPool([pool({ total: 1, used: 0.5 })], "2026-05-05", 0.5)).not.toBeNull()
  })
})

describe("summarizeBalance", () => {
  const window = { start: "2026-04-01", end: "2027-03-31" }
  it("sums normal, stored, extra and rounds to one decimal", () => {
    const rows = [
      pool({ id: "n", poolType: "normal", total: 25, used: 3.5, accrualDate: "2020-01-01" }),
      pool({ id: "s", poolType: "stored", total: 5, used: 1 }),
      pool({ id: "e", poolType: "extra", total: 2, used: 0.5 }),
    ]
    expect(summarizeBalance(rows, window, "2026-11-16")).toMatchObject({
      available: 27,
      poolBreakdown: { normal: 21.5, stored: 4, extra: 1.5 },
    })
  })
  it("ignores stored/extra accrued after the window or expired before max(start, today)", () => {
    const rows = [
      pool({ id: "later", accrualDate: "2027-04-01" }),
      pool({ id: "expired", expiryDate: "2026-11-15" }),
      pool({ id: "live", expiryDate: "2026-11-16", total: 3 }),
    ]
    expect(summarizeBalance(rows, window, "2026-11-16").poolBreakdown.stored).toBe(3)
  })
  it("reports expiries per pool, so a used-up pool hands the flag to the next one of the same type", () => {
    const rows = [
      pool({ id: "a", total: 2, used: 2, expiryDate: "2026-12-12" }),
      pool({ id: "b", total: 3, used: 0, expiryDate: "2027-03-31" }),
    ]
    expect(summarizeBalance(rows, window, "2026-11-16").expiries).toEqual([{ pool: "stored", date: "2027-03-31" }])
  })
  it("a future window is not cut off by today's date", () => {
    const rows = [pool({ expiryDate: "2027-05-01", total: 4 })]
    expect(summarizeBalance(rows, { start: "2027-04-01", end: "2028-03-31" }, "2026-11-16").poolBreakdown.stored).toBe(4)
    expect(summarizeBalance(rows, { start: "2027-06-01", end: "2028-05-31" }, "2026-11-16").poolBreakdown.stored).toBe(0)
  })
})

describe("calendarViewAnchor", () => {
  it("today when inside the viewed year, else Jan 1 of it", () => {
    expect(calendarViewAnchor(2026, "2026-11-16")).toBe("2026-11-16")
    expect(calendarViewAnchor(2027, "2026-11-16")).toBe("2027-01-01")
    expect(calendarViewAnchor(2025, "2026-11-16")).toBe("2025-01-01")
  })
})
