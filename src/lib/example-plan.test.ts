import { describe, expect, it } from "vitest"
import { exampleBalance, pressExampleDay } from "./example-plan"
import { exampleYear } from "./example-year"
import { derivePeriods } from "./planning-view"

const { dayMap } = exampleYear()
const press = (...dates: string[]) => dates.reduce(pressExampleDay, dayMap)
const left = (map: typeof dayMap) => exampleBalance(map, 2027)

describe("trying out the example year", () => {
  it("starts with days left of every kind", () => {
    expect(left(dayMap)).toEqual({ normal: 6, stored: 2, extra: 1 })
  })
  it("uses normal days first, then saved, then extra, and then nothing more", () => {
    const days = ["02-01", "02-02", "02-03", "02-04", "02-05", "02-08", "02-09", "02-10", "02-11"].map((d) => `2027-${d}`)
    const full = press(...days)
    expect(days.map((d) => full[d].state)).toEqual(["normal", "normal", "normal", "normal", "normal", "normal", "stored", "stored", "extra"])
    expect(left(full)).toEqual({ normal: 0, stored: 0, extra: 0 })
    expect(pressExampleDay(full, "2027-02-12")).toBe(full)
  })
  it("the same day again takes it away and gives the day back", () => {
    expect(press("2027-02-01", "2027-02-01")["2027-02-01"]).toEqual(dayMap["2027-02-01"])
    expect(left(press("2027-07-12")).normal).toBe(7)
  })
  it("a half-day is still a half-day afterwards", () => {
    expect(press("2027-03-25")["2027-03-25"].state).toBe("half")
  })
  it("free days can't be planned", () => {
    expect(press("2027-06-25")).toBe(dayMap)
    expect(press("2027-07-10")).toBe(dayMap)
  })
  it("a day beside a vacation joins it, also across a weekend", () => {
    const summer = (map: typeof dayMap) => derivePeriods(map).find((p) => p.label === "Sommar")
    expect(summer(press("2027-07-09"))?.start).toBe("2027-07-09")
    expect(summer(press("2027-08-09"))?.end).toBe("2027-08-09")
    expect(press("2027-02-10")["2027-02-10"].plannedLabel).toBeNull()
  })
})
