import { pad2 } from "@/lib/date-key"
import { monthNameLower } from "@/lib/calendar-names"
import type { AccrualWindow } from "@/lib/pool-balance"
import type { DayMap, MonthRange, PoolType } from "@/lib/day-map"

export type Period = {
  id: string
  name: string
  start: string
  end: string
  days: number
  pool: PoolType
  dates: string[]
}

export type NextBreak =
  | { kind: "ongoing"; name: string; endKey: string }
  | { kind: "upcoming"; name: string; startKey: string; daysTo: number }
  | { kind: "none" }

export type Greeting = { lead: string; figure: string; tail: string }

const POOL_ORDER: PoolType[] = ["normal", "stored", "extra"]
const NUMBER_WORDS = ["inga", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"]

const parseKey = (key: string) => new Date(key + "T00:00:00")
const dayValue = (half: boolean | undefined) => (half ? 0.5 : 1)

const toDateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

function plannedKeys(dayMap: DayMap): string[] {
  return Object.keys(dayMap).filter((k) => dayMap[k].plannedId).sort()
}

/** True when every calendar day strictly between a and b is a weekend or holiday in dayMap. */
function onlyGapDaysBetween(dayMap: DayMap, a: string, b: string): boolean {
  const cursor = parseKey(a)
  cursor.setDate(cursor.getDate() + 1)
  const stop = parseKey(b)
  for (; cursor < stop; cursor.setDate(cursor.getDate() + 1)) {
    const state = dayMap[toDateKey(cursor)]?.state
    if (state !== "weekend" && state !== "holiday") return false
  }
  return true
}

const labelOf = (dayMap: DayMap, key: string) => (dayMap[key].plannedLabel ?? "").trim()

const firstLabel = (dayMap: DayMap, dates: string[]) => dates.map((k) => labelOf(dayMap, k)).find(Boolean) ?? ""

function toPeriod(dayMap: DayMap, dates: string[]): Period {
  const tally: Record<PoolType, number> = { normal: 0, stored: 0, extra: 0 }
  let days = 0
  let allHalf = true
  for (const k of dates) {
    const info = dayMap[k]
    const v = dayValue(info.plannedIsHalfDay)
    days += v
    if (!info.plannedIsHalfDay) allHalf = false
    tally[info.plannedPoolType ?? "normal"] += v
  }
  const pool = POOL_ORDER.reduce((best, p) => (tally[p] > tally[best] ? p : best), POOL_ORDER[0])
  const label = firstLabel(dayMap, dates)
  return {
    id: dates[0],
    name: label || (allHalf ? "Halvdag" : "Semester"),
    start: dates[0],
    end: dates[dates.length - 1],
    days,
    pool,
    dates,
  }
}

export function derivePeriods(dayMap: DayMap): Period[] {
  const keys = plannedKeys(dayMap)
  const periods: Period[] = []
  let run: string[] = []
  for (const key of keys) {
    const prev = run[run.length - 1]
    const here = labelOf(dayMap, key)
    const runLabel = prev ? firstLabel(dayMap, run) : ""
    // An unlabelled day never splits a run; two different non-empty labels do.
    if (prev && onlyGapDaysBetween(dayMap, prev, key) && (!here || !runLabel || here === runLabel)) {
      run.push(key)
    } else {
      if (run.length) periods.push(toPeriod(dayMap, run))
      run = [key]
    }
  }
  if (run.length) periods.push(toPeriod(dayMap, run))
  return periods
}

export function periodsInRange(periods: Period[], startKey: string, endKey: string): Period[] {
  return periods.filter((p) => p.end >= startKey && p.start <= endKey)
}

export function plannedValue(dayMap: DayMap, startKey?: string, endKey?: string): number {
  let sum = 0
  for (const k of plannedKeys(dayMap)) {
    if (startKey && k < startKey) continue
    if (endKey && k > endKey) continue
    sum += dayValue(dayMap[k].plannedIsHalfDay)
  }
  return sum
}

/** Planned day value per month, keyed "YYYY-MM". Computed once per day map instead of once per month. */
export function plannedByMonth(dayMap: DayMap): Record<string, number> {
  const out: Record<string, number> = {}
  for (const k of plannedKeys(dayMap)) {
    const month = k.slice(0, 7)
    out[month] = (out[month] ?? 0) + dayValue(dayMap[k].plannedIsHalfDay)
  }
  return out
}

export const monthKey = (year: number, month: number) => `${year}-${pad2(month + 1)}`

export function nextBreak(periods: Period[], todayKey: string): NextBreak {
  const ongoing = periods.find((p) => p.start <= todayKey && todayKey <= p.end)
  if (ongoing) return { kind: "ongoing", name: ongoing.name, endKey: ongoing.end }
  const upcoming = periods.find((p) => p.start > todayKey)
  if (!upcoming) return { kind: "none" }
  const daysTo = Math.round((parseKey(upcoming.start).getTime() - parseKey(todayKey).getTime()) / 864e5)
  return { kind: "upcoming", name: upcoming.name, startKey: upcoming.start, daysTo }
}

export function formatDays(n: number): string {
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",")
}

export function dayWord(n: number): "dag" | "dagar" {
  return n === 1 ? "dag" : "dagar"
}

export function greeting(remaining: number): Greeting {
  if (remaining < 0) return { lead: "Du har planerat ", figure: formatDays(-remaining), tail: " dagar för mycket." }
  if (remaining === 0.5) return { lead: "Du har ", figure: "en halv", tail: " ledig dag kvar." }
  if (remaining === 1) return { lead: "Du har ", figure: "en", tail: " ledig dag kvar." }
  const figure = Number.isInteger(remaining) && remaining <= 10 ? NUMBER_WORDS[remaining] : formatDays(remaining)
  return { lead: "Du har ", figure, tail: " lediga dagar kvar." }
}

export function windowBounds(months: MonthRange[]): { startKey: string; endKey: string } {
  const first = months[0]
  const last = months[months.length - 1]
  const lastDay = new Date(last.year, last.month + 1, 0).getDate()
  return {
    startKey: `${first.year}-${pad2(first.month + 1)}-01`,
    endKey: `${last.year}-${pad2(last.month + 1)}-${pad2(lastDay)}`,
  }
}

export function defaultFocusIndex(months: MonthRange[], todayKey: string): number {
  const i = months.findIndex((m) => todayKey.startsWith(`${m.year}-${pad2(m.month + 1)}-`))
  return i === -1 ? 0 : i
}

export function stepMonth(index: number, delta: -1 | 1): { index: number; yearDelta: -1 | 0 | 1 } {
  const next = index + delta
  if (next > 11) return { index: 0, yearDelta: 1 }
  if (next < 0) return { index: 11, yearDelta: -1 }
  return { index: next, yearDelta: 0 }
}

/** Indices of the five month pills shown around the focused month (always five, clamped to 0–11). */
export function pillRange(focusIndex: number): number[] {
  const start = Math.min(7, Math.max(0, focusIndex - 2))
  return Array.from({ length: 5 }, (_, i) => start + i)
}

/**
 * Which accrual year ("semesterår") the normal-pool balance refers to, e.g. "Semesterår 2026/27".
 * A window that does not start on the 1st reads "Semesterår från 15 april 2026"; a calendar-year window "Semesterår 2026".
 */
export function balanceWindowLabel(w: AccrualWindow): string {
  const [sy, sm, sd] = w.start.split("-").map(Number)
  const ey = Number(w.end.slice(0, 4))
  if (sd !== 1) return `Semesterår från ${sd} ${monthNameLower(sm - 1)} ${sy}`
  return ey === sy ? `Semesterår ${sy}` : `Semesterår ${sy}/${String(ey).slice(2)}`
}
