import { daysInYear, yearOf, type AnnualDays } from "@/lib/annual-days"
import type { PoolType } from "@/lib/day-map"
import { accrualWindowForDate } from "@/lib/planning-utils"

/**
 * Everything about which days pay for what. Pure and safe in client components: the server actions and the
 * dialogs use the same functions, so a preview can never disagree with what is saved. Every day costs 1.
 */
export type PoolInfo = {
  id: string
  poolType: PoolType
  label: string | null
  /** For the normal pool, the days per year before the first row in `annual`. */
  total: number
  /** Only the normal pool: when the days per year change. */
  annual?: AnnualDays[]
  accrualDate: string
  expiryDate: string | null
}
export type Usage = { poolId: string; date: string }
/** When the vacation year starts. */
export type Accrual = { month: number; day: number }
export type AccrualWindow = { start: string; end: string }
export type Balance = Record<PoolType, number>
export type Assignment = { date: string; poolId: string; poolType: PoolType }
export type PoolExpiry = { poolId: string; pool: "stored" | "extra"; date: string; left: number }

/**
 * The order kinds are used in when planning. Saved days that expire before the vacation year ends still go before
 * the normal ones (`assignDays`).
 */
export const PLAN_ORDER: readonly PoolType[] = ["normal", "stored", "extra"]
export const MAX_RANGE_DAYS = 366

/** Number of calendar days from `from` to `to`, inclusive. */
export function inclusiveDayCount(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
}

/** Which day a viewed calendar year counts normal days from: today when it is inside the year, else 1 January. */
export function calendarViewAnchor(viewedYear: number, todayKey: string): string {
  return todayKey.startsWith(`${viewedYear}-`) ? todayKey : `${viewedYear}-01-01`
}

export const windowOf = (date: string, accrual: Accrual): AccrualWindow => accrualWindowForDate(date, accrual.month, accrual.day)
/** The days a pool has in all, or in a vacation year for the normal one. */
const totalIn = (p: PoolInfo, window: AccrualWindow) =>
  p.poolType === "normal" ? daysInYear(p.total, p.annual ?? [], Number(window.start.slice(0, 4))) : p.total
/** A batch pays for any date until it expires, also dates before it was added: someone may join in the middle of a year. */
const validOn = (p: PoolInfo, date: string) => p.poolType === "normal" || p.expiryDate === null || date <= p.expiryDate
const expiresWithin = (p: PoolInfo, window: AccrualWindow) => p.poolType === "stored" && p.expiryDate !== null && p.expiryDate <= window.end

const byExpiry = (a: PoolInfo, b: PoolInfo) =>
  (a.expiryDate ?? "9999-12-31").localeCompare(b.expiryDate ?? "9999-12-31") ||
  a.accrualDate.localeCompare(b.accrualDate) ||
  a.id.localeCompare(b.id)

/** The pool of a kind that pays for one day on `date`: valid then, a whole day left, expiring first. */
export function pickPool(pools: PoolInfo[], left: (p: PoolInfo) => number, date: string, poolType: PoolType): PoolInfo | null {
  return pools.filter((p) => p.poolType === poolType && validOn(p, date) && left(p) >= 1).sort(byExpiry)[0] ?? null
}

/**
 * Gives each day a pool, in date order, trying its kinds in the given order. Normal days are counted per vacation
 * year, saved and extra days over all time. Days nothing can pay for end up in `missing`.
 * When a day may use both, saved days that expire before its vacation year ends go before normal ones.
 * `usage` must not contain the days being assigned.
 */
export function assignDays(
  days: ReadonlyArray<{ date: string; poolTypes: readonly PoolType[] }>,
  pools: PoolInfo[],
  usage: readonly Usage[],
  accrual: Accrual,
): { assignments: Assignment[]; missing: string[] } {
  const normalIds = new Set(pools.filter((p) => p.poolType === "normal").map((p) => p.id))
  const keyOf = (poolId: string, date: string) => (normalIds.has(poolId) ? `${poolId}|${windowOf(date, accrual).start}` : poolId)
  const used = new Map<string, number>()
  const charge = (poolId: string, date: string) => {
    const key = keyOf(poolId, date)
    used.set(key, (used.get(key) ?? 0) + 1)
  }
  for (const u of usage) charge(u.poolId, u.date)

  const assignments: Assignment[] = []
  const missing: string[] = []
  for (const { date, poolTypes } of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const window = windowOf(date, accrual)
    const left = (p: PoolInfo) => totalIn(p, window) - (used.get(keyOf(p.id, date)) ?? 0)
    let picked: PoolInfo | null = null
    for (const type of poolTypes) {
      if (type === "normal" && poolTypes.includes("stored")) {
        picked = pickPool(pools.filter((p) => expiresWithin(p, window)), left, date, "stored")
      }
      picked ??= pickPool(pools, left, date, type)
      if (picked) break
    }
    if (!picked) {
      missing.push(date)
      continue
    }
    charge(picked.id, date)
    assignments.push({ date, poolId: picked.id, poolType: picked.poolType })
  }
  return { assignments, missing }
}

/** Days used from a pool. Normal days are counted within the vacation year. */
export function usedIn(pool: PoolInfo, usage: readonly Usage[], window: AccrualWindow): number {
  return usage.filter((u) => u.poolId === pool.id && (pool.poolType !== "normal" || (u.date >= window.start && u.date <= window.end))).length
}

/** Days left per kind for a vacation year. Can be negative. */
export function balanceFor(pools: PoolInfo[], usage: readonly Usage[], window: AccrualWindow, todayKey: string): Balance {
  const expiryFloor = window.start > todayKey ? window.start : todayKey
  const out: Balance = { normal: 0, stored: 0, extra: 0 }
  for (const p of pools) {
    if (p.poolType !== "normal" && p.expiryDate !== null && p.expiryDate < expiryFloor) continue
    out[p.poolType] += totalIn(p, window) - usedIn(p, usage, window)
  }
  return out
}

/** Whole days per kind that could pay for a vacation on `date`. */
export function balanceOn(pools: PoolInfo[], usage: readonly Usage[], date: string, accrual: Accrual): Balance {
  const window = windowOf(date, accrual)
  const out: Balance = { normal: 0, stored: 0, extra: 0 }
  for (const p of pools) {
    if (validOn(p, date)) out[p.poolType] += Math.max(0, Math.floor(totalIn(p, window) - usedIn(p, usage, window)))
  }
  return out
}

/** True when saved days go before the normal ones on `date`, because they expire before its vacation year ends. */
export function expiringGoFirst(pools: PoolInfo[], usage: readonly Usage[], date: string, accrual: Accrual): boolean {
  const window = windowOf(date, accrual)
  return pickPool(pools.filter((p) => expiresWithin(p, window)), (p) => p.total - usedIn(p, usage, window), date, "stored") !== null
}

/** The kinds with a whole day left in a batch that hasn't expired. */
export function kindsWithDaysLeft(pools: PoolInfo[], usage: readonly Usage[], todayKey: string): Set<PoolType> {
  const open = pools.filter((p) => p.poolType !== "normal" && (p.expiryDate === null || p.expiryDate >= todayKey))
  return new Set(open.filter((p) => p.total - usage.filter((u) => u.poolId === p.id).length >= 1).map((p) => p.poolType))
}

/** The normal days planned in a vacation year, or in the busiest one from it on: days per year can't be lowered past this. */
export function mostPlanned(normalDates: readonly string[], accrual: Accrual, year: number, onwards: boolean): number {
  const perYear = new Map<number, number>()
  for (const date of normalDates) {
    const y = yearOf(date, accrual)
    if (y === year || (onwards && y > year)) perYear.set(y, (perYear.get(y) ?? 0) + 1)
  }
  return Math.max(0, ...perYear.values())
}

/** Saved and extra batches with days left that expire today or later, earliest first. */
export function upcomingExpiries(pools: PoolInfo[], usage: readonly Usage[], todayKey: string): PoolExpiry[] {
  return pools
    .filter((p) => p.expiryDate !== null && p.expiryDate >= todayKey)
    .sort(byExpiry)
    .flatMap((p) => {
      const left = p.total - usage.filter((u) => u.poolId === p.id).length
      return p.poolType === "normal" || left <= 0 ? [] : [{ poolId: p.id, pool: p.poolType, date: p.expiryDate as string, left }]
    })
}
