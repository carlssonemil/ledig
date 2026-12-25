import { describe, expect, it } from "vitest"
import { initialTabStop, nextGridDate } from "./year-grid"

describe("nextGridDate", () => {
  const plannable = ["2026-07-06", "2026-07-07", "2026-07-08", "2026-07-11", "2026-07-13", "2026-07-27"]

  it("moves to the previous / next plannable date and stays at the ends", () => {
    expect(nextGridDate(plannable, "2026-07-08", "ArrowRight")).toBe("2026-07-11")
    expect(nextGridDate(plannable, "2026-07-07", "ArrowLeft")).toBe("2026-07-06")
    expect(nextGridDate(plannable, "2026-07-27", "ArrowRight")).toBe("2026-07-27")
    expect(nextGridDate(plannable, "2026-07-06", "ArrowLeft")).toBe("2026-07-06")
  })

  it("steps a week up/down and keeps stepping until a plannable date is found", () => {
    expect(nextGridDate(plannable, "2026-07-06", "ArrowDown")).toBe("2026-07-13")
    expect(nextGridDate(plannable, "2026-07-13", "ArrowDown")).toBe("2026-07-27")
    expect(nextGridDate(plannable, "2026-07-13", "ArrowUp")).toBe("2026-07-06")
  })

  it("stays put when no date is reachable vertically", () => {
    expect(nextGridDate(plannable, "2026-07-07", "ArrowUp")).toBe("2026-07-07")
    expect(nextGridDate(plannable, "2026-07-27", "ArrowDown")).toBe("2026-07-27")
  })

  it("reaches a planned weekend date that is present in the list", () => {
    expect(nextGridDate(plannable, "2026-07-08", "ArrowRight")).toBe("2026-07-11") // Saturday
  })
})

describe("initialTabStop", () => {
  const plannable = ["2026-11-16", "2026-11-17", "2026-11-19", "2026-11-20"]

  it("is today when plannable", () => {
    expect(initialTabStop(plannable, "2026-11-17")).toBe("2026-11-17")
  })

  it("is the next plannable date when today is not plannable", () => {
    expect(initialTabStop(plannable, "2026-11-18")).toBe("2026-11-19")
  })

  it("is the first plannable date when the window does not contain today", () => {
    expect(initialTabStop(plannable, "2027-05-01")).toBe("2026-11-16")
    expect(initialTabStop(plannable, "2025-01-01")).toBe("2026-11-16")
  })

  it("is null with nothing plannable", () => {
    expect(initialTabStop([], "2026-11-17")).toBeNull()
  })
})
