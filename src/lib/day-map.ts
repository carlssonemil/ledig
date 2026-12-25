export type PoolType = "normal" | "stored" | "extra"

/** What a day is without a vacation on it: ordinary workday, half-day, red day or free eve, non-working weekday. */
export type BaseState = "default" | "half" | "holiday" | "weekend"

/** A mark the user set by hand. It beats every rule for that date. */
export type DayMark = "half" | "work"

export type DayInfo = {
  /** What the calendar shows: the kind of vacation day when one is planned, otherwise the day itself. */
  state: BaseState | PoolType
  /** The day underneath a planned vacation (same as `state` when nothing is planned). */
  baseState: BaseState
  /** What the settings alone say, ignoring marks. */
  ruleState: BaseState
  mark?: DayMark
  holidayName?: string
  /** The red day a rule-made half-day comes before. */
  halfDayHolidayName?: string
  plannedId?: string
  plannedLabel?: string | null
  plannedPoolId?: string
  plannedPoolType?: PoolType
}

export type DayMap = Record<string, DayInfo>

/** month is 0-based (0 = January) */
export type MonthRange = { year: number; month: number }

/** Free days cost nothing: red days, free eves and non-working weekdays. Everything else costs one day. */
export const isFree = (info: Pick<DayInfo, "baseState">): boolean => info.baseState === "holiday" || info.baseState === "weekend"
