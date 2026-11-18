/** Pure helpers for the planning year grid and its timeline (no React, no db: safe in client components). */
import { addDays, pad2 } from "@/lib/date-key"
import type { MonthRange, PoolType } from "@/lib/day-map"
import { windowBounds, type Period } from "@/lib/planning-view"

const dayIndex = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 864e5)
}

function windowSpan(months: MonthRange[]) {
  const { startKey, endKey } = windowBounds(months)
  const startIdx = dayIndex(startKey)
  return { startKey, endKey, startIdx, total: dayIndex(endKey) - startIdx + 1 }
}

export type RibbonSegment = {
  id: string
  name: string
  pool: PoolType
  /** The period's full dates and day value (for the tooltip); the percentages below are clipped to the window. */
  start: string
  end: string
  days: number
  leftPct: number
  widthPct: number
}

/** Periods as segments of a bar spanning the window, proportional to calendar days. Periods outside the window are dropped. */
export function ribbonSegments(periods: Period[], months: MonthRange[]): RibbonSegment[] {
  if (months.length === 0) return []
  const { startKey, endKey, startIdx, total } = windowSpan(months)
  const segments: RibbonSegment[] = []
  for (const p of periods) {
    if (p.end < startKey || p.start > endKey) continue
    const from = dayIndex(p.start < startKey ? startKey : p.start)
    const to = dayIndex(p.end > endKey ? endKey : p.end)
    segments.push({
      id: p.id,
      name: p.name,
      pool: p.pool,
      start: p.start,
      end: p.end,
      days: p.days,
      leftPct: ((from - startIdx) / total) * 100,
      widthPct: ((to - from + 1) / total) * 100,
    })
  }
  return segments
}

export type RibbonMonthMark = { key: string; month: number; leftPct: number; centerPct: number }

/** Where each month of the window starts (and its middle) on the bar. */
export function ribbonMonthMarks(months: MonthRange[]): RibbonMonthMark[] {
  if (months.length === 0) return []
  const { startIdx, total } = windowSpan(months)
  const lefts = months.map((m) => ((dayIndex(`${m.year}-${pad2(m.month + 1)}-01`) - startIdx) / total) * 100)
  return months.map((m, i) => ({
    key: `${m.year}-${pad2(m.month + 1)}`,
    month: m.month,
    leftPct: lefts[i],
    centerPct: (lefts[i] + (lefts[i + 1] ?? 100)) / 2,
  }))
}

/** The centre of a day on the bar as a percentage, or null when the date is outside the window. */
export function datePct(months: MonthRange[], dateKey: string): number | null {
  if (months.length === 0) return null
  const { startKey, endKey, startIdx, total } = windowSpan(months)
  if (dateKey < startKey || dateKey > endKey) return null
  return ((dayIndex(dateKey) - startIdx + 0.5) / total) * 100
}

export const todayPct = datePct

export type LabelPlacement = { id: string; anchor: "center" | "end" }

const LABEL_GAP_PX = 8

/**
 * Which segment labels to show and how to anchor them. Width is estimated from the name length; a label that
 * would overlap the previous kept one or cross the left edge is omitted, one that would cross the right edge is
 * right-aligned to its segment's end. A label that would overlap `reserved` is omitted as well.
 */
export function labelPlacements(
  segments: RibbonSegment[],
  widthPx: number,
  charPx = 6.5,
  /** A box (centre as a percentage of the bar, width in px) no label may overlap, e.g. the "Idag" marker's text. */
  reserved?: { atPct: number; widthPx: number },
): LabelPlacement[] {
  const placements: LabelPlacement[] = []
  let lastRight = -Infinity
  for (const s of [...segments].sort((a, b) => a.leftPct - b.leftPct)) {
    const w = s.name.length * charPx
    const centre = ((s.leftPct + s.widthPct / 2) / 100) * widthPx
    let anchor: LabelPlacement["anchor"] = "center"
    let left = centre - w / 2
    let right = centre + w / 2
    if (right > widthPx) {
      anchor = "end"
      right = ((s.leftPct + s.widthPct) / 100) * widthPx
      left = right - w
    }
    if (left < 0 || left < lastRight + LABEL_GAP_PX) continue
    if (reserved) {
      const boxCentre = (reserved.atPct / 100) * widthPx
      if (right > boxCentre - reserved.widthPx / 2 && left < boxCentre + reserved.widthPx / 2) continue
    }
    placements.push({ id: s.id, anchor })
    lastRight = right
  }
  return placements
}

export type FlagInput = { id: string; pct: number; text: string }
export type FlagPlacement = { id: string; anchor: "start" | "center" | "end" }

/**
 * Which expiry flags fit under the bar and how to anchor each at its tick. Width is estimated from the text
 * (plus room for the swatch); a flag that would cross an edge is anchored to start or end at its tick, one
 * that would overlap the previous kept flag is omitted.
 */
export function flagPlacements(flags: FlagInput[], widthPx: number, charPx = 6): FlagPlacement[] {
  const placements: FlagPlacement[] = []
  let lastRight = -Infinity
  for (const f of flags) {
    const w = f.text.length * charPx + 16
    const at = (f.pct / 100) * widthPx
    let anchor: FlagPlacement["anchor"] = "center"
    let left = at - w / 2
    if (left < 0) {
      anchor = "start"
      left = at
    } else if (at + w / 2 > widthPx) {
      anchor = "end"
      left = at - w
    }
    if (left < lastRight + LABEL_GAP_PX) continue
    placements.push({ id: f.id, anchor })
    lastRight = left + w
  }
  return placements
}

export type ArrowKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"

/**
 * Arrow-key target in the year grid. `plannable` is every interactive date in the window, ascending.
 * Left/Right: previous/next plannable date. Up/Down: ±7 days, repeated until a plannable date is hit. Stays put otherwise.
 */
export function nextGridDate(plannable: string[], from: string, key: ArrowKey): string {
  if (key === "ArrowRight") return plannable.find((d) => d > from) ?? from
  if (key === "ArrowLeft") return [...plannable].reverse().find((d) => d < from) ?? from
  if (plannable.length === 0) return from
  const set = new Set(plannable)
  const step = key === "ArrowDown" ? 7 : -7
  const first = plannable[0]
  const last = plannable[plannable.length - 1]
  for (let d = addDays(from, step); d >= first && d <= last; d = addDays(d, step)) {
    if (set.has(d)) return d
  }
  return from
}

/** The grid's single tab stop: today, else the next plannable date, else the first one. */
export function initialTabStop(plannable: string[], todayKey: string): string | null {
  return plannable.find((d) => d >= todayKey) ?? plannable[0] ?? null
}
