import { sql } from "@/lib/db"
import { addDays } from "@/lib/date-key"
import { buildDayMap, monthUnionBounds, type PlannedEntry } from "@/lib/day-calendar"
import type { DayMap, PoolType } from "@/lib/day-map"
import { getHolidaysForRange, type HalfDayRule } from "@/lib/holidays"
import { buildMonths } from "@/lib/planning-utils"
import { fetchPoolRows, summarizeBalance, type AccrualWindow, type PoolBalance, type PoolRow } from "@/lib/pool-balance"
import { balanceWindowFor } from "@/lib/year-view"
import type { ViewMode } from "@/lib/planning-utils"

export type YearSettings = {
  accrualMonth: number
  accrualDay: number
  workingDays: number[]
  halfDaysEnabled: boolean
  halfDayRule: HalfDayRule
  evesAreFullDaysOff: boolean
}

export type YearData = {
  dayMap: DayMap
  holidayDates: string[]
  /** Remaining days for `balanceWindow` (see fetchPoolBalance). */
  balance: PoolBalance
  /** The accrual year the balance refers to, e.g. to label "Semesterår 2026/27". */
  balanceWindow: AccrualWindow
  /** Set when some holidays could not be loaded, so days may be shown wrongly. */
  holidayWarning?: string
}

/** Everything the planning view needs for one year/view; also returns the pool rows so callers need not re-query. */
export async function loadYearData(
  userId: string,
  settings: YearSettings,
  year: number,
  view: ViewMode,
  todayKey: string,
): Promise<YearData & { poolRows: PoolRow[] }> {
  const { accrualMonth, accrualDay } = settings
  const calendarMonths = buildMonths(year, "calendar", accrualMonth)
  const accrualMonths = buildMonths(year, "accrual", accrualMonth)
  // Both views are fetched at once so the client can toggle without a round-trip.
  const { months, startKey, endKey } = monthUnionBounds(calendarMonths, accrualMonths)
  const balanceWindow = balanceWindowFor(view, year, accrualMonth, accrualDay, todayKey)

  const [plannedRows, { holidays, failedYears }, poolRows] = await Promise.all([
    sql`
      SELECT pd.id::text AS id, pd.date::text AS date, pd.is_half_day, pd.label,
             vdp.id::text AS pool_id, vdp.pool_type
      FROM planned_days pd
      JOIN vacation_day_pools vdp ON vdp.id = pd.pool_id
      WHERE pd.user_id = ${userId}
        AND pd.date >= ${startKey}::date
        AND pd.date <= ${endKey}::date
      ORDER BY pd.date
    `,
    getHolidaysForRange(startKey, endKey),
    fetchPoolRows(userId, balanceWindow),
  ])

  const planned: PlannedEntry[] = plannedRows.map((r) => ({
    id: r.id as string,
    date: r.date as string,
    label: (r.label as string | null) ?? null,
    isHalfDay: r.is_half_day as boolean,
    poolId: r.pool_id as string,
    poolType: r.pool_type as PoolType,
  }))

  const dayMap = buildDayMap({ months, settings, holidays, planned })

  return {
    dayMap,
    holidayDates: holidays.map((h) => h.date),
    balance: summarizeBalance(poolRows, balanceWindow, todayKey),
    balanceWindow,
    holidayWarning:
      failedYears.length > 0
        ? `Kunde inte hämta röda dagar för ${failedYears.join(", ")}. Vissa dagar kan visas fel tills det fungerar igen.`
        : undefined,
    poolRows,
  }
}

/** Earliest expiry of a pool that still has days left and expires within 30 days of `todayKey`. */
export function expiringWithin30Days(rows: PoolRow[], todayKey: string): string | null {
  const limit = addDays(todayKey, 30)
  let earliest: string | null = null
  for (const p of rows) {
    const e = p.expiryDate
    if (!e || e < todayKey || e > limit || p.total - p.used <= 0) continue
    if (!earliest || e < earliest) earliest = e
  }
  return earliest
}

/** Pool types that have at least one pool not yet expired as of `todayKey`. */
export function usablePools(rows: PoolRow[], todayKey: string) {
  const poolTypesAvailable = (["normal", "stored", "extra"] as const).filter((t) =>
    rows.some((p) => p.poolType === t && (p.expiryDate === null || p.expiryDate >= todayKey)),
  )
  return { poolTypesAvailable }
}
