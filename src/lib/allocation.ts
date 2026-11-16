import type { PoolType } from "@/lib/day-map"
import { planCostForRange, type DayClass, type DayClassifier } from "@/lib/day-calendar"
import { pickPool, type PoolRow } from "@/lib/pool-balance"
import { accrualWindowForDate } from "@/lib/planning-utils"

export const MAX_RANGE_DAYS = 366

export type PoolInfo = {
  id: string
  poolType: PoolType
  total: number
  accrualDate: string
  expiryDate: string | null
}

/** A planned day already charged to a pool. */
export type UsageEntry = { poolId: string; date: string; cost: number }

export type PlanDay = { date: string; cost: 1 | 0.5 }

export type Assignment = { date: string; cost: 1 | 0.5; poolId: string; poolType: PoolType }

export type AllocationResult =
  | { ok: true; assignments: Assignment[] }
  | { ok: false; error: string }

/** Number of calendar days from `from` to `to`, inclusive. */
export function inclusiveDayCount(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
}

/**
 * Whether a day may be stored as a half day. Normally only on half-day eves; with the "manual" rule
 * (half days enabled, no automatic eves) any chargeable day may be marked by hand.
 */
export function canBeHalfDay(c: Pick<DayClass, "isHalfDayEve">, halfDaysEnabled: boolean, rule: string | null): boolean {
  return c.isHalfDayEve || (halfDaysEnabled && rule === "manual")
}

/**
 * The days a range plan charges: chargeable days per the shared classifier (weekends, holidays and
 * full-day-off eves are skipped). Days already planned keep the cost they were stored with.
 */
export function rangePlanDays(
  from: string,
  to: string,
  classify: DayClassifier,
  existingHalf: Map<string, boolean>,
): { days: PlanDay[]; skipped: number } {
  const days = planCostForRange(from, to, classify).map((d) =>
    existingHalf.has(d.date) ? { date: d.date, cost: existingHalf.get(d.date) ? (0.5 as const) : (1 as const) } : d,
  )
  return { days, skipped: inclusiveDayCount(from, to) - days.length }
}

/**
 * Assigns each day to a pool, in date order, trying `poolTypes` in the given preference order and using
 * pickPool within a type (earliest expiry first). Accrual/expiry are checked against each planned date.
 * The normal pool's allowance is counted per accrual window of that date; stored/extra share one balance.
 * `usage` must NOT contain the days being planned (they are re-charged by this call).
 */
export function allocateDays(args: {
  days: PlanDay[]
  poolTypes: PoolType[]
  pools: PoolInfo[]
  usage: UsageEntry[]
  accrualMonth: number
  accrualDay: number
}): AllocationResult {
  const { days, poolTypes, pools, usage, accrualMonth, accrualDay } = args
  const windowStart = (date: string) => accrualWindowForDate(date, accrualMonth, accrualDay).start
  const typeOf = new Map(pools.map((p) => [p.id, p.poolType]))

  // used[poolId][bucket]: bucket is the accrual window start for the normal pool, "" for the shared pools.
  const used = new Map<string, Map<string, number>>()
  const bucketOf = (poolId: string, date: string) => (typeOf.get(poolId) === "normal" ? windowStart(date) : "")
  const charge = (poolId: string, date: string, cost: number) => {
    const buckets = used.get(poolId) ?? new Map<string, number>()
    const b = bucketOf(poolId, date)
    buckets.set(b, (buckets.get(b) ?? 0) + cost)
    used.set(poolId, buckets)
  }
  for (const u of usage) charge(u.poolId, u.date, u.cost)

  const assignments: Assignment[] = []
  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const rows: PoolRow[] = pools.map((p) => ({
      id: p.id,
      poolType: p.poolType,
      total: p.total,
      used: used.get(p.id)?.get(bucketOf(p.id, day.date)) ?? 0,
      accrualDate: p.accrualDate,
      expiryDate: p.expiryDate,
    }))
    let picked: PoolRow | null = null
    for (const type of poolTypes) {
      picked = pickPool(rows, day.date, day.cost, type)
      if (picked) break
    }
    if (!picked) {
      const error =
        days.length === 1
          ? "Inte tillräckligt med dagar i den här poolen."
          : `Inte tillräckligt med semesterdagar i de valda poolerna: de räcker till ${assignments.length} av ${days.length} dagar.`
      return { ok: false, error }
    }
    charge(picked.id, day.date, day.cost)
    assignments.push({ date: day.date, cost: day.cost, poolId: picked.id, poolType: picked.poolType })
  }
  return { ok: true, assignments }
}
