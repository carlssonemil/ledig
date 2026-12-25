import { describe, expect, it } from "vitest"
import type { DayInfo } from "./day-map"
import { dayClassName, dayLabel, dayLook, dayLines } from "./day-labels"

const info = (o: Partial<DayInfo> = {}): DayInfo => ({ state: "default", baseState: "default", ruleState: "default", ...o })
const extra = info({ state: "extra", plannedId: "a", plannedPoolType: "extra", plannedLabel: "Midsommar" })

describe("dayLines", () => {
  it.each<[string, DayInfo | undefined, string[]]>([
    ["2027-06-24", undefined, ["torsdag 24 juni"]],
    ["2027-06-24", { ...extra, plannedLabel: null }, ["torsdag 24 juni", "extra semesterdag"]],
    ["2027-06-24", extra, ["torsdag 24 juni", "extra semesterdag", "Midsommar"]],
    ["2027-05-06", info({ state: "holiday", baseState: "holiday", holidayName: "Kristi himmelsfärdsdag" }), ["torsdag 6 maj", "Kristi himmelsfärdsdag"]],
    ["2027-12-24", info({ ruleState: "holiday", mark: "work", holidayName: "Julafton" }), ["fredag 24 december", "Julafton", "arbetsdag"]],
    ["2027-05-05", info({ state: "half", baseState: "half" }), ["onsdag 5 maj", "halvdag"]],
    ["2027-05-05", info({ state: "stored", baseState: "half", plannedPoolType: "stored" }), ["onsdag 5 maj", "halvdag", "sparad semesterdag"]],
  ])("%s", (date, day, lines) => {
    expect(dayLines(date, day)).toEqual(lines)
  })
  it("adds today to the spoken label", () => {
    expect(dayLabel("2027-06-24", undefined, "2027-06-24")).toBe("torsdag 24 juni, idag")
  })
})

describe("dayLook", () => {
  it("shows the kind of a planned day, whatever is underneath", () => {
    expect(dayLook(info({ state: "extra", baseState: "half" }))).toBe("extra")
    expect(dayLook(info({ state: "normal", baseState: "weekend" }))).toBe("normal")
  })
  it("shows unplanned days as what they are", () => {
    expect(dayLook(undefined)).toBe("work")
    expect(dayLook(info())).toBe("work")
    expect(dayLook(info({ state: "holiday", baseState: "holiday" }))).toBe("off")
    expect(dayLook(info({ state: "half", baseState: "half" }))).toBe("half")
    expect(dayLook(info({ state: "weekend", baseState: "weekend" }))).toBe("weekend")
  })
  it("builds the class names", () => {
    expect(dayClassName("off", { today: false, past: true, dimmed: false })).toBe("day day--off day--past")
    expect(dayClassName("work", { today: true, past: false, dimmed: true })).toBe("day day--work day--today day--dimmed")
  })
})
