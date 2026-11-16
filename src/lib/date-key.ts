/** Tiny pure helpers for "YYYY-MM-DD" keys (UTC arithmetic, so no DST/timezone surprises). */

export const pad2 = (n: number) => String(n).padStart(2, "0")

/** 0 = Sunday ... 6 = Saturday. */
export function dayOfWeek(key: string): number {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** `month` is 1-based. */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Inclusive list of keys from `from` to `to` (empty when from > to). */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = []
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k)
  return out
}
