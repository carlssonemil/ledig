import { describe, expect, it } from "vitest"
import { sv } from "./copy/sv"
import { markAction } from "./day-marks"
import type { BaseState, DayMark } from "./day-map"

const day = (baseState: BaseState, ruleState: BaseState, mark?: DayMark) => markAction({ state: baseState, baseState, ruleState, mark })

describe("markAction", () => {
  it.each<[BaseState, BaseState, DayMark | undefined, string, DayMark | null]>([
    ["holiday", "holiday", undefined, "Gör till arbetsdag", "work"],
    ["weekend", "weekend", undefined, "Gör till arbetsdag", "work"],
    ["default", "holiday", "work", "Gör till ledig dag", null],
    ["default", "weekend", "work", "Gör till ledig dag", null],
    ["default", "half", "work", "Gör till halvdag", null],
    ["default", "default", undefined, "Gör till halvdag", "half"],
    ["default", "default", "work", "Gör till halvdag", "half"],
    ["half", "default", "half", "Inte halvdag", null],
    ["half", "half", undefined, "Inte halvdag", "work"],
    ["half", "half", "half", "Inte halvdag", "work"],
    ["half", "weekend", "half", "Inte halvdag", "work"],
  ])("%s, by rule %s, marked %s: %s", (base, rule, mark, label, kind) => {
    const action = day(base, rule, mark)
    expect([sv.marks[action.to].label, action.kind]).toEqual([label, kind])
  })

  it("says what happened", () => {
    const done = (...args: Parameters<typeof day>) => sv.marks[day(...args).to].done("2027-03-01")
    expect(done("holiday", "holiday")).toBe("1 mars är en arbetsdag.")
    expect(done("default", "holiday", "work")).toBe("1 mars är en ledig dag.")
    expect(done("default", "default")).toBe("1 mars är en halvdag.")
    expect(done("half", "half")).toBe("1 mars är inte längre en halvdag.")
  })
})
