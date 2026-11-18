import { dayOfWeek, daysInMonth, eachDay, pad2 } from "@/lib/date-key"
import type { DayCellState, DayMap, MonthRange, PoolType } from "@/lib/day-map"
import {
  computeHalfDayHolidayNames,
  fullDayOffEveName,
  midsummerEveSet,
  type HalfDayRule,
  type NationalHoliday,
} from "@/lib/holidays"
import { windowBounds } from "@/lib/planning-view"

export type DaySettings = {
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
}

export type PlannedEntry = {
  id: string
  date: string
  label: string | null
  isHalfDay: boolean
  poolId: string
  poolType: PoolType
}

export type DayClass = {
  /** What the cell shows. A planned entry always shows as planned, even on a non-working day. */
  kind: DayCellState
  /** Days charged: the stored cost of a planned entry, otherwise 1 (workday), 0.5 (half-day eve) or 0 (off). */
  cost: 1 | 0.5 | 0
  holidayName?: string
  halfDayHolidayName?: string
  isHalfDayEve: boolean
}

export type DayClassifier = (date: string, planned?: PlannedEntry) => DayClass

/**
 * Single source of truth for how a date behaves: server actions (charging), range preview and the
 * rendered day map all go through this. Pure, no DB.
 */
export function createDayClassifier(settings: DaySettings, holidays: NationalHoliday[]): DayClassifier {
  const workingSet = new Set(settings.workingDays)
  const holidayNames = new Map(holidays.map((h) => [h.date, h.name]))
  const halfNames = computeHalfDayHolidayNames(
    holidays,
    settings.workingDays,
    settings.halfDaysEnabled,
    settings.halfDayRule,
    settings.evesAreFullDaysOff,
  )
  const evesOff = settings.halfDaysEnabled && settings.evesAreFullDaysOff
  const midsummerEves = midsummerEveSet(holidays)

  return (date, planned) => {
    const holidayName = holidayNames.get(date) ?? (evesOff ? fullDayOffEveName(date, midsummerEves) : undefined)
    const halfDayHolidayName = holidayName ? undefined : halfNames.get(date)
    const isHalfDayEve = !!halfDayHolidayName

    let kind: DayCellState
    let cost: DayClass["cost"]
    if (holidayName) {
      kind = "holiday"
      cost = 0
    } else if (!workingSet.has(dayOfWeek(date))) {
      kind = "weekend"
      cost = 0
    } else if (isHalfDayEve) {
      kind = "half"
      cost = 0.5
    } else {
      kind = "default"
      cost = 1
    }

    if (planned) {
      kind = isHalfDayEve && planned.isHalfDay ? "half" : planned.poolType
      cost = planned.isHalfDay ? 0.5 : 1
    }
    return { kind, cost, holidayName, halfDayHolidayName, isHalfDayEve }
  }
}

/** Dates in [from, to] that planning would charge for, with their cost. Off days (cost 0) are skipped. */
export function planCostForRange(
  from: string,
  to: string,
  classify: DayClassifier,
): Array<{ date: string; cost: 1 | 0.5 }> {
  const out: Array<{ date: string; cost: 1 | 0.5 }> = []
  for (const date of eachDay(from, to)) {
    const { cost } = classify(date)
    if (cost > 0) out.push({ date, cost: cost as 1 | 0.5 })
  }
  return out
}

/** Sorted, de-duplicated union of month lists. */
export function monthUnion(...lists: MonthRange[][]): MonthRange[] {
  const map = new Map<string, MonthRange>()
  for (const m of lists.flat()) map.set(`${m.year}-${m.month}`, m)
  return [...map.values()].sort((a, b) => a.year - b.year || a.month - b.month)
}

/** The union of the given month lists with its first/last day, e.g. for the calendar + accrual views. */
export function monthUnionBounds(...lists: MonthRange[][]): { months: MonthRange[]; startKey: string; endKey: string } {
  const months = monthUnion(...lists)
  return { months, ...windowBounds(months) }
}

export type BuildDayMapInput = {
  months: MonthRange[]
  settings: DaySettings
  holidays: NationalHoliday[]
  planned: PlannedEntry[]
}

/** One DayInfo per calendar day in `months`. "Today" is not included: use todayStockholm(). */
export function buildDayMap({ months, settings, holidays, planned }: BuildDayMapInput): DayMap {
  const classify = createDayClassifier(settings, holidays)
  const plannedByDate = new Map(planned.map((p) => [p.date, p]))
  const dayMap: DayMap = {}

  for (const { year, month } of months) {
    for (let d = 1; d <= daysInMonth(year, month + 1); d++) {
      const date = `${year}-${pad2(month + 1)}-${pad2(d)}`
      const entry = plannedByDate.get(date)
      const c = classify(date, entry)
      dayMap[date] = {
        state: c.kind,
        baseState: entry ? classify(date).kind : c.kind,
        halfTopColor: c.kind === "half" ? "var(--surface)" : undefined,
        halfBottomColor: c.kind === "half" ? `var(--cell-${entry?.poolType ?? "normal"})` : undefined,
        holidayName: c.holidayName,
        halfDayHolidayName: c.halfDayHolidayName,
        plannedId: entry?.id,
        plannedLabel: entry?.label,
        plannedIsHalfDay: entry?.isHalfDay,
        plannedPoolId: entry?.poolId,
        plannedPoolType: entry?.poolType,
      }
    }
  }
  return dayMap
}
