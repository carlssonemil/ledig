import { daysInMonth, pad2 } from "@/lib/date-key"
import { calendarViewAnchor, type AccrualWindow } from "@/lib/pool-balance"
import { accrualWindowForDate, type ViewMode } from "@/lib/planning-utils"

// The pure helpers live in year-window.ts (client-safe); this module also pulls in the database layer.
export { defaultYear, parseView, parseYearParam, type ViewMode } from "@/lib/year-window"

/**
 * The accrual window ("semesterår") the balance refers to for a viewed year/view.
 * Calendar view: the window containing today when today is inside the viewed year, else the one containing Jan 1.
 * Accrual view: the window that starts in the viewed year.
 */
export function balanceWindowFor(
  view: ViewMode,
  year: number,
  accrualMonth: number,
  accrualDay: number,
  todayKey: string,
): AccrualWindow {
  const anchor =
    view === "calendar"
      ? calendarViewAnchor(year, todayKey)
      : `${year}-${pad2(accrualMonth)}-${pad2(Math.min(accrualDay, daysInMonth(year, accrualMonth)))}`
  return accrualWindowForDate(anchor, accrualMonth, accrualDay)
}
