import { dayOfWeek, daysInMonth, pad2 } from "@/lib/date-key"
import type { BaseState, DayMap, DayMark, MonthRange, PoolType } from "@/lib/day-map"
import {
  computeHalfDayHolidayNames,
  fullDayOffEveName,
  isRedDay,
  midsummerEveSet,
  type HalfDayRule,
  type NationalHoliday,
} from "@/lib/holidays"

export type DaySettings = {
  workingDays: number[]
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
}

export type PlannedEntry = {
  id: string
  date: string
  label: string | null
  poolId: string
  poolType: PoolType
}

export type DayClass = {
  baseState: BaseState
  /** What the settings alone say, ignoring marks. */
  ruleState: BaseState
  mark?: DayMark
  /** Name of the red day or free eve. Kept when the day is marked as a workday. */
  holidayName?: string
  halfDayHolidayName?: string
  /** Vacation days charged: 1 for every workday, half-days included, and 0 for free days. */
  cost: 0 | 1
}

export type DayClassifier = (date: string) => DayClass

/** Single source of truth for how a date behaves: the server charges by it and the calendar is drawn from it. Pure. */
export function createDayClassifier(
  settings: DaySettings,
  holidays: NationalHoliday[],
  marks: ReadonlyMap<string, DayMark>,
): DayClassifier {
  const { workingDays, halfDayRule, evesAreFullDaysOff } = settings
  const workingSet = new Set(workingDays)
  const redNames = new Map(holidays.filter(isRedDay).map((h) => [h.date, h.name]))
  const midsummerEves = midsummerEveSet(holidays)
  const halfNames = computeHalfDayHolidayNames(holidays, workingDays, halfDayRule, evesAreFullDaysOff)

  return (date) => {
    const holidayName = redNames.get(date) ?? (evesAreFullDaysOff ? fullDayOffEveName(date, midsummerEves) : undefined)
    const halfName = holidayName ? undefined : halfNames.get(date)
    const mark = marks.get(date)

    let ruleState: BaseState = "default"
    if (holidayName) ruleState = "holiday"
    else if (!workingSet.has(dayOfWeek(date))) ruleState = "weekend"
    else if (halfName) ruleState = "half"

    const baseState: BaseState = mark === "half" ? "half" : mark === "work" ? "default" : ruleState
    return {
      baseState,
      ruleState,
      mark,
      holidayName,
      halfDayHolidayName: baseState === "half" ? halfName : undefined,
      cost: baseState === "holiday" || baseState === "weekend" ? 0 : 1,
    }
  }
}

/** Sorted, de-duplicated union of month lists. */
export function monthUnion(...lists: MonthRange[][]): MonthRange[] {
  const map = new Map<string, MonthRange>()
  for (const m of lists.flat()) map.set(`${m.year}-${m.month}`, m)
  return [...map.values()].sort((a, b) => a.year - b.year || a.month - b.month)
}

export type BuildDayMapInput = {
  months: MonthRange[]
  settings: DaySettings
  holidays: NationalHoliday[]
  marks: ReadonlyMap<string, DayMark>
  planned: PlannedEntry[]
}

/** One DayInfo per calendar day in `months`. "Today" is not included: use todayStockholm(). */
export function buildDayMap({ months, settings, holidays, marks, planned }: BuildDayMapInput): DayMap {
  const classify = createDayClassifier(settings, holidays, marks)
  const plannedByDate = new Map(planned.map((p) => [p.date, p]))
  const dayMap: DayMap = {}

  for (const { year, month } of months) {
    for (let d = 1; d <= daysInMonth(year, month + 1); d++) {
      const date = `${year}-${pad2(month + 1)}-${pad2(d)}`
      const entry = plannedByDate.get(date)
      const c = classify(date)
      dayMap[date] = {
        state: entry?.poolType ?? c.baseState,
        baseState: c.baseState,
        ruleState: c.ruleState,
        mark: c.mark,
        holidayName: c.holidayName,
        halfDayHolidayName: c.halfDayHolidayName,
        plannedId: entry?.id,
        plannedLabel: entry?.label,
        plannedPoolId: entry?.poolId,
        plannedPoolType: entry?.poolType,
      }
    }
  }
  return dayMap
}
