import { describe, expect, it } from "vitest"
import type { DayInfo } from "@/lib/day-map"
import { cellClassName, cellStyle, cellVisual, dayTooltipCard, dayTooltipLines } from "@/lib/day-labels"

const info = (o: Partial<DayInfo>): DayInfo => ({ state: "default", ...o })

describe("cellVisual", () => {
  it("maps plain states", () => {
    expect(cellVisual(undefined)).toEqual({ kind: "empty" })
    expect(cellVisual(info({ state: "default" }))).toEqual({ kind: "empty" })
    expect(cellVisual(info({ state: "weekend" }))).toEqual({ kind: "weekend" })
    expect(cellVisual(info({ state: "holiday" }))).toEqual({ kind: "holiday" })
  })
  it("fills a planned day with its pool colour", () => {
    expect(cellVisual(info({ state: "stored", plannedPoolType: "stored" }))).toEqual({ kind: "filled", pool: "stored" })
  })
  it("splits a planned half day on an ordinary day", () => {
    expect(cellVisual(info({ state: "normal", plannedPoolType: "normal", plannedIsHalfDay: true }))).toEqual({ kind: "split", pool: "normal" })
  })
  it("splits an unplanned national half-day eve using the normal pool", () => {
    expect(cellVisual(info({ state: "half" }))).toEqual({ kind: "split", pool: "normal" })
  })
  it("splits a planned national half-day eve with the planned pool", () => {
    expect(cellVisual(info({ state: "half", plannedPoolType: "extra" }))).toEqual({ kind: "split", pool: "extra" })
  })
})

describe("dayTooltipLines", () => {
  it("lists date, pool and label for a planned day", () => {
    const lines = dayTooltipLines("2026-11-17", info({ state: "normal", plannedPoolType: "normal", plannedLabel: "Höstlov" }))
    expect(lines).toEqual(["tis 17 november", "Normal", "Höstlov"])
  })
  it("shows the holiday name", () => {
    expect(dayTooltipLines("2026-04-03", info({ state: "holiday", holidayName: "Långfredag" }))).toEqual(["fre 3 april", "Långfredag"])
  })
  it("marks a planned half day with the pool name", () => {
    const lines = dayTooltipLines("2026-11-20", info({ state: "stored", plannedPoolType: "stored", plannedIsHalfDay: true }))
    expect(lines).toContain("Sparade · halv dag")
  })
  it("shows national half-day eves", () => {
    const lines = dayTooltipLines("2026-12-23", info({ state: "half", halfDayHolidayName: "Julafton" }))
    expect(lines).toContain("Halvdag • Julafton")
  })
  it("works without any info", () => {
    expect(dayTooltipLines("2026-11-17", undefined)).toEqual(["tis 17 november"])
  })
})

describe("cellClassName", () => {
  it("combines base, kind, and flags", () => {
    expect(cellClassName("mini-cell", { kind: "filled", pool: "extra" }, { today: false, selected: false, past: false }))
      .toBe("mini-cell mini-cell--filled")
    expect(cellClassName("mini-cell", { kind: "empty" }, { today: true, selected: true, past: false }))
      .toBe("mini-cell mini-cell--empty mini-cell--today mini-cell--selected")
    expect(cellClassName("mini-cell", { kind: "holiday" }, { today: false, selected: false, past: true }))
      .toBe("mini-cell mini-cell--holiday mini-cell--past")
  })
  it("does not dim today even when flagged past", () => {
    expect(cellClassName("mini-cell", { kind: "empty" }, { today: true, selected: false, past: true })).not.toContain("--past")
  })
  it("exposes the pool colour as a CSS variable for filled and split cells only", () => {
    expect(cellStyle({ kind: "split", pool: "stored" })).toEqual({ "--pool": "var(--cell-stored)" })
    expect(cellStyle({ kind: "empty" })).toBeUndefined()
  })
})

describe("dayTooltipCard", () => {
  it("structures a planned half day with its label", () => {
    expect(dayTooltipCard("2026-11-20", info({ state: "stored", plannedPoolType: "stored", plannedIsHalfDay: true, plannedLabel: "Höstlov" }))).toEqual({
      title: "Fre 20 november",
      subtitle: undefined,
      pool: { type: "stored", name: "Sparade", note: "halv dag" },
      footer: "Höstlov",
    })
  })
  it("puts a holiday under the date and has no pool row", () => {
    const card = dayTooltipCard("2026-04-03", info({ state: "holiday", holidayName: "Långfredag" }))
    expect(card.subtitle).toBe("Långfredag")
    expect(card.pool).toBeUndefined()
  })
})
