import { describe, expect, it } from "vitest"
import { staggered } from "./stagger"

describe("staggered", () => {
  it("lets the days come in date order, 45 ms apart", () => {
    expect([...staggered(["2027-06-22", "2027-06-21", "2027-06-23"], { start: 100 })]).toEqual([
      ["2027-06-21", 100], ["2027-06-22", 145], ["2027-06-23", 190],
    ])
  })
  it("never takes longer than the longest time, however many days", () => {
    const dates = Array.from({ length: 26 }, (_, i) => `2027-07-${String(i + 1).padStart(2, "0")}`)
    expect(Math.max(...staggered(dates, { start: 100 }).values())).toBe(600)
    expect(Math.max(...staggered(dates, { start: 0, longest: 1000 }).values())).toBe(1000)
  })
  it("copes with one day and none", () => {
    expect([...staggered(["2027-06-21"], { start: 100 })]).toEqual([["2027-06-21", 100]])
    expect(staggered([], { start: 100 }).size).toBe(0)
  })
})
