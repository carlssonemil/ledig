import { accrualWindowForDate, buildMonths, type ViewMode } from "@/lib/planning-utils"
import { windowBounds } from "@/lib/planning-view"
import { MAX_YEAR, MIN_YEAR } from "@/lib/validation"

/** Pure (no database) view/year helpers, safe to import from client components. */
export type { ViewMode }

export function parseView(value: unknown, accrualMonth: number): ViewMode {
  // Users whose accrual year starts in January only have the calendar view.
  if (accrualMonth === 1) return "calendar"
  return value === "calendar" ? "calendar" : "accrual"
}

/** A year from a URL parameter: 4 digits within 2000-2100, otherwise null. */
export function parseYearParam(value: string | string[] | undefined | null): number | null {
  if (typeof value !== "string" || !/^\d{4}$/.test(value)) return null
  const y = Number(value)
  return y >= MIN_YEAR && y <= MAX_YEAR ? y : null
}

/** The year the page opens on: the calendar year, or the start year of the accrual year containing today. */
export function defaultYear(view: ViewMode, accrualMonth: number, accrualDay: number, todayKey: string): number {
  if (view === "calendar") return Number(todayKey.slice(0, 4))
  return Number(accrualWindowForDate(todayKey, accrualMonth, accrualDay).start.slice(0, 4))
}

/** Whether the window shown for (year, view) contains `todayKey`. */
export function windowContains(year: number, view: ViewMode, accrualMonth: number, todayKey: string): boolean {
  const { startKey, endKey } = windowBounds(buildMonths(year, view, accrualMonth))
  return todayKey >= startKey && todayKey <= endKey
}

/**
 * The year to show after switching view. While the current window contains today, the new view opens on the
 * window that contains today too (the same year number can miss it, e.g. calendar 2026 vs accrual 2026 in
 * February 2027). Otherwise the year number is kept.
 */
export function yearAfterViewSwitch(
  year: number,
  from: ViewMode,
  to: ViewMode,
  accrualMonth: number,
  accrualDay: number,
  todayKey: string,
): number {
  return windowContains(year, from, accrualMonth, todayKey) ? defaultYear(to, accrualMonth, accrualDay, todayKey) : year
}
