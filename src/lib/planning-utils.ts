import { addDays, daysInMonth, pad2 } from "@/lib/date-key"
import { MONTH_ABBR } from "@/lib/calendar-names"

export type ViewMode = "calendar" | "accrual"

export function buildMonths(year: number, view: ViewMode, accrualMonth: number) {
  if (view === "calendar") {
    return Array.from({ length: 12 }, (_, i) => ({ year, month: i }))
  }
  const startIdx = accrualMonth - 1
  return Array.from({ length: 12 }, (_, i) => {
    const offset = startIdx + i
    return { year: year + Math.floor(offset / 12), month: offset % 12 }
  })
}

/** e.g. "apr 2026 – mar 2027" (accrual view) or "jan 2026 – dec 2026" (calendar view). `year` is the view's start year. */
export function buildMonthRangeLabel(view: ViewMode, accrualMonth: number, year: number): string {
  const months = buildMonths(year, view, accrualMonth)
  const first = months[0]
  const last = months[months.length - 1]
  return `${MONTH_ABBR[first.month]} ${first.year} \u2013 ${MONTH_ABBR[last.month]} ${last.year}`
}

/** Swedish pool names used in the legend, tooltips and pool pickers (no "use client": also used by server-rendered pages). */
export const POOL_LABELS = {
  normal: "Normal",
  stored: "Sparade",
  extra: "Extra",
} as const

/** "2026-12-12" → "12 dec" */
export function formatShortDate(dateKey: string): string {
  const [, m, d] = dateKey.split("-")
  return `${parseInt(d, 10)} ${MONTH_ABBR[parseInt(m, 10) - 1]}`
}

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
