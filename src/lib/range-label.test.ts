import { describe, expect, it } from "vitest"
import { formatRangeLabel } from "./range-label"

describe("formatRangeLabel", () => {
  it("writes a range inside one year with the year once", () => {
    expect(formatRangeLabel("2026-07-06", "2026-07-24")).toBe("6 juli – 24 juli 2026")
  })
  it("writes both years when the range crosses a year boundary", () => {
    expect(formatRangeLabel("2026-12-28", "2027-01-04")).toBe("28 december 2026 – 4 januari 2027")
  })
  it("shows an open end while only the start is picked", () => {
    expect(formatRangeLabel("2026-07-06", null)).toBe("6 juli – …")
  })
})
