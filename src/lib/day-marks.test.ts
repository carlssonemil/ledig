import { describe, expect, it } from "vitest"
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
    expect(day(base, rule, mark)).toMatchObject({ label, kind })
  })

  it("says what happened", () => {
    expect(day("holiday", "holiday").done).toBe("är en arbetsdag")
    expect(day("default", "holiday", "work").done).toBe("är en ledig dag")
    expect(day("default", "default").done).toBe("är en halvdag")
    expect(day("half", "half").done).toBe("är inte längre en halvdag")
  })
})
