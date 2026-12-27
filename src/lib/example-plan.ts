import { addDays } from "@/lib/date-key"
import { isFree, type DayInfo, type DayMap, type PoolType } from "@/lib/day-map"
import { assignDays, balanceFor, PLAN_ORDER, type Balance, type PoolInfo } from "@/lib/pool-rules"

/** Trying out the example year on the landing page. Nothing is saved, but the days are paid for as in the app. */

const JANUARY = { month: 1, day: 1 }
const pool = (poolType: PoolType, total: number): PoolInfo => ({
  id: poolType, poolType, label: null, total, accrualDate: "2000-01-01", expiryDate: null,
})
/** The id is the kind, as in `exampleYear`. */
const POOLS = [pool("normal", 30), pool("stored", 10), pool("extra", 4)]

const usageOf = (dayMap: DayMap) =>
  Object.entries(dayMap).flatMap(([date, d]) => (d.plannedPoolId ? [{ date, poolId: d.plannedPoolId }] : []))

export function exampleBalance(dayMap: DayMap, year: number): Balance {
  return balanceFor(POOLS, usageOf(dayMap), { start: `${year}-01-01`, end: `${year}-12-31` }, `${year}-01-01`, JANUARY)
}

/** The name of the vacation next to a day, on the other side of any free days. */
function nameBeside(dayMap: DayMap, date: string): string | null {
  for (const by of [-1, 1]) {
    let d = addDays(date, by)
    while (dayMap[d] && isFree(dayMap[d]) && !dayMap[d].plannedId) d = addDays(d, by)
    const name = dayMap[d]?.plannedLabel
    if (name) return name
  }
  return null
}

/** Plans a workday, or takes a planned day away. The same map comes back when the day is free anyway or no days are left. */
export function pressExampleDay(dayMap: DayMap, date: string): DayMap {
  const info = dayMap[date]
  if (!info) return dayMap
  if (info.plannedId) {
    const { baseState, ruleState, holidayName, halfDayHolidayName } = info
    const bare: DayInfo = { state: baseState, baseState, ruleState, holidayName, halfDayHolidayName }
    return { ...dayMap, [date]: bare }
  }
  if (isFree(info)) return dayMap
  const [paid] = assignDays([{ date, poolTypes: PLAN_ORDER }], POOLS, usageOf(dayMap), JANUARY).assignments
  if (!paid) return dayMap
  const { poolId, poolType } = paid
  return {
    ...dayMap,
    [date]: { ...info, state: poolType, plannedId: date, plannedLabel: nameBeside(dayMap, date), plannedPoolId: poolId, plannedPoolType: poolType },
  }
}
