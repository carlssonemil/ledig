import { describe, expect, it } from "vitest"
import { msUntilStockholmMidnight } from "@/lib/use-today-key"

describe("msUntilStockholmMidnight", () => {
  it("counts to Stockholm midnight (UTC+1 in winter)", () => {
    // 22:30 UTC = 23:30 in Stockholm in November
    expect(msUntilStockholmMidnight(new Date("2026-11-16T22:30:00Z"))).toBe(30 * 60_000)
  })
  it("uses summer time too (UTC+2)", () => {
    expect(msUntilStockholmMidnight(new Date("2026-07-01T21:59:30.500Z"))).toBe(29_500)
  })
  it("is a full day just after midnight", () => {
    expect(msUntilStockholmMidnight(new Date("2026-11-16T23:00:00Z"))).toBe(86_400_000)
  })
})
