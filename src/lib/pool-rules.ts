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
  /** The vacation year the days were saved from. Such a batch can't be used before `accrualDate`. */
  savedFrom?: number | null
  /** The batch shares its days with the year it comes from. `total` is then the most it can have. */
  followsYear?: boolean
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
/** Days added by hand can't be used too early: someone may join in the middle of a year. */
const hasStarted = (p: PoolInfo, date: string) => (p.savedFrom ?? null) === null || date >= p.accrualDate
/** A batch pays for any date until it expires, also dates before it was added. */
const validOn = (p: PoolInfo, date: string) => p.poolType === "normal" || (hasStarted(p, date) && (p.expiryDate === null || date <= p.expiryDate))
const expiresWithin = (p: PoolInfo, window: AccrualWindow) => p.poolType === "stored" && p.expiryDate !== null && p.expiryDate <= window.end

const byExpiry = (a: PoolInfo, b: PoolInfo) =>
  (a.expiryDate ?? "9999-12-31").localeCompare(b.expiryDate ?? "9999-12-31") ||
  a.accrualDate.localeCompare(b.accrualDate) ||
  a.id.localeCompare(b.id)

/** What has been taken from every pool. The only place that knows that a year shares its days with what is saved from it. */
export type Ledger = {
  /** What a pool has left, for a normal one in the vacation year of `date`. Can be negative and half. */
  left: (pool: PoolInfo, date: string) => number
  /** Days taken from what pays for `date`: the whole vacation year for normal days and a batch that follows it. */
  taken: (pool: PoolInfo, date: string) => number
  charge: (poolId: string, date: string) => void
}

export function createLedger(pools: PoolInfo[], usage: readonly Usage[], accrual: Accrual): Ledger {
  const normal = pools.find((p) => p.poolType === "normal")
  const inYear = new Map<number, number>()
  const inBatch = new Map<string, number>()
  const add = <K,>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1)
  const charge = (poolId: string, date: string) => void (poolId === normal?.id ? add(inYear, yearOf(date, accrual)) : add(inBatch, poolId))
  for (const u of usage) charge(u.poolId, u.date)

  const used = (p: PoolInfo) => inBatch.get(p.id) ?? 0
  const takenIn = (year: number) =>
    pools.reduce((sum, p) => (p.savedFrom === year ? sum + (p.followsYear ? used(p) : p.total) : sum), inYear.get(year) ?? 0)
  const leftIn = (year: number) => (normal ? daysInYear(normal.total, normal.annual ?? [], year) : 0) - takenIn(year)
  const yearFor = (p: PoolInfo, date: string) => (p.poolType === "normal" ? yearOf(date, accrual) : p.followsYear ? (p.savedFrom ?? null) : null)

  return {
    charge,
    taken: (p, date) => {
      const year = yearFor(p, date)
      return year === null ? used(p) : takenIn(year)
    },
    left: (p, date) => {
      const year = yearFor(p, date)
      if (p.poolType === "normal") return leftIn(year!)
      return year === null ? p.total - used(p) : Math.max(0, Math.min(p.total - used(p), leftIn(year)))
    },
  }
}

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
  const ledger = createLedger(pools, usage, accrual)
  const assignments: Assignment[] = []
  const missing: string[] = []
  for (const { date, poolTypes } of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const window = windowOf(date, accrual)
    const left = (p: PoolInfo) => ledger.left(p, date)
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
    ledger.charge(picked.id, date)
    assignments.push({ date, poolId: picked.id, poolType: picked.poolType })
  }
  return { assignments, missing }
}

/** Days left per kind for a vacation year. Can be negative. */
export function balanceFor(pools: PoolInfo[], usage: readonly Usage[], window: AccrualWindow, todayKey: string, accrual: Accrual): Balance {
  const expiryFloor = window.start > todayKey ? window.start : todayKey
  const ledger = createLedger(pools, usage, accrual)
  const out: Balance = { normal: 0, stored: 0, extra: 0 }
  for (const p of pools) {
    if (p.poolType !== "normal" && ((p.expiryDate !== null && p.expiryDate < expiryFloor) || !hasStarted(p, window.end))) continue
    out[p.poolType] += ledger.left(p, window.start)
  }
  return out
}

/** Whole days per kind that could pay for a vacation on `date`. */
export function balanceOn(pools: PoolInfo[], usage: readonly Usage[], date: string, accrual: Accrual): Balance {
  const ledger = createLedger(pools, usage, accrual)
  const out: Balance = { normal: 0, stored: 0, extra: 0 }
  for (const p of pools) {
    if (validOn(p, date)) out[p.poolType] += Math.max(0, Math.floor(ledger.left(p, date)))
  }
  return out
}

/** True when saved days go before the normal ones on `date`, because they expire before its vacation year ends. */
export function expiringGoFirst(pools: PoolInfo[], usage: readonly Usage[], date: string, accrual: Accrual): boolean {
  const window = windowOf(date, accrual)
  const ledger = createLedger(pools, usage, accrual)
  return pickPool(pools.filter((p) => expiresWithin(p, window)), (p) => ledger.left(p, date), date, "stored") !== null
}

/** The first day days of a kind can be used, when there are some but none of them can be used on `date`. */
export function usableFrom(pools: PoolInfo[], usage: readonly Usage[], date: string, kind: PoolType, accrual: Accrual): string | null {
  const ledger = createLedger(pools, usage, accrual)
  const some = pools.filter((p) => p.poolType === kind && p.poolType !== "normal" && ledger.left(p, date) >= 1)
  if (some.some((p) => validOn(p, date))) return null
  return some.filter((p) => !hasStarted(p, date)).map((p) => p.accrualDate).sort()[0] ?? null
}

/** The kinds with a whole day left in a batch that hasn't expired. */
export function kindsWithDaysLeft(pools: PoolInfo[], usage: readonly Usage[], todayKey: string, accrual: Accrual): Set<PoolType> {
  const ledger = createLedger(pools, usage, accrual)
  const open = pools.filter((p) => p.poolType !== "normal" && (p.expiryDate === null || p.expiryDate >= todayKey))
  return new Set(open.filter((p) => ledger.left(p, todayKey) >= 1).map((p) => p.poolType))
}

/**
 * The normal days planned in a vacation year, or in the busiest one from it on, with the days `saved` from each:
 * days per year can't be lowered past this.
 */
export function mostPlanned(normalDates: readonly string[], accrual: Accrual, year: number, onwards: boolean, saved: ReadonlyMap<number, number> = new Map()): number {
  const perYear = new Map(saved)
  for (const date of normalDates) {
    const y = yearOf(date, accrual)
    perYear.set(y, (perYear.get(y) ?? 0) + 1)
  }
  return Math.max(0, ...[...perYear].flatMap(([y, n]) => (y === year || (onwards && y > year) ? [n] : [])))
}

/** Saved and extra batches with days left that expire today or later, earliest first. */
export function upcomingExpiries(pools: PoolInfo[], usage: readonly Usage[], todayKey: string, accrual: Accrual): PoolExpiry[] {
  const ledger = createLedger(pools, usage, accrual)
  return pools
    .filter((p) => p.expiryDate !== null && p.expiryDate >= todayKey)
    .sort(byExpiry)
    .flatMap((p) => {
      const left = ledger.left(p, todayKey)
      return p.poolType === "normal" || left <= 0 ? [] : [{ poolId: p.id, pool: p.poolType, date: p.expiryDate as string, left }]
    })
}
