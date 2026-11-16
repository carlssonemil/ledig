export type PoolType = "normal" | "stored" | "extra"

export type DayCellState =
  | "default"   // workday, no plan
  | "normal"    // planned, normal pool
  | "stored"    // planned, stored pool
  | "extra"     // planned, extra pool
  | "holiday"   // national holiday / full-day-off eve
  | "half"      // half-day eve, diagonal split
  | "weekend"   // non-working day, muted

export type DayInfo = {
  state: DayCellState
  /** What the cell shows without a planned day (restored when a plan is removed). Set by buildDayMap. */
  baseState?: DayCellState
  halfTopColor?: string
  halfBottomColor?: string
  // Popover/editor enrichment
  holidayName?: string
  halfDayHolidayName?: string
  plannedId?: string
  plannedLabel?: string | null
  plannedIsHalfDay?: boolean
  plannedPoolId?: string
  plannedPoolType?: PoolType
}

export type DayMap = Record<string, DayInfo>

/** month is 0-based (0 = January) */
export type MonthRange = { year: number; month: number }
