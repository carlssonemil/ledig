import { describe, expect, it } from "vitest"
import { buildMonths } from "@/lib/planning-utils"
import type { Period } from "@/lib/planning-view"
import {
  datePct,
  flagPlacements,
  initialTabStop,
  labelPlacements,
  nextGridDate,
  ribbonMonthMarks,
  ribbonSegments,
  todayPct,
} from "@/lib/year-grid"

const calendar2026 = buildMonths(2026, "calendar", 1)
const april2026 = buildMonths(2026, "accrual", 4)

function period(start: string, end: string, name = "Semester", days = 1): Period {
  return { id: start, name, start, end, days, pool: "normal", dates: [start, end] }
}

describe("ribbonSegments", () => {
  it("positions a period proportionally to calendar days in the window", () => {
    const [seg] = ribbonSegments([period("2026-07-06", "2026-07-24", "Sommar", 15)], calendar2026)
    expect(seg.leftPct).toBeCloseTo((100 * 186) / 365, 5)
    expect(seg.widthPct).toBeCloseTo((100 * 19) / 365, 5)
    expect(seg.name).toBe("Sommar")
    expect(seg.days).toBe(15)
  })

  it("clips a period that crosses the window edge but keeps its full dates", () => {
    const [seg] = ribbonSegments([period("2026-12-28", "2027-01-03", "Jul")], calendar2026)
    expect(seg.leftPct + seg.widthPct).toBeCloseTo(100, 5)
    expect(seg.start).toBe("2026-12-28")
    expect(seg.end).toBe("2027-01-03")
  })

  it("drops periods outside the window and handles no periods", () => {
    expect(ribbonSegments([period("2025-07-01", "2025-07-10")], calendar2026)).toEqual([])
    expect(ribbonSegments([], calendar2026)).toEqual([])
  })
})

describe("ribbonMonthMarks", () => {
  it("follows an accrual window that starts mid-year", () => {
    const marks = ribbonMonthMarks(april2026)
    expect(marks).toHaveLength(12)
    expect(marks[0].month).toBe(3)
    expect(marks[11].month).toBe(2)
    expect(marks[0].leftPct).toBe(0)
    for (let i = 1; i < marks.length; i++) expect(marks[i].leftPct).toBeGreaterThan(marks[i - 1].leftPct)
    expect(marks[0].centerPct).toBeGreaterThan(marks[0].leftPct)
    expect(marks[0].centerPct).toBeLessThan(marks[1].leftPct)
  })
})

describe("todayPct", () => {
  it("is null when today is outside the window", () => {
    expect(todayPct(calendar2026, "2027-06-01")).toBeNull()
    expect(todayPct(april2026, "2026-03-31")).toBeNull()
  })

  it("is the centre of today's day inside the window", () => {
    expect(todayPct(calendar2026, "2026-01-01")).toBeCloseTo((100 * 0.5) / 365, 5)
    expect(todayPct(april2026, "2026-04-01")).toBeCloseTo((100 * 0.5) / 365, 5)
  })
})

describe("labelPlacements", () => {
  it("returns nothing for no segments", () => {
    expect(labelPlacements([], 1000)).toEqual([])
  })

  it("hides a label that would overlap the previous kept one", () => {
    const segs = ribbonSegments([period("2026-02-23", "2026-02-27", "Sportlov"), period("2026-03-05", "2026-03-05", "Ledig")], calendar2026)
    expect(labelPlacements(segs, 1000).map((p) => p.id)).toEqual(["2026-02-23"])
  })

  it("right-aligns a label that would run off the right edge", () => {
    const segs = ribbonSegments([period("2026-12-25", "2026-12-31", "Julledighet")], calendar2026)
    expect(labelPlacements(segs, 1000)).toEqual([{ id: "2026-12-25", anchor: "end" }])
  })

  it("omits a label that would cross the left edge", () => {
    const segs = ribbonSegments([period("2026-01-01", "2026-01-03", "Nyårsledighet")], calendar2026)
    expect(labelPlacements(segs, 300)).toEqual([])
  })

  it("omits a label that would be printed over the reserved Idag marker and keeps distant ones", () => {
    const segs = ribbonSegments([period("2026-11-16", "2026-11-20", "Höstlov"), period("2026-07-06", "2026-07-24", "Sommar")], calendar2026)
    const now = todayPct(calendar2026, "2026-11-18")!
    expect(labelPlacements(segs, 1000, 6.5, { atPct: now, widthPx: 28 }).map((p) => p.id)).toEqual(["2026-07-06"])
    expect(labelPlacements(segs, 1000).map((p) => p.id)).toEqual(["2026-07-06", "2026-11-16"])
  })

  it("centres a label that fits", () => {
    const segs = ribbonSegments([period("2026-07-06", "2026-07-24", "Sommar")], calendar2026)
    expect(labelPlacements(segs, 1000)).toEqual([{ id: "2026-07-06", anchor: "center" }])
  })
})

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

describe("datePct", () => {
  it("is null outside the window and matches todayPct inside it", () => {
    expect(datePct(calendar2026, "2027-06-01")).toBeNull()
    expect(datePct(calendar2026, "2025-12-31")).toBeNull()
    expect(datePct(calendar2026, "2026-07-31")).toBeCloseTo(todayPct(calendar2026, "2026-07-31")!, 10)
  })
})

describe("flagPlacements", () => {
  const text = "x".repeat(10) // estimated 10 * 6 + 16 = 76px wide
  const flag = (id: string, pct: number) => ({ id, pct, text })

  it("anchors at the start near the left edge, the end near the right edge and centres otherwise", () => {
    expect(flagPlacements([flag("a", 1)], 1000)).toEqual([{ id: "a", anchor: "start" }])
    expect(flagPlacements([flag("a", 99)], 1000)).toEqual([{ id: "a", anchor: "end" }])
    expect(flagPlacements([flag("a", 50)], 1000)).toEqual([{ id: "a", anchor: "center" }])
  })

  it("drops a flag that would overlap the previous kept one", () => {
    expect(flagPlacements([flag("a", 40), flag("b", 42)], 1000).map((p) => p.id)).toEqual(["a"])
  })

  it("keeps flags that are far enough apart, in input order", () => {
    expect(flagPlacements([flag("a", 20), flag("b", 50)], 1000).map((p) => p.id)).toEqual(["a", "b"])
  })
})
