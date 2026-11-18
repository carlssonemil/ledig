import type { PoolRow } from "./pool-balance"

export type PoolExpiry = { pool: "stored" | "extra"; date: string }

/**
 * When stored and extra days that still have days left run out, as of `todayKey` (an expiry today still counts).
 * One entry per pool type and date, earliest first.
 */
export function upcomingExpiries(rows: PoolRow[], todayKey: string): PoolExpiry[] {
  const seen = new Map<string, PoolExpiry>()
  for (const p of rows) {
    if (p.poolType === "normal" || !p.expiryDate || p.expiryDate < todayKey || p.total - p.used <= 0) continue
    seen.set(`${p.expiryDate}|${p.poolType}`, { pool: p.poolType, date: p.expiryDate })
  }
  const order = { stored: 0, extra: 1 }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date) || order[a.pool] - order[b.pool])
}
