import { addDays, daysInMonth, pad2 } from "@/lib/date-key"
import { isFree, type DayMap, type MonthRange, type PoolType } from "@/lib/day-map"

/** A vacation as the user sees it. Not stored anywhere: it is worked out from the planned days. */
export type Period = {
  /** The first date; stable while the vacation is on screen. */
  id: string
  /** The user's name for it. Without one it's shown as `copy.unnamed`. */
  label: string | null
  start: string
  end: string
  days: number
  /** Days per kind, in the order the kinds first appear. */
  kinds: Array<{ pool: PoolType; days: number }>
  dates: string[]
}

export type NextBreak =
  | { kind: "ongoing"; name: string | null; endKey: string }
  | { kind: "upcoming"; name: string | null; startKey: string; daysTo: number }
  | { kind: "none" }

/** True when every calendar day strictly between a and b is free (weekend, red day or eve). */
export function onlyFreeDaysBetween(dayMap: DayMap, a: string, b: string): boolean {
  for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) {
    const info = dayMap[d]
    if (!info || !isFree(info)) return false
  }
  return true
}

const labelOf = (dayMap: DayMap, key: string) => (dayMap[key].plannedLabel ?? "").trim()
const firstLabel = (dayMap: DayMap, dates: string[]) => dates.map((k) => labelOf(dayMap, k)).find(Boolean) ?? null

function toPeriod(dayMap: DayMap, dates: string[]): Period {
  const tally = new Map<PoolType, number>()
  for (const k of dates) {
    const pool = dayMap[k].plannedPoolType ?? "normal"
    tally.set(pool, (tally.get(pool) ?? 0) + 1)
  }
  return {
    id: dates[0],
    label: firstLabel(dayMap, dates),
    start: dates[0],
    end: dates[dates.length - 1],
    days: dates.length,
    kinds: [...tally].map(([pool, days]) => ({ pool, days })),
    dates,
  }
}

export function derivePeriods(dayMap: DayMap): Period[] {
  const keys = Object.keys(dayMap).filter((k) => dayMap[k].plannedId).sort()
  const periods: Period[] = []
  let run: string[] = []
  for (const key of keys) {
    const prev = run[run.length - 1]
    const here = labelOf(dayMap, key)
    const runLabel = prev ? firstLabel(dayMap, run) : null
    // An unnamed day never splits a vacation; two different names do.
    if (prev && onlyFreeDaysBetween(dayMap, prev, key) && (!here || !runLabel || here === runLabel)) {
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

/** `planned` is every planned day of all years: it finds a vacation further ahead than the loaded months. */
export function nextBreak(
  periods: Period[],
  todayKey: string,
  planned: ReadonlyArray<{ date: string; label: string | null }> = [],
): NextBreak {
  const ongoing = periods.find((p) => p.start <= todayKey && todayKey <= p.end)
  if (ongoing) return { kind: "ongoing", name: ongoing.label, endKey: ongoing.end }
  const loaded = periods.find((p) => p.start > todayKey)
  const later = planned.filter((d) => d.date > todayKey).sort((a, b) => a.date.localeCompare(b.date))[0]
  // The earliest one wins: the loaded months may also start after the next vacation.
  const next =
    loaded && (!later || loaded.start <= later.date)
      ? { name: loaded.label, start: loaded.start }
      : later && { name: later.label?.trim() || null, start: later.date }
  if (!next) return { kind: "none" }
  const daysTo = Math.round((Date.parse(next.start) - Date.parse(todayKey)) / 864e5)
  return { kind: "upcoming", name: next.name, startKey: next.start, daysTo }
}

export function windowBounds(months: MonthRange[]): { startKey: string; endKey: string } {
  const first = months[0]
  const last = months[months.length - 1]
  return {
    startKey: `${first.year}-${pad2(first.month + 1)}-01`,
    endKey: `${last.year}-${pad2(last.month + 1)}-${pad2(daysInMonth(last.year, last.month + 1))}`,
  }
}
