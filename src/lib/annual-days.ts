import { accrualWindowForDate } from "@/lib/planning-utils"
import type { Accrual } from "@/lib/pool-rules"

/** Vacation days per year from the vacation year that starts in `fromYear`, until the next row. */
export type AnnualDays = { fromYear: number; days: number }

/** The calendar year the vacation year with `date` in it starts in. */
export const yearOf = (date: string, accrual: Accrual) => Number(accrualWindowForDate(date, accrual.month, accrual.day).start.slice(0, 4))

/** `base` is the number for the years before the first row. */
export function daysInYear(base: number, rows: readonly AnnualDays[], year: number): number {
  let best: AnnualDays | undefined
  for (const row of rows) if (row.fromYear <= year && (!best || row.fromYear > best.fromYear)) best = row
  return best?.days ?? base
}

/** The rows shown in settings: `year` and the ones after it, and the one before when it may still matter. */
export function annualRows(base: number, rows: readonly AnnualDays[], year: number, previous: boolean): AnnualDays[] {
  return [...(previous ? [year - 1] : []), year, year + 1].map((fromYear) => ({ fromYear, days: daysInYear(base, rows, fromYear) }))
}

/** What to save after an edit: years before the edited ones keep their numbers, and rows that change nothing are left out. */
export function mergeAnnual(base: number, saved: readonly AnnualDays[], edited: readonly AnnualDays[]): AnnualDays[] {
  const first = Math.min(...edited.map((r) => r.fromYear))
  const all = [...saved.filter((r) => r.fromYear < first), ...edited].sort((a, b) => a.fromYear - b.fromYear)
  return all.filter((row, i) => row.days !== (all[i - 1]?.days ?? base))
}
