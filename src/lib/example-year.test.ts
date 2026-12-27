import { describe, expect, it } from "vitest"
import { exampleYear } from "./example-year"

describe("exampleYear", () => {
  const { dayMap, periods } = exampleYear()
  it("shows every kind of day", () => {
    const states = new Set(Object.values(dayMap).map((d) => d.state))
    for (const s of ["default", "half", "holiday", "weekend", "normal", "stored", "extra"]) expect(states).toContain(s)
  })
  it("lists the vacations and never charges a red day", () => {
    expect(periods.map((p) => [p.label, p.days])).toEqual([
      ["Påsk i fjällen", 4], ["Kristi himmel", 2], ["Sommar", 20], ["Höstlov", 5], ["Jul och nyår", 4],
    ])
    expect(dayMap["2027-05-06"].plannedId).toBeUndefined()
  })
})
