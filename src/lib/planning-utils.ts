import { addDays, daysInMonth, pad2 } from "@/lib/date-key"
import type { MonthRange } from "@/lib/day-map"

export type ViewMode = "calendar" | "accrual"

/**
 * The months of a year. A vacation year that starts in the middle of a month also ends in the middle of one, so it
 * touches thirteen.
 */
export function buildMonths(year: number, view: ViewMode, accrual: { month: number; day: number }) {
  if (view === "calendar") {
    return Array.from({ length: 12 }, (_, i) => ({ year, month: i }))
  }
  const startIdx = accrual.month - 1
  return Array.from({ length: accrual.day === 1 ? 12 : 13 }, (_, i) => {
    const offset = startIdx + i
    return { year: year + Math.floor(offset / 12), month: offset % 12 }
  })
}

/** How many of the months have passed. 0 when today isn't in any of them. */
export const passedMonths = (months: MonthRange[], todayKey: string): number =>
  Math.max(0, months.findIndex(({ year, month }) => todayKey.startsWith(`${year}-${pad2(month + 1)}-`)))

function accrualStart(year: number, month: number, day: number): string {
  // Clamp to the month length so Feb 29 (or day 31 in a 30-day month) lands on the last day.
  return `${year}-${pad2(month)}-${pad2(Math.min(day, daysInMonth(year, month)))}`
}

/**
 * The accrual year ("semesterår") containing `dateKey`, as inclusive ISO bounds.
 * It starts on (accrualMonth, accrualDay) — clamped in short months, e.g. Feb 29 -> Feb 28 in non-leap years —
 * and ends the day before the next start. `accrualMonth` is 1–12.
 */
export function accrualWindowForDate(
  dateKey: string,
  accrualMonth: number,
  accrualDay = 1,
): { start: string; end: string } {
  const y = Number(dateKey.slice(0, 4))
  const startYear = dateKey >= accrualStart(y, accrualMonth, accrualDay) ? y : y - 1
  return {
    start: accrualStart(startYear, accrualMonth, accrualDay),
    end: addDays(accrualStart(startYear + 1, accrualMonth, accrualDay), -1),
  }
}
