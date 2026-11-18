import { sql } from "@/lib/db"
import type { PoolType } from "@/lib/day-map"
import { upcomingExpiries, type PoolExpiry } from "@/lib/pool-expiry"
import { todayStockholm } from "@/lib/stockholm"

export type { PoolType }
export type PoolBreakdown = Record<PoolType, number>
export interface PoolBalance {
  available: number
  poolBreakdown: PoolBreakdown
  /** When stored/extra pools that still have days left expire (see upcomingExpiries). Read together with the balance, so it never lags behind it. */
  expiries: PoolExpiry[]
}

export type AccrualWindow = { start: string; end: string }

/** A pool with its usage. For the normal pool `used` only counts the relevant accrual window. */
export type PoolRow = {
  id: string
  poolType: PoolType
  total: number
  used: number
  accrualDate: string
  expiryDate: string | null
}

const EPS = 1e-9
const round1 = (n: number) => +n.toFixed(1)

/**
 * Which accrual window the normal-pool balance refers to for a viewed calendar year / view:
 * today if it lies inside the viewed calendar year, else the first day of that year.
 * (For the accrual view the caller anchors on the view's own start/today instead.)
 */
export function calendarViewAnchor(viewedYear: number, todayKey: string): string {
  return todayKey.startsWith(`${viewedYear}-`) ? todayKey : `${viewedYear}-01-01`
}

/**
 * Picks the pool that should pay for `cost` on `date`: among pools that are accrued and not expired on that
 * date and have enough remaining, the one expiring first (no expiry last), then earliest accrual, then id.
 * Pass `poolType` to restrict the candidates. The normal pool has no accrual/expiry check — its `used`
 * must already be scoped to the accrual window containing `date`.
 */
export function pickPool(pools: PoolRow[], date: string, cost: number, poolType?: PoolType): PoolRow | null {
  const candidates = pools.filter((p) => {
    if (poolType && p.poolType !== poolType) return false
    if (p.total - p.used < cost - EPS) return false
    if (p.poolType === "normal") return true
    return p.accrualDate <= date && (p.expiryDate === null || date <= p.expiryDate)
  })
  candidates.sort(
    (a, b) =>
      (a.expiryDate ?? "9999-12-31").localeCompare(b.expiryDate ?? "9999-12-31") ||
      a.accrualDate.localeCompare(b.accrualDate) ||
      a.id.localeCompare(b.id),
  )
  return candidates[0] ?? null
}

/**
 * Remaining days per pool type for an accrual window.
 * - normal: allowance for this window only (rows' `used` is already window-scoped).
 * - stored / extra: shared balances (total minus all historical usage), counted only while accrued by the
 *   window's end and not expired as of max(window start, today).
 */
export function summarizeBalance(rows: PoolRow[], window: AccrualWindow, todayKey: string): PoolBalance {
  const expiryFloor = window.start > todayKey ? window.start : todayKey
  const poolBreakdown: PoolBreakdown = { normal: 0, stored: 0, extra: 0 }
  for (const p of rows) {
    if (p.poolType !== "normal") {
      if (p.accrualDate > window.end) continue
      if (p.expiryDate !== null && p.expiryDate < expiryFloor) continue
    }
    poolBreakdown[p.poolType] = round1(poolBreakdown[p.poolType] + p.total - p.used)
  }
  return {
    available: round1(poolBreakdown.normal + poolBreakdown.stored + poolBreakdown.extra),
    poolBreakdown,
    expiries: upcomingExpiries(rows, todayKey),
  }
}

/** All of a user's pools with usage: the normal pool's inside `window`, stored/extra over all time. */
export async function fetchPoolRows(userId: string, window: AccrualWindow): Promise<PoolRow[]> {
  const rows = await sql`
    SELECT
      p.id::text AS id,
      p.pool_type,
      p.day_count::float AS total,
      p.accrual_date::text AS accrual_date,
      p.expiry_date::text AS expiry_date,
      COALESCE(
        (SELECT SUM(CASE WHEN pd.is_half_day THEN 0.5 ELSE 1.0 END)::float
         FROM planned_days pd
         WHERE pd.pool_id = p.id
           AND pd.user_id = ${userId}
           AND (p.pool_type <> 'normal' OR (pd.date >= ${window.start}::date AND pd.date <= ${window.end}::date))),
        0
      ) AS used
    FROM vacation_day_pools p
    WHERE p.user_id = ${userId}
  `
  return rows.map((r) => ({
    id: r.id as string,
    poolType: r.pool_type as PoolType,
    total: Number(r.total),
    used: Number(r.used),
    accrualDate: r.accrual_date as string,
    expiryDate: (r.expiry_date as string | null) ?? null,
  }))
}

/** Remaining days for the accrual `window` (see summarizeBalance). Uses the Stockholm date. */
export async function fetchPoolBalance(
  userId: string,
  window: AccrualWindow,
  todayKey: string = todayStockholm(),
): Promise<PoolBalance> {
  return summarizeBalance(await fetchPoolRows(userId, window), window, todayKey)
}
