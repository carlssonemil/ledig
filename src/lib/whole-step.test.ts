import { describe, expect, it } from "vitest"
import { stepWhole } from "./whole-step"

describe("stepWhole", () => {
  it("steps whole numbers and lands on whole numbers from 4,5", () => {
    expect(stepWhole(4, 1, 1, 10)).toBe(5)
    expect(stepWhole(4.5, 1, 1, 10)).toBe(5)
    expect(stepWhole(4.5, -1, 1, 10)).toBe(4)
  })
  it("never passes a limit, also when already outside it", () => {
    expect(stepWhole(10, 1, 1, 10)).toBe(10)
    expect(stepWhole(1, -1, 1, 10)).toBe(1)
    expect(stepWhole(3, -1, 5, 10)).toBe(3)
    expect(stepWhole(4.5, -1, 5, 10)).toBe(4.5)
  })
})
