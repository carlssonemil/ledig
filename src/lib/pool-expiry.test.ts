import { describe, expect, it } from "vitest"
import type { PoolRow } from "./pool-balance"
import { upcomingExpiries } from "./pool-expiry"

const row = (over: Partial<PoolRow>): PoolRow => ({
  id: "p", poolType: "stored", total: 3, used: 0, accrualDate: "2026-01-01", expiryDate: "2027-03-31", ...over,
})
const TODAY = "2026-11-18"

describe("upcomingExpiries", () => {
  it("leaves out pools with nothing left", () => {
    expect(upcomingExpiries([row({ total: 2, used: 2 })], TODAY)).toEqual([])
  })
  it("leaves out normal pools and pools that never expire", () => {
    expect(upcomingExpiries([row({ poolType: "normal" }), row({ id: "q", expiryDate: null })], TODAY)).toEqual([])
  })
  it("keeps an expiry today and drops one yesterday", () => {
    const rows = [row({ id: "a", expiryDate: TODAY }), row({ id: "b", expiryDate: "2026-11-17" })]
    expect(upcomingExpiries(rows, TODAY)).toEqual([{ pool: "stored", date: TODAY }])
  })
  it("merges the same pool type and date", () => {
    expect(upcomingExpiries([row({ id: "a" }), row({ id: "b" })], TODAY)).toEqual([{ pool: "stored", date: "2027-03-31" }])
  })
  it("sorts by date, then pool", () => {
    const rows = [
      row({ id: "a", expiryDate: "2027-03-31" }),
      row({ id: "b", poolType: "extra", expiryDate: "2026-12-01" }),
      row({ id: "c", expiryDate: "2026-12-01" }),
    ]
    expect(upcomingExpiries(rows, TODAY)).toEqual([
      { pool: "stored", date: "2026-12-01" },
      { pool: "extra", date: "2026-12-01" },
      { pool: "stored", date: "2027-03-31" },
    ])
  })
})
