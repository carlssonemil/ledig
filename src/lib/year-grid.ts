/** Keyboard movement between days (no React, no db: safe in client components). */
import { addDays } from "@/lib/date-key"

export type ArrowKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"

/**
 * Arrow-key target in the year grid. `dates` is every date that can be pressed, ascending.
 * Left/Right: previous/next such date. Up/Down: ±7 days, repeated until a such date is hit. Stays put otherwise.
 */
export function nextGridDate(dates: string[], from: string, key: ArrowKey): string {
  if (key === "ArrowRight") return dates.find((d) => d > from) ?? from
  if (key === "ArrowLeft") return [...dates].reverse().find((d) => d < from) ?? from
  if (dates.length === 0) return from
  const set = new Set(dates)
  const step = key === "ArrowDown" ? 7 : -7
  const first = dates[0]
  const last = dates[dates.length - 1]
  for (let d = addDays(from, step); d >= first && d <= last; d = addDays(d, step)) {
    if (set.has(d)) return d
  }
  return from
}

/** The grid's single tab stop: today, else the next such date, else the first one. */
export function initialTabStop(dates: string[], todayKey: string): string | null {
  return dates.find((d) => d >= todayKey) ?? dates[0] ?? null
}
