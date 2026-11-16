import { describe, it, expect } from "vitest"
import { todayStockholm, currentYearStockholm } from "./stockholm"

describe("todayStockholm", () => {
  it("formats as YYYY-MM-DD", () => {
    expect(todayStockholm(new Date("2026-11-16T12:00:00Z"))).toBe("2026-11-16")
  })
  it("rolls over at Stockholm midnight, not UTC (winter, UTC+1)", () => {
    expect(todayStockholm(new Date("2026-11-16T22:59:59Z"))).toBe("2026-11-16")
    expect(todayStockholm(new Date("2026-11-16T23:00:00Z"))).toBe("2026-11-17")
  })
  it("rolls over at Stockholm midnight in summer (UTC+2)", () => {
    expect(todayStockholm(new Date("2026-07-01T21:59:59Z"))).toBe("2026-07-01")
    expect(todayStockholm(new Date("2026-07-01T22:00:00Z"))).toBe("2026-07-02")
  })
  it("gives the new year in Stockholm before UTC does", () => {
    expect(currentYearStockholm(new Date("2026-12-31T23:30:00Z"))).toBe(2027)
    expect(currentYearStockholm(new Date("2026-12-31T22:30:00Z"))).toBe(2026)
  })
})
