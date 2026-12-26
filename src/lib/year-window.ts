import { daysInMonth, pad2 } from "@/lib/date-key"
import type { MonthRange } from "@/lib/day-map"
import { accrualWindowForDate, buildMonths, type ViewMode } from "@/lib/planning-utils"
import { windowBounds } from "@/lib/planning-view"
import { calendarViewAnchor, type Accrual, type AccrualWindow } from "@/lib/pool-rules"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"

/** Pure (no database) view/year helpers, safe to import from client components. */
export type { ViewMode }

/** False when the vacation year is the calendar year: there is then only one way to show a year. */
export const hasOwnVacationYear = (accrual: Accrual): boolean => accrual.month !== 1 || accrual.day !== 1

export function parseView(value: unknown, accrual: Accrual): ViewMode {
  if (!hasOwnVacationYear(accrual)) return "calendar"
  return value === "calendar" ? "calendar" : "accrual"
}

/** A year from a URL parameter: 4 digits within 2000-2100, otherwise null. */
export function parseYearParam(value: string | string[] | undefined | null): number | null {
  if (typeof value !== "string" || !/^\d{4}$/.test(value)) return null
  const y = Number(value)
  return y >= MIN_YEAR && y <= MAX_YEAR ? y : null
}

/** The year the page opens on: the calendar year, or the start year of the vacation year containing today. */
export function defaultYear(view: ViewMode, accrual: Accrual, todayKey: string): number {
  if (view === "calendar") return Number(todayKey.slice(0, 4))
  return Number(accrualWindowForDate(todayKey, accrual.month, accrual.day).start.slice(0, 4))
}

/** The vacation year the days left refer to for a viewed year. */
export function balanceWindowFor(view: ViewMode, year: number, accrual: Accrual, todayKey: string): AccrualWindow {
  const anchor =
    view === "calendar"
      ? calendarViewAnchor(year, todayKey)
      : `${year}-${pad2(accrual.month)}-${pad2(Math.min(accrual.day, daysInMonth(year, accrual.month)))}`
  return accrualWindowForDate(anchor, accrual.month, accrual.day)
}

/** Whether the months shown for (year, view) contain `todayKey`. */
export function windowContains(year: number, view: ViewMode, accrual: Accrual, todayKey: string): boolean {
  const { startKey, endKey } = windowBounds(buildMonths(year, view, accrual))
  return todayKey >= startKey && todayKey <= endKey
}

/** The year to show after switching view: today stays on screen when it was, otherwise the number is kept. */
export function yearAfterViewSwitch(year: number, from: ViewMode, to: ViewMode, accrual: Accrual, todayKey: string): number {
  return windowContains(year, from, accrual, todayKey) ? defaultYear(to, accrual, todayKey) : year
}

const MONTHS_BEFORE = 1
const MONTHS_AFTER = 3

/** Days that expire until here are mentioned: the same months after the year as the planning dialog reaches. */
export function expiryHorizon(endKey: string): string {
  const [year, month] = endKey.split("-").map(Number)
  const at = month - 1 + MONTHS_AFTER
  const [y, m] = [year + Math.floor(at / 12), (at % 12) + 1]
  return `${y}-${pad2(m)}-${pad2(daysInMonth(y, m))}`
}

/**
 * The months loaded for a year: both views (so switching needs no request) plus a margin, so that a vacation over
 * New Year can be planned and counted without changing year first.
 */
export function loadedMonths(year: number, accrual: Accrual): MonthRange[] {
  const lastOfViews = accrual.month - 1 + buildMonths(year, "accrual", accrual).length - 1
  return Array.from({ length: MONTHS_BEFORE + lastOfViews + 1 + MONTHS_AFTER }, (_, i) => {
    const offset = i - MONTHS_BEFORE
    return { year: year + Math.floor(offset / 12), month: ((offset % 12) + 12) % 12 }
  })
}
