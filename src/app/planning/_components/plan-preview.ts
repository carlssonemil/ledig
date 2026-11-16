import { dayOfWeek, eachDay } from "@/lib/date-key"

/** Longest range the server accepts (mirrors MAX_RANGE_DAYS in lib/allocation). */
export const MAX_RANGE_DAYS = 366

/** Cost of planning one date: 1, 0.5 or 0 (not chargeable). */
export type DayCostFn = (date: string) => number

/** Fallback used when no day classifier is passed: working weekdays that are not holidays. */
export function weekdayCostFn(workingDays: readonly number[], holidayDates: readonly string[]): DayCostFn {
  const working = new Set(workingDays)
  const holidays = new Set(holidayDates)
  return (date) => (working.has(dayOfWeek(date)) && !holidays.has(date) ? 1 : 0)
}

export type RangePreview = {
  /** Calendar days in the range, or 0 when the range is invalid. */
  calendarDays: number
  tooLong: boolean
  /** Chargeable days in the range, including those already planned. */
  chargeableDays: number
  /** Chargeable days that are already planned (they cost nothing extra). */
  alreadyPlanned: number
  /** Days the plan would newly charge. */
  newCost: number
}

const EMPTY: RangePreview = { calendarDays: 0, tooLong: false, chargeableDays: 0, alreadyPlanned: 0, newCost: 0 }

export function previewRange(
  from: string,
  to: string,
  cost: DayCostFn,
  plannedDates: ReadonlySet<string> = new Set(),
): RangePreview {
  if (!from || !to || to < from) return EMPTY
  // Cheap upper bound before iterating, so a stray year-long pick never loops far.
  const calendarDays = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
  if (calendarDays > MAX_RANGE_DAYS) return { ...EMPTY, calendarDays, tooLong: true }

  let chargeableDays = 0
  let alreadyPlanned = 0
  let newCost = 0
  for (const date of eachDay(from, to)) {
    const c = cost(date)
    if (c <= 0) continue
    chargeableDays++
    if (plannedDates.has(date)) alreadyPlanned++
    else newCost += c
  }
  return { calendarDays, tooLong: false, chargeableDays, alreadyPlanned, newCost }
}

/** True when the whole range lies inside the accrual window the normal-pool balance refers to. */
export function rangeInsideWindow(from: string, to: string, window: { start: string; end: string } | undefined): boolean {
  return !!window && from >= window.start && to <= window.end
}
