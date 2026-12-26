import { sql } from "@/lib/db"
import { buildDayMap, type PlannedEntry } from "@/lib/day-calendar"
import type { DayMap } from "@/lib/day-map"
import { getHolidaysForRange } from "@/lib/holidays"
import { windowBounds } from "@/lib/planning-view"
import type { PoolInfo } from "@/lib/pool-rules"
import { withYearBatches } from "@/lib/saved-days"
import type { Settings } from "@/lib/settings-row"
import { todayStockholm } from "@/lib/stockholm"
import { readMarks, readPlanned, readPools, type Query } from "@/lib/vacation-state"
import { loadedMonths } from "@/lib/year-window"

export const query: Query = (text, params) => sql.query(text, params)

/** Everything the year screen works from. Days left, previews and limits are all counted from this in the browser. */
export type YearData = {
  settings: Settings
  /** The loaded months (see loadedMonths): both views of the year plus a margin. */
  dayMap: DayMap
  pools: PoolInfo[]
  /** Every planned day, of all years. */
  planned: PlannedEntry[]
  /** Set when some holidays could not be loaded, so days may be shown wrongly. */
  holidayWarning?: string
}

export async function loadYearData(userId: string, settings: Settings, year: number): Promise<YearData> {
  const months = loadedMonths(year, { month: settings.accrualMonth, day: settings.accrualDay })
  const { startKey, endKey } = windowBounds(months)

  const [rows, planned, marks, { holidays, failedYears }] = await Promise.all([
    readPools(query, userId),
    readPlanned(query, userId),
    readMarks(query, userId, startKey, endKey),
    getHolidaysForRange(startKey, endKey),
  ])

  return {
    settings,
    dayMap: buildDayMap({ months, settings, holidays, marks, planned }),
    pools: withYearBatches(rows, { planned, settings, todayKey: todayStockholm() }),
    planned,
    holidayWarning:
      failedYears.length > 0
        ? `Kunde inte hämta röda dagar för ${failedYears.join(", ")}. Vissa dagar kan visas fel tills det fungerar igen.`
        : undefined,
  }
}
